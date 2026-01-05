<script lang="ts">
  import { gameState } from '../../stores/gameStore';
  import { resetBuzzers } from '../../stores/adminStore';
  import { gameConfig } from '../../stores/configStore';
  
  $: state = $gameState;
  $: scores = state.scores;
  $: buzzedPlayer = state.buzzed_player;
  $: teams = $gameConfig?.teams || [];
</script>

<div class="mb-6">
  <h2 class="text-2xl font-bold text-gray-700 border-b-2 border-blue-400 pb-2 mb-4">
    📊 Scores
  </h2>
  
  <div class="bg-white rounded-lg shadow-md overflow-hidden">
    <table class="w-full">
      <thead>
        <tr class="bg-blue-500 text-white">
          <th class="px-4 py-3 text-left font-bold">Team</th>
          <th class="px-4 py-3 text-left font-bold">Score</th>
          <th class="px-4 py-3 text-left font-bold">Status</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-200">
        {#each teams as team}
          {@const isBuzzed = buzzedPlayer === team.id}
          <tr class="hover:bg-gray-50 transition-colors {isBuzzed ? 'bg-yellow-50 font-bold' : ''}">
            <td class="px-4 py-3 font-medium {isBuzzed ? 'text-yellow-800' : 'text-gray-900'}">
              {team.name}
            </td>
            <td class="px-4 py-3 text-lg font-semibold {isBuzzed ? 'text-yellow-800' : 'text-gray-700'}">
              {scores[team.id]}
            </td>
            <td class="px-4 py-3">
              {#if isBuzzed}
                <strong class="text-yellow-700 bg-yellow-100 px-2 py-1 rounded-full text-sm">
                  🔔 Buzzed In!
                </strong>
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  
  {#if buzzedPlayer}
    <div class="mt-4 text-center">
      <button
        on:click={resetBuzzers}
        class="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-md transition-colors"
      >
        🔕 Reset Buzzers
      </button>
    </div>
  {/if}
</div>

<style>
  .bg-yellow-50 {
    animation: pulse 1s infinite;
  }
  
  @keyframes pulse {
    0%, 100% {
      background-color: #ffffa3;
    }
    50% {
      background-color: #ffff70;
    }
  }
</style>
