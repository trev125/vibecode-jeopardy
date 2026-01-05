<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import CurrentQuestion from './components/admin/CurrentQuestion.svelte';
  import ScoresTable from './components/admin/ScoresTable.svelte';
  import ActionButtons from './components/admin/ActionButtons.svelte';
  import Toast from './components/Toast.svelte';
  import { updateGameState, showToast } from './stores/gameStore';
  import { connectWebSocket, disconnectWebSocket, startPolling, stopPolling } from './stores/websocket';
  import { loadCurrentQuestion, activateBuzzers } from './stores/adminStore';
  import { loadConfig } from './stores/configStore';
  
  onMount(() => {
    loadConfig();
    updateGameState();
    loadCurrentQuestion();
    
    // Try WebSocket connection
    try {
      connectWebSocket();
    } catch (error) {
      console.error('WebSocket connection failed, falling back to polling:', error);
      startPolling();
    }
    
    // Poll for current question updates
    const interval = setInterval(loadCurrentQuestion, 2000);
    
    return () => clearInterval(interval);
  });
  
  onDestroy(() => {
    disconnectWebSocket();
    stopPolling();
  });
</script>

<div class="min-h-screen bg-gray-100 font-sans">
  <div class="max-w-4xl mx-auto p-5">
    <h1 class="text-3xl font-bold text-gray-800 text-center mb-6">
      🎯 Jeopardy Host Control
    </h1>
    
    <CurrentQuestion />
    
    <div class="flex space-x-4 mb-6">
      <button
        on:click={activateBuzzers}
        class="bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-6 rounded-lg text-lg shadow-md transition-colors flex-1"
      >
        🚨 I'm Ready – Enable Buzzers
      </button>
    </div>
    
    <div class="text-center mb-6">
      <a
        href="http://localhost:5173"
        target="_blank"
        class="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-lg transition-colors inline-block"
      >
        📋 View Jeopardy Board
      </a>
    </div>
    
    <ScoresTable />
    
    <ActionButtons />
  </div>
  
  <Toast />
</div>
