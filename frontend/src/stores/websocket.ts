import { gameState, updateGameState, loadBoard } from './gameStore';

let ws: WebSocket | null = null;
let reconnectTimeout: NodeJS.Timeout | null = null;

export function connectWebSocket() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.hostname}:${window.location.port || 3000}/ws`;
  
  ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    console.log('WebSocket connected');
  };

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      
      switch (data.type) {
        case 'state_update':
          gameState.set(data.state);
          break;
        case 'board_update':
          loadBoard();
          break;
        default:
          console.log('Unknown WebSocket message:', data);
      }
    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
    }
  };

  ws.onerror = (error) => {
    console.error('WebSocket error:', error);
  };

  ws.onclose = () => {
    console.log('WebSocket disconnected, reconnecting in 3s...');
    reconnectTimeout = setTimeout(() => {
      connectWebSocket();
    }, 3000);
  };
}

export function disconnectWebSocket() {
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
  }
  if (ws) {
    ws.close();
    ws = null;
  }
}

// Fallback polling if WebSocket fails
let pollingInterval: NodeJS.Timeout | null = null;

export function startPolling() {
  updateGameState();
  pollingInterval = setInterval(updateGameState, 2000);
}

export function stopPolling() {
  if (pollingInterval) {
    clearInterval(pollingInterval);
  }
}
