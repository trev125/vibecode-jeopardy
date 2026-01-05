export interface GameState {
  value: number;
  daily_double: boolean;
  scores: Record<string, number>;
  buzzed_player: string | null;
  buzzers_ready: boolean;
}

export interface BuzzerEvent {
  buzzer: {
    player: number;
    timestamp?: number;
  };
}

export interface ScoreData {
  scores: Array<{
    player: number;
    score: number;
  }>;
}

export interface ArduinoMessage
  extends Partial<BuzzerEvent>,
    Partial<ScoreData> {}

export const PLAYER_MAP: Record<number, string> = {
  1: "slytherin",
  2: "gryffindor",
  3: "hufflepuff",
  4: "ravenclaw",
};

export const COLOR_TO_PLAYER_MAP: Record<string, number> = {
  slytherin: 1,
  gryffindor: 2,
  hufflepuff: 3,
  ravenclaw: 4,
};

export const SERIAL_CONFIG = {
  port: "/dev/tty.usbserial-A5069RR4", // Change this to match your Arduino port
  baudRate: 115200,
} as const;
