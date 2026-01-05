import { writable, get } from 'svelte/store';
import type { CurrentQuestion } from '../types';
import { api } from '../lib/api';
import { showToast, gameState } from './gameStore';

export const adminState = writable({
  currentQuestion: null as CurrentQuestion | null,
});

// Track teams that have gotten the current question wrong
let eliminatedTeamsForQuestion: string[] = [];
let currentQuestionKey = '';

export async function loadCurrentQuestion() {
  try {
    const response = await api.getCurrentQuestion();
    const question = response.question;
    
    // Reset eliminated teams when question changes
    const newKey = question ? `${question.category}-${question.points}` : '';
    if (newKey !== currentQuestionKey) {
      currentQuestionKey = newKey;
      eliminatedTeamsForQuestion = [];
      console.log('New question loaded, reset eliminated teams');
    }
    
    adminState.update(state => ({
      ...state,
      currentQuestion: question,
    }));
  } catch (error) {
    console.error('Error loading current question:', error);
  }
}

export async function activateBuzzers() {
  try {
    const response = await fetch('/ready');
    if (response.ok) {
      showToast('Buzzers activated!', 'success');
    } else {
      const result = await response.json();
      showToast(result.error || 'Error activating buzzers', 'error');
    }
  } catch (error) {
    showToast('Connection error', 'error');
  }
}

export async function resetScores() {
  try {
    const response = await fetch('/reset_scores');
    const data = await response.json();
    
    if (data.status === 'success') {
      showToast('Scores reset!', 'success');
      gameState.set(data.state);
    } else {
      showToast(data.error || 'Error resetting scores', 'error');
    }
  } catch (error) {
    showToast('Connection error', 'error');
  }
}

export async function resetBuzzers() {
  try {
    const response = await fetch('/reset_buzzers');
    const data = await response.json();
    
    if (data.status === 'success') {
      showToast('Buzzers reset!', 'success');
      gameState.set(data.state);
    } else {
      showToast(data.error || 'Error resetting buzzers', 'error');
    }
  } catch (error) {
    showToast('Connection error', 'error');
  }
}

export async function skipQuestion() {
  try {
    console.log('Skipping current question...');
    const response = await fetch('/skip_question', { method: 'POST' });
    
    if (response.ok) {
      showToast('Question skipped - no points awarded', 'info');
      // Reset the eliminated teams list since the question is done
      eliminatedTeamsForQuestion = [];
      currentQuestionKey = '';
    } else {
      const result = await response.json();
      showToast(result.error || 'Failed to skip question', 'error');
    }
  } catch (error) {
    console.error('Error skipping question:', error);
    showToast('Failed to skip question', 'error');
  }
}

export async function markCurrentCorrect() {
  try {
    const state = get(gameState);
    
    if (!state.buzzed_player) {
      showToast('No player has buzzed in!', 'error');
      return;
    }
    
    const response = await fetch(`/correct/${state.buzzed_player}`);
    
    if (response.ok) {
      const result = await response.json();
      gameState.set(result.state);
      
      const points = state.value * (state.daily_double ? 2 : 1);
      showToast(
        `${state.buzzed_player.toUpperCase()} team got it right! +$${points}`,
        'success'
      );
    } else {
      showToast('Failed to award points', 'error');
    }
  } catch (error) {
    console.error('Error processing correct answer:', error);
    showToast('Failed to process correct answer', 'error');
  }
}

export async function markCurrentIncorrect() {
  try {
    const state = get(gameState);
    
    if (!state.buzzed_player) {
      showToast('No player has buzzed in!', 'error');
      return;
    }
    
    const buzzedTeam = state.buzzed_player; // Save this before it gets cleared
    console.log(`Marking ${buzzedTeam} as incorrect...`);
    
    const response = await fetch(`/incorrect/${buzzedTeam}`);
    
    if (response.ok) {
      const result = await response.json();
      gameState.set(result.state);
      console.log(`Incorrect response received. Waiting 150ms before resetting buzzers...`);
      
      // Add this team to the eliminated list for this question
      if (!eliminatedTeamsForQuestion.includes(buzzedTeam)) {
        eliminatedTeamsForQuestion.push(buzzedTeam);
      }
      console.log(`Eliminated teams for this question: ${eliminatedTeamsForQuestion.join(', ')}`);
      
      // Wait a bit for Arduino to process the incorrect command
      await new Promise(resolve => setTimeout(resolve, 150));
      
      // Exclude ALL teams that have gotten this question wrong
      console.log(`Calling /reset_buzzers_exclude with excluded teams: ${eliminatedTeamsForQuestion}`);
      const resetResponse = await fetch('/reset_buzzers_exclude', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ excludedTeams: eliminatedTeamsForQuestion }),
      });
      
      if (resetResponse.ok) {
        console.log(`Buzzers reset successfully`);
        const remainingTeams = ['slytherin', 'gryffindor', 'hufflepuff', 'ravenclaw']
          .filter(team => !eliminatedTeamsForQuestion.includes(team));
        
        const points = state.value * (state.daily_double ? 2 : 1);
        
        if (remainingTeams.length > 0) {
          showToast(
            `${buzzedTeam.toUpperCase()} team got it wrong! -$${points}. ${remainingTeams.map(t => t.toUpperCase()).join(', ')} can still buzz in.`,
            'success'
          );
        } else {
          showToast(
            `${buzzedTeam.toUpperCase()} team got it wrong! -$${points}. No teams left.`,
            'success'
          );
        }
      } else {
        console.error(`Failed to reset buzzers. Status: ${resetResponse.status}`);
        showToast('Failed to reset buzzers', 'error');
      }
    } else {
      console.error(`Failed to mark incorrect. Status: ${response.status}`);
      showToast('Failed to deduct points', 'error');
    }
  } catch (error) {
    console.error('Error processing incorrect answer:', error);
    showToast('Failed to process incorrect answer', 'error');
  }
}
