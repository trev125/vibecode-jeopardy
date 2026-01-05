<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import GameBoard from './components/GameBoard.svelte';
  import ScoreDisplay from './components/ScoreDisplay.svelte';
  import QuestionModal from './components/QuestionModal.svelte';
  import Toast from './components/Toast.svelte';
  import { loadBoard, resetBoard } from './stores/gameStore';
  import { connectWebSocket, disconnectWebSocket, startPolling, stopPolling } from './stores/websocket';
  import { loadConfig, gameConfig } from './stores/configStore';
  
  onMount(async () => {
    await loadConfig();
    loadBoard();
    
    // Try WebSocket connection
    try {
      connectWebSocket();
    } catch (error) {
      console.error('WebSocket connection failed, falling back to polling:', error);
      startPolling();
    }
  });
  
  onDestroy(() => {
    disconnectWebSocket();
    stopPolling();
  });
  
  async function handleReset() {
    if (confirm('Are you sure you want to reset the entire board?')) {
      await resetBoard();
    }
  }
</script>

<div class="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 font-oswald">
  <!-- Header -->
  <header class="text-center py-8">
    <h1 class="text-6xl font-bold text-yellow-400 drop-shadow-lg mb-2">
      JEOPARDY!
    </h1>
    <p class="text-xl text-blue-200">Harry Potter Edition</p>
    
    <ScoreDisplay />
    
    <div class="mt-4 space-x-4">
      <button
        on:click={handleReset}
        class="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-6 rounded-lg transition-colors"
      >
        🔄 Reset Board
      </button>
      <a
        href="/admin.html"
        target="_blank"
        class="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded-lg transition-colors inline-block"
      >
        🎯 Host Control
      </a>
    </div>
  </header>
  
  <!-- Game Board -->
  <main class="container mx-auto px-4 pb-8">
    <GameBoard />
  </main>
  
  <!-- Question Modal -->
  <QuestionModal />
  
  <!-- Toast Notifications -->
  <Toast />
</div>
