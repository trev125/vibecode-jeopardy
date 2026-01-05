import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { WebSocketServer, WebSocket } from "ws";
import { ArduinoController } from "./arduino";
import { GameState, COLOR_TO_PLAYER_MAP } from "./types";
import { QuestionsService } from "./questions";

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize services
const arduino = new ArduinoController();
const questionsService = new QuestionsService();

// Load game configuration
let gameConfig: any = null;
try {
  const configPath = path.join(__dirname, "../public/config.json");
  const configData = fs.readFileSync(configPath, "utf-8");
  gameConfig = JSON.parse(configData);
  console.log(`Loaded game config: ${gameConfig.gameTitle}`);
  console.log(`Teams: ${gameConfig.teams.map((t: any) => t.name).join(", ")}`);
} catch (error) {
  console.error("Error loading config.json:", error);
  // Fallback to default if config doesn't exist
  gameConfig = {
    gameTitle: "Jeopardy",
    teams: [
      { id: "slytherin", name: "Slytherin", displayName: "Slytherin House", color: "green", buzzerNumber: 1 },
      { id: "gryffindor", name: "Gryffindor", displayName: "Gryffindor House", color: "red", buzzerNumber: 2 },
      { id: "hufflepuff", name: "Hufflepuff", displayName: "Hufflepuff House", color: "yellow", buzzerNumber: 3 },
      { id: "ravenclaw", name: "Ravenclaw", displayName: "Ravenclaw House", color: "blue", buzzerNumber: 4 }
    ]
  };
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "../public")));

// Load questions on startup
questionsService.loadQuestions().catch(console.error);

// Track the current state
const state: GameState = {
  value: 0,
  daily_double: false,
  scores: { slytherin: 0, gryffindor: 0, hufflepuff: 0, ravenclaw: 0 },
  buzzed_player: null,
  buzzers_ready: false,
};

// Track eliminated teams for current question
let eliminatedTeams: string[] = [];

// State persistence
const STATE_FILE = path.join(__dirname, "../gameState.json");

function saveState() {
  try {
    const persistedState = {
      scores: state.scores,
      answeredQuestions: questionsService.getBoardData().categories.flatMap(cat =>
        cat.questions.filter(q => q.answered).map(q => ({ category: cat.name, points: q.points }))
      ),
    };
    fs.writeFileSync(STATE_FILE, JSON.stringify(persistedState, null, 2));
    console.log('💾 Game state saved');
  } catch (error) {
    console.error('Error saving state:', error);
  }
}

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const data = fs.readFileSync(STATE_FILE, 'utf-8');
      const persistedState = JSON.parse(data);
      
      // Restore scores
      Object.assign(state.scores, persistedState.scores);
      
      // Restore answered questions
      if (persistedState.answeredQuestions) {
        persistedState.answeredQuestions.forEach((q: any) => {
          questionsService.markQuestionAnswered(q.category, q.points);
        });
      }
      
      console.log('📂 Game state loaded from file');
      console.log('Scores:', state.scores);
      console.log('Answered questions:', persistedState.answeredQuestions?.length || 0);
    }
  } catch (error) {
    console.error('Error loading state:', error);
  }
}

// Load persisted state after questions are loaded
questionsService.loadQuestions().then(() => {
  loadState();
}).catch(console.error);

// WebSocket clients
const wsClients = new Set<WebSocket>();

