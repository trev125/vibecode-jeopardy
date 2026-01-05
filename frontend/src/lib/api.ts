import type { BoardData, GameState, CurrentQuestion, GameConfig } from '../types';

const API_BASE = '';

export const api = {
  // Config operations
  async getConfig(): Promise<GameConfig> {
    const response = await fetch(`${API_BASE}/api/config`);
    if (!response.ok) throw new Error('Failed to load config');
    return response.json();
  },

  // Board operations
  async getBoard(): Promise<BoardData> {
    const response = await fetch(`${API_BASE}/api/board`);
    if (!response.ok) throw new Error('Failed to load board');
    return response.json();
  },

  async resetBoard(): Promise<void> {
    const response = await fetch(`${API_BASE}/api/reset-board`, { method: 'POST' });
    if (!response.ok) throw new Error('Failed to reset board');
  },

  // Question operations
  async getQuestion(category: string, points: number): Promise<{ question: string; answer: string }> {
    const response = await fetch(`${API_BASE}/api/question/${encodeURIComponent(category)}/${points}`);
    if (!response.ok) throw new Error('Failed to load question');
    return response.json();
  },

  async activateQuestion(category: string, points: number): Promise<void> {
    const response = await fetch(`${API_BASE}/api/activate-question`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, points }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to activate question');
    }
  },

  async markQuestion(category: string, points: number, correct: boolean): Promise<void> {
    const response = await fetch(`${API_BASE}/api/mark-question`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, points, correct }),
    });
    if (!response.ok) throw new Error('Failed to mark question');
  },

  async getCurrentQuestion(): Promise<{ question: CurrentQuestion | null }> {
    const response = await fetch(`${API_BASE}/api/current-question`);
    if (!response.ok) throw new Error('Failed to get current question');
    return response.json();
  },

  // Game state
  async getState(): Promise<GameState> {
    const response = await fetch(`${API_BASE}/get_state`);
    if (!response.ok) throw new Error('Failed to get state');
    return response.json();
  },

  // Scoring operations
  async markCorrect(team: string): Promise<void> {
    const response = await fetch(`${API_BASE}/correct/${team}`);
    if (!response.ok) throw new Error('Failed to mark correct');
  },

  async markIncorrect(team: string): Promise<void> {
    const response = await fetch(`${API_BASE}/incorrect/${team}`);
    if (!response.ok) throw new Error('Failed to mark incorrect');
  },

  // Buzzer operations
  async resetBuzzersExclude(excludedTeams: string[]): Promise<void> {
    const response = await fetch(`${API_BASE}/reset_buzzers_exclude`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ excludedTeams }),
    });
    if (!response.ok) throw new Error('Failed to reset buzzers');
  },

  async disableBuzzers(): Promise<void> {
    const response = await fetch(`${API_BASE}/disable_buzzers`);
    if (!response.ok) throw new Error('Failed to disable buzzers');
  },
};
