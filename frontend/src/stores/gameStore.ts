import { writable, derived } from 'svelte/store';
import type { BoardData, GameState, CurrentQuestion, TeamColor } from '../types';
import { api } from '../lib/api';

// Board data
export const boardData = writable<BoardData | null>(null);

// Game state (scores, buzzed player, etc)
export const gameState = writable<GameState>({
  value: 0,
  daily_double: false,
  scores: {
    slytherin: 0,
    gryffindor: 0,
    hufflepuff: 0,
    ravenclaw: 0,
  },
  buzzed_player: null,
  buzzers_ready: false,
});

// Current question being displayed
export const currentQuestion = writable<CurrentQuestion | null>(null);

// Eliminated teams for current question
export const eliminatedTeams = writable<string[]>([]);

// Toast notifications
export const toasts = writable<Array<{ id: number; message: string; type: 'success' | 'error' | 'info' }>>([]);

let toastId = 0;
export function showToast(message: string, type: 'success' | 'error' | 'info' = 'success') {
  const id = toastId++;
  toasts.update(t => [...t, { id, message, type }]);
  setTimeout(() => {
    toasts.update(t => t.filter(toast => toast.id !== id));
  }, 3000);
}

// Actions
export async function loadBoard() {
  try {
    const data = await api.getBoard();
    boardData.set(data);
  } catch (error) {
    console.error('Error loading board:', error);
    showToast('Failed to load board', 'error');
  }
}

export async function updateGameState() {
  try {
    const state = await api.getState();
    gameState.set(state);
  } catch (error) {
    console.error('Error updating game state:', error);
  }
}

export async function resetBoard() {
  try {
    await api.resetBoard();
    await loadBoard();
    showToast('Board reset successfully!');
  } catch (error) {
    console.error('Error resetting board:', error);
    showToast('Failed to reset board', 'error');
  }
}

export async function resetBoardAndScores() {
  try {
    // Reset board first
    await api.resetBoard();
    
    // Then reset scores
    const response = await fetch('/reset_scores');
    const data = await response.json();
    
    if (data.status === 'success') {
      gameState.set(data.state);
      await loadBoard();
      showToast('Board and scores reset successfully!');
    } else {
      throw new Error(data.error || 'Failed to reset scores');
    }
  } catch (error: any) {
    console.error('Error resetting board and scores:', error);
    showToast(error.message || 'Failed to reset board and scores', 'error');
  }
}
