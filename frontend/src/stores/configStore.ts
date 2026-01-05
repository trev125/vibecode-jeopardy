import { writable } from 'svelte/store';
import type { GameConfig } from '../types';
import { api } from '../lib/api';

export const gameConfig = writable<GameConfig | null>(null);

export async function loadConfig() {
  try {
    const config = await api.getConfig();
    gameConfig.set(config);
    return config;
  } catch (error) {
    console.error('Error loading config:', error);
    return null;
  }
}
