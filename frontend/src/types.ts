export interface Question {
  question: string;
  answer: string;
  points: number;
  answered: boolean | 'current';
  dailyDouble?: boolean;
}

export interface Category {
  name: string;
  questions: Question[];
}

export interface BoardData {
  categories: Category[];
}

export interface Team {
  id: string;
  name: string;
  displayName: string;
  color: string;
  buzzerNumber: number;
}

export interface GameConfig {
  gameTitle: string;
  teams: Team[];
}

export interface GameState {
  value: number;
  daily_double: boolean;
  scores: {
    slytherin: number;
    gryffindor: number;
    hufflepuff: number;
    ravenclaw: number;
  };
  buzzed_player: string | null;
  buzzers_ready: boolean;
}

export interface CurrentQuestion {
  category: string;
  points: number;
  question: string;
  answer: string;
  dailyDouble: boolean;
}

export type TeamColor = 'slytherin' | 'gryffindor' | 'hufflepuff' | 'ravenclaw';