// Broadcast state updates to all connected WebSocket clients
function broadcastStateUpdate() {
  const message = JSON.stringify({
    type: 'state_update',
    state,
  });
  
  wsClients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

// Broadcast board updates
function broadcastBoardUpdate() {
  const message = JSON.stringify({
    type: 'board_update',
  });
  
  wsClients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

// Arduino event handlers
arduino.on("buzzer", (playerColor: string) => {
  // Since Arduino now handles elimination, we just accept all buzzer events
  state.buzzed_player = playerColor;
  state.buzzers_ready = false; // Disable buzzers when someone buzzes in
  console.log(`State updated: Player ${playerColor} buzzed in first!`);
  console.log("Current state:", state);
  broadcastStateUpdate();
});

arduino.on("scores", (scores: Record<string, number>) => {
  Object.assign(state.scores, scores);
  console.log("Scores updated:", state.scores);
  broadcastStateUpdate();
});

arduino.on("reset-buzzer", () => {
  state.buzzed_player = null;
  console.log("Buzzer state reset");
  broadcastStateUpdate();
});

arduino.on("connected", () => {
  console.log("Arduino connected successfully");
});

arduino.on("error", (error: Error) => {
  console.error("Arduino connection error:", error.message);
});

// Routes
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

app.post("/", async (req, res) => {
  try {
    const { value, double } = req.body;

    // Update state
    if (value) {
      const valueInt = parseInt(value);
      // Sanity check: ensure the value is within reasonable bounds
      if (valueInt >= 100 && valueInt <= 1000) {
        state.value = valueInt;
        state.daily_double = double === true || double === "true";

        console.log(`Setting question value to ${valueInt} points`);
        await arduino.sendCommand(`value ${valueInt}`);
        await arduino.sendCommand(`double ${state.daily_double ? "y" : "n"}`);
      } else {
        console.log(`Invalid value range: ${valueInt}`);
        return res.status(400).json({ error: "Invalid value range" });
      }
    }

    res.json({ status: "success", state });
  } catch (error) {
    console.error("Error processing request:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.post("/set_daily_double", async (req, res) => {
  try {
    const { team, wager } = req.body;
    
    if (!team || !wager) {
      return res.status(400).json({ error: "Team and wager are required" });
    }
    
    // Set the daily double state
    state.daily_double = true;
    state.value = wager;
    state.buzzed_player = team; // Pre-set the team for daily double
    
    console.log(`Daily Double set: ${team} wagered ${wager}`);
    
    // Send commands to Arduino
    await arduino.sendCommand(`value ${wager}`);
    await arduino.sendCommand("double y");
    
    broadcastStateUpdate();
    
    res.json({ status: "success", state });
  } catch (error) {
    console.error("Error setting daily double:", error);
    res.status(500).json({ error: "Failed to set daily double" });
  }
});

app.get("/ready", async (req, res) => {
  try {
    // Reset buzzer state when activating buzzers
    state.buzzed_player = null;
    state.buzzers_ready = true;

    // Enable all players (no one eliminated yet)
    await arduino.sendCommand("ready");
    broadcastStateUpdate();
    res.json({ status: "success", message: "Buzzers activated" });
  } catch (error) {
    console.error("Error sending ready command:", error);
    res.status(500).json({ error: "Failed to activate buzzers" });
  }
});

app.get("/correct/:team", async (req, res) => {
  try {
    const { team } = req.params;

    if (team in state.scores) {
      const points = state.value;
      console.log(`Player ${team} answered correctly, adding ${points} points`);
      state.scores[team] += points;
      await arduino.sendCommand("correct");

      // Mark the current question as answered
      const currentQuestion = questionsService.getCurrentQuestion();
      if (currentQuestion) {
        questionsService.markQuestionAnswered(currentQuestion.category, currentQuestion.points);
      }

      // Clear eliminated teams since question is complete
      eliminatedTeams = [];

      // Reset buzzer state since question is complete
      state.buzzed_player = null;
      state.buzzers_ready = false;
      
      // Save state to disk
      saveState();
      
      // Broadcast updates to all connected clients
      broadcastBoardUpdate(); // Update board to show question as answered
      broadcastStateUpdate();

      // Wait a moment for Arduino to update scores and send back
      setTimeout(() => {
        res.json({ status: "success", state });
      }, 500);
    } else {
      res.status(400).json({ error: "Invalid team" });
    }
  } catch (error) {
    console.error("Error processing correct answer:", error);
    res.status(500).json({ error: "Failed to process correct answer" });
  }
});

app.get("/incorrect/:team", async (req, res) => {
  try {
    const { team } = req.params;

    if (team in state.scores) {
      const points = state.value;
      console.log(
        `Player ${team} answered incorrectly, subtracting ${points} points`
      );
      state.scores[team] -= points;
      
      // Check if this is a daily double
      const currentQuestion = questionsService.getCurrentQuestion();
      const isDailyDouble = currentQuestion?.dailyDouble || state.daily_double;
      
      if (isDailyDouble) {
        // For daily doubles, mark question as answered (they only get one try)
        if (currentQuestion) {
          questionsService.markQuestionAnswered(currentQuestion.category, currentQuestion.points);
        }
        state.buzzers_ready = false;
        saveState(); // Save after daily double completion
        broadcastBoardUpdate(); // Update board to show question as answered
      } else {
        saveState(); // Save score change for regular questions
      }
      
      state.buzzed_player = null; // Clear the buzzer so others can buzz in
      await arduino.sendCommand("incorrect");
      broadcastStateUpdate();
      res.json({ status: "success", state });
    } else {
      res.status(400).json({ error: "Invalid team" });
    }
  } catch (error) {
    console.error("Error processing incorrect answer:", error);
    res.status(500).json({ error: "Failed to process incorrect answer" });
  }
});

app.post("/skip_question", async (req, res) => {
  try {
    const currentQuestion = questionsService.getCurrentQuestion();
    
    if (currentQuestion) {
      questionsService.markQuestionAnswered(currentQuestion.category, currentQuestion.points);
      console.log(`Question skipped: ${currentQuestion.category} - ${currentQuestion.points}`);
      
      state.buzzed_player = null;
      state.buzzers_ready = false;
      
      saveState(); // Save after skipping question
      
      await arduino.sendCommand("disable");
      broadcastBoardUpdate();
      broadcastStateUpdate();
      
      res.json({ status: "success", message: "Question skipped" });
    } else {
      res.status(400).json({ error: "No current question to skip" });
    }
  } catch (error) {
    console.error("Error skipping question:", error);
    res.status(500).json({ error: "Failed to skip question" });
  }
});

app.get("/reset_scores", (req, res) => {
  try {
    for (const team in state.scores) {
      state.scores[team] = 0;
    }
    console.log("Scores reset");
    saveState(); // Save after resetting scores
    res.json({ status: "success", state });
  } catch (error) {
    console.error("Error resetting scores:", error);
    res.status(500).json({ error: "Failed to reset scores" });
  }
});

app.get("/get_state", (req, res) => {
  res.json(state);
});

app.get("/reset_buzzers", async (req, res) => {
  try {
    state.buzzed_player = null;
    await arduino.sendCommand("ready"); // This will reset the Arduino's buzzers
    console.log("Buzzers reset");
    res.json({ status: "success", state });
  } catch (error) {
    console.error("Error resetting buzzers:", error);
    res.status(500).json({ error: "Failed to reset buzzers" });
  }
});

app.get("/disable_buzzers", async (req, res) => {
  try {
    state.buzzed_player = null;
    await arduino.sendCommand("disable"); // This will disable all Arduino buzzers
    console.log("All buzzers disabled");
    broadcastStateUpdate();
    res.json({ status: "success", state });
  } catch (error) {
    console.error("Error disabling buzzers:", error);
    res.status(500).json({ error: "Failed to disable buzzers" });
  }
});

app.post("/enable_single_player", async (req, res) => {
  try {
    const { player } = req.body;

    if (
      !player ||
      !["slytherin", "gryffindor", "hufflepuff", "ravenclaw"].includes(player)
    ) {
      return res.status(400).json({ error: "Invalid player specified" });
    }

    state.buzzed_player = null;

    // Enable only the specified player on Arduino
    const playerNumbers = [COLOR_TO_PLAYER_MAP[player]];
    await arduino.enablePlayers(playerNumbers);

    console.log(`Only ${player} team enabled for Daily Double`);
    res.json({ status: "success", state, enabledPlayer: player });
  } catch (error) {
    console.error("Error enabling single player:", error);
    res.status(500).json({ error: "Failed to enable single player" });
  }
});

app.post("/reset_buzzers_exclude", async (req, res) => {
  try {
    const { excludedTeams } = req.body;
    console.log(`🔄 Resetting buzzers, excluding: ${excludedTeams.join(", ")}`);
    
    state.buzzed_player = null;
    state.buzzers_ready = true; // Reactivate buzzers for remaining teams

    // Update server-side eliminated teams list
    eliminatedTeams = excludedTeams || [];

    // Enable only non-eliminated players on Arduino
    await arduino.enableAllExcept(eliminatedTeams);
    console.log(`✅ Buzzers reset complete. State: buzzers_ready=${state.buzzers_ready}, buzzed_player=${state.buzzed_player}`);

    broadcastStateUpdate(); // Broadcast the updated state
    res.json({ status: "success", state, excludedTeams: eliminatedTeams });
  } catch (error) {
    console.error("Error resetting buzzers with exclusions:", error);
    res.status(500).json({ error: "Failed to reset buzzers" });
  }
});

// Board routes
app.get("/api/board", (req, res) => {
  try {
    const boardData = questionsService.getBoardData();
    res.json(boardData);
  } catch (error) {
    console.error("Error getting board data:", error);
    res.status(500).json({ error: "Failed to load board data" });
  }
});

app.get("/api/config", (req, res) => {
  res.json(gameConfig);
});

app.get("/api/question/:category/:points", (req, res) => {
  try {
    const { category, points } = req.params;
    const decodedCategory = decodeURIComponent(category);
    const pointsValue = parseInt(points);
    
    const question = questionsService.getQuestion(decodedCategory, pointsValue);

    if (!question) {
      return res.status(404).json({ error: "Question not found" });
    }

    // Set as current question so admin panel can see it
    questionsService.setCurrentQuestion(decodedCategory, pointsValue);
    
    // Update game state with question data
    // For daily doubles, don't set the value yet - wait for wager configuration
    if (!question.dailyDouble) {
      state.value = question.points;
    }
    state.daily_double = question.dailyDouble;

    res.json({
      question: question.question,
      answer: question.answer,
      answered: question.answered,
    });
  } catch (error) {
    console.error("Error getting question:", error);
    res.status(500).json({ error: "Failed to load question" });
  }
});

app.post("/api/mark-question", (req, res) => {
  try {
    const { category, points, correct } = req.body;
    questionsService.markQuestionAnswered(category, points);
    console.log(
      `Question marked as ${
        correct ? "correct" : "incorrect"
      }: ${category} $${points}`
    );
    broadcastBoardUpdate();
    res.json({ status: "success" });
  } catch (error) {
    console.error("Error marking question:", error);
    res.status(500).json({ error: "Failed to mark question" });
  }
});

app.post("/api/activate-question", (req, res) => {
  try {
    const { category, points } = req.body;
    const question = questionsService.setCurrentQuestion(category, points);

    if (!question) {
      return res
        .status(404)
        .json({ error: "Question not found or already answered" });
    }

    // Clear eliminated teams for new question
    eliminatedTeams = [];

    // Reset buzzer state for new question
    state.buzzed_player = null;

    // Update game state with question data
    state.value = question.points;
    state.daily_double = question.dailyDouble;

    // Send commands to Arduino
    arduino.sendCommand(`value ${question.points}`);
    arduino.sendCommand(`double ${question.dailyDouble ? "y" : "n"}`);
    arduino.sendCommand("reset"); // Reset all buzzers for new question

    console.log(
      `Activated question: ${category} $${points} (${
        question.dailyDouble ? "Daily Double" : "Regular"
      })`
    );

    broadcastBoardUpdate();
    broadcastStateUpdate();

    res.json({
      status: "success",
      question: {
        category: question.category,
        points: question.points,
        dailyDouble: question.dailyDouble,
      },
      state,
    });
  } catch (error) {
    console.error("Error activating question:", error);
    res.status(500).json({ error: "Failed to activate question" });
  }
});

app.post("/api/reset-board", (req, res) => {
  try {
    questionsService.resetAllQuestions();

    // Clear eliminated teams when resetting board
    eliminatedTeams = [];

    console.log("Board reset - all questions available again");
    broadcastBoardUpdate();
    res.json({ status: "success" });
  } catch (error) {
    console.error("Error resetting board:", error);
    res.status(500).json({ error: "Failed to reset board" });
  }
});

app.get("/api/current-question", (req, res) => {
  try {
    const currentQuestion = questionsService.getCurrentQuestion();
    if (!currentQuestion) {
      return res.json({ question: null });
    }

    res.json({
      question: {
        category: currentQuestion.category,
        points: currentQuestion.points,
        question: currentQuestion.question,
        answer: currentQuestion.answer,
        dailyDouble: currentQuestion.dailyDouble,
      },
    });
  } catch (error) {
    console.error("Error getting current question:", error);
    res.status(500).json({ error: "Failed to load current question" });
  }
});

app.get("/debug_state", (req, res) => {
  const html = `
    <h1>Current State</h1>
    <pre>${JSON.stringify(state, null, 2)}</pre>
    <h2>Buzzed Player</h2>
    <p>${state.buzzed_player || "None"}</p>
    <h2>Arduino Connection</h2>
    <p>${arduino.isConnected() ? "Connected" : "Disconnected"}</p>
    <h2>Questions Loaded</h2>
    <p>${questionsService.getCategories().length} categories loaded</p>
    <h2>Arduino Debug Controls</h2>
    <button onclick="fetch('/ready')">Enable All Buzzers</button>
    <button onclick="fetch('/disable_buzzers')">Disable All Buzzers</button>
    <br><br>
    <a href="/">Back to Game</a>
    <br><a href="/board">View Board</a>
  `;
  res.send(html);
});

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\nShutting down gracefully...");
  await arduino.close();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("Shutting down gracefully...");
  await arduino.close();
  process.exit(0);
});
const server = app.listen(PORT, () => {
  console.log(`🚀 Jeopardy Buzzer System running on http://localhost:${PORT}`);
  console.log(
    `📊 Debug state available at http://localhost:${PORT}/debug_state`
  );
});

// WebSocket server
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  console.log('WebSocket client connected');
  wsClients.add(ws);
  
  // Send current state to newly connected client
  ws.send(JSON.stringify({
    type: 'state_update',
    state,
  }));
  
  ws.on('close', () => {
    console.log('WebSocket client disconnected');
    wsClients.delete(ws);
  });
  
  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
    wsClients.delete(ws);
  });
});

console.log('🔌 WebSocket server ready on /ws');
