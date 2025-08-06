import express from "express";
import cors from "cors";
import path from "path";
import { ArduinoController } from "./arduino";
import { GameState, COLOR_TO_PLAYER_MAP } from "./types";
import { QuestionsService } from "./questions";

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize services
const arduino = new ArduinoController();
const questionsService = new QuestionsService();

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
};

// Track eliminated teams for current question
let eliminatedTeams: string[] = [];

// Arduino event handlers
arduino.on("buzzer", (playerColor: string) => {
  // Since Arduino now handles elimination, we just accept all buzzer events
  state.buzzed_player = playerColor;
  console.log(`State updated: Player ${playerColor} buzzed in first!`);
  console.log("Current state:", state);
});

arduino.on("scores", (scores: Record<string, number>) => {
  Object.assign(state.scores, scores);
  console.log("Scores updated:", state.scores);
});

arduino.on("reset-buzzer", () => {
  state.buzzed_player = null;
  console.log("Buzzer state reset");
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

app.get("/ready", async (req, res) => {
  try {
    // Reset buzzer state when activating buzzers
    state.buzzed_player = null;

    // Enable all players (no one eliminated yet)
    await arduino.sendCommand("ready");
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

      // Clear eliminated teams since question is complete
      eliminatedTeams = [];

      // Reset buzzer state since question is complete
      state.buzzed_player = null;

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
      await arduino.sendCommand("incorrect");
      res.json({ status: "success", state });
    } else {
      res.status(400).json({ error: "Invalid team" });
    }
  } catch (error) {
    console.error("Error processing incorrect answer:", error);
    res.status(500).json({ error: "Failed to process incorrect answer" });
  }
});

app.get("/reset_scores", (req, res) => {
  try {
    for (const team in state.scores) {
      state.scores[team] = 0;
    }
    console.log("Scores reset");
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
    state.buzzed_player = null;

    // Update server-side eliminated teams list
    eliminatedTeams = excludedTeams || [];

    // Enable only non-eliminated players on Arduino
    await arduino.enableAllExcept(eliminatedTeams);
    console.log(`Buzzers reset excluding teams: ${eliminatedTeams.join(", ")}`);

    res.json({ status: "success", state, excludedTeams: eliminatedTeams });
  } catch (error) {
    console.error("Error resetting buzzers with exclusions:", error);
    res.status(500).json({ error: "Failed to reset buzzers" });
  }
});

// Board routes
app.get("/board", (req, res) => {
  res.sendFile(path.join(__dirname, "../public/board.html"));
});

app.get("/api/board", (req, res) => {
  try {
    const boardData = questionsService.getBoardData();
    res.json(boardData);
  } catch (error) {
    console.error("Error getting board data:", error);
    res.status(500).json({ error: "Failed to load board data" });
  }
});

app.get("/api/question/:category/:points", (req, res) => {
  try {
    const { category, points } = req.params;
    const question = questionsService.getQuestion(
      decodeURIComponent(category),
      parseInt(points)
    );

    if (!question) {
      return res.status(404).json({ error: "Question not found" });
    }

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

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Jeopardy Buzzer System running on http://localhost:${PORT}`);
  console.log(
    `📊 Debug state available at http://localhost:${PORT}/debug_state`
  );
});
