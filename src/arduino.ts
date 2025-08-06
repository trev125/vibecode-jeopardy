import { SerialPort } from "serialport";
import { ReadlineParser } from "@serialport/parser-readline";
import { EventEmitter } from "events";
import {
  SERIAL_CONFIG,
  PLAYER_MAP,
  ArduinoMessage,
  BuzzerEvent,
  ScoreData,
} from "./types";

export class ArduinoController extends EventEmitter {
  private port: SerialPort | null = null;
  private parser: ReadlineParser | null = null;
  private connected = false;

  constructor() {
    super();
    this.initializeSerial();
  }

  private async initializeSerial() {
    console.log(`Attempting to connect to Arduino at ${SERIAL_CONFIG.port}...`);
    try {
      this.port = new SerialPort({
        path: SERIAL_CONFIG.port,
        baudRate: SERIAL_CONFIG.baudRate,
      });

      this.parser = this.port.pipe(new ReadlineParser({ delimiter: "\n" }));

      this.port.on("open", () => {
        console.log(`✅ Successfully connected to ${SERIAL_CONFIG.port}`);
        this.connected = true;
        this.emit("connected");
      });

      this.port.on("error", (error: Error) => {
        console.error(`❌ Serial port error: ${error.message}`);
        this.connected = false;
        this.emit("error", error);
      });

      this.port.on("close", () => {
        console.log(`📪 Serial port closed`);
        this.connected = false;
      });

      this.parser.on("data", (data: string) => {
        this.handleSerialData(data.trim());
      });
    } catch (error) {
      console.error(`❌ Error connecting to serial port: ${error}`);
      console.log("🔧 Troubleshooting tips:");
      console.log("   1. Make sure Arduino is connected via USB");
      console.log("   2. Check if another program is using the serial port");
      console.log("   3. Try unplugging and reconnecting the Arduino");
      console.log("   4. Available ports:", await this.listAvailablePorts());
      console.log(
        "📱 The web interface will run but cannot communicate with Arduino"
      );
      this.connected = false;
    }
  }

  private async listAvailablePorts(): Promise<string[]> {
    try {
      const { SerialPort } = await import("serialport");
      const ports = await SerialPort.list();
      return ports.map((port) => port.path);
    } catch (error) {
      return ["Unable to list ports"];
    }
  }

  private handleSerialData(data: string) {
    console.log(`Received from Arduino: ${data}`);

    // Handle complete JSON messages
    if (data.startsWith("{") && data.endsWith("}")) {
      try {
        const parsed: ArduinoMessage = JSON.parse(data);
        console.log(`Parsed JSON:`, parsed);

        // Process buzzer events
        if (parsed.buzzer) {
          this.handleBuzzerEvent(parsed as BuzzerEvent);
        }

        // Process score data
        if (parsed.scores) {
          this.handleScoreData(parsed as ScoreData);
        }
      } catch (error) {
        console.error(`Error parsing JSON: ${error}`);
      }
    } else {
      // Handle non-JSON data (if any)
      console.log(`Non-JSON data: ${data}`);
    }
  }

  private handleBuzzerEvent(data: BuzzerEvent) {
    const playerIdx = data.buzzer.player;
    console.log(`BUZZER EVENT: Player ${playerIdx} buzzed in!`);

    if (playerIdx in PLAYER_MAP) {
      const playerColor = PLAYER_MAP[playerIdx];
      console.log(`Updated state: Player ${playerColor} buzzed in first!`);
      this.emit("buzzer", playerColor);
    }
  }

  private handleScoreData(data: ScoreData) {
    const scores: Record<string, number> = {};

    for (const player of data.scores) {
      const playerColor = PLAYER_MAP[player.player];
      if (playerColor) {
        scores[playerColor] = player.score;
      }
    }

    console.log(`Score update:`, scores);
    this.emit("scores", scores);

    // Reset buzzed player after scores are updated
    // This assumes scores are sent after a question is complete
    this.emit("reset-buzzer");
  }

  public async sendCommand(command: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.connected || !this.port) {
        console.log(
          `⚠️  Would send command: ${command} (but serial not connected - connected: ${
            this.connected
          }, port: ${this.port ? "exists" : "null"})`
        );
        resolve();
        return;
      }

      this.port.write(`${command}\n`, (error: Error | null | undefined) => {
        if (error) {
          console.error(`❌ Error sending command: ${error}`);
          reject(error);
        } else {
          console.log(`📤 Sent command: ${command}`);
          // Give Arduino a moment to process
          setTimeout(resolve, 100);
        }
      });
    });
  }

  // Helper method to enable specific players (1-indexed)
  public async enablePlayers(playerNumbers: number[]): Promise<void> {
    if (playerNumbers.length === 0) {
      return this.sendCommand("disable");
    }
    if (playerNumbers.length === 4) {
      return this.sendCommand("ready"); // Enable all
    }
    const playersStr = playerNumbers.join(",");
    return this.sendCommand(`enable ${playersStr}`);
  }

  // Helper method to enable all players except specified ones
  public async enableAllExcept(excludedPlayers: string[]): Promise<void> {
    const allPlayers = [1, 2, 3, 4];
    const enabledPlayers = allPlayers.filter((playerNum) => {
      const playerColor = PLAYER_MAP[playerNum];
      return !excludedPlayers.includes(playerColor);
    });
    return this.enablePlayers(enabledPlayers);
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public async close() {
    if (this.port && this.port.isOpen) {
      await new Promise<void>((resolve) => {
        this.port!.close(() => resolve());
      });
    }
  }
}
