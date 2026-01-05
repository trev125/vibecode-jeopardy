<script lang="ts">
  import { gameState, eliminatedTeams } from '../stores/gameStore';

  $: buzzedPlayer = $gameState.buzzed_player;
  $: eliminated = $eliminatedTeams;
  
  const teamColors: Record<string, string> = {
    slytherin: 'bg-green-500 border-green-600 text-white',
    gryffindor: 'bg-red-500 border-red-600 text-white',
    hufflepuff: 'bg-yellow-500 border-yellow-600 text-white',
    ravenclaw: 'bg-blue-500 border-blue-600 text-white',
  };
  
  $: colorClass = buzzedPlayer ? teamColors[buzzedPlayer] || 'bg-yellow-400 border-yellow-600 text-black' : '';
  
  $: remainingTeams = ['slytherin', 'gryffindor', 'hufflepuff', 'ravenclaw']
    .filter(team => !eliminated.includes(team));
</script>

{#if buzzedPlayer}
  <div class="mb-6">
    <div class="{colorClass} p-4 rounded-lg border-2">
      <div class="text-lg font-bold mb-2">🚨 BUZZER ACTIVATED!</div>
      <div class="text-xl font-black">{buzzedPlayer.toUpperCase()} TEAM BUZZED IN!</div>
      {#if eliminated.length > 0}
        <div class="text-sm mt-2 opacity-75">
          Eliminated: {eliminated.map(t => t.toUpperCase()).join(', ')}
        </div>
      {/if}
    </div>
  </div>
{:else if eliminated.length > 0}
  <div class="mb-6">
    <div class="bg-gray-600 text-white p-4 rounded-lg border-2">
      <div class="text-lg font-bold mb-2">⏳ WAITING FOR BUZZER</div>
      <div class="text-sm">Eliminated: {eliminated.map(t => t.toUpperCase()).join(', ')}</div>
      <div class="text-sm mt-1">Available: {remainingTeams.map(t => t.toUpperCase()).join(', ')}</div>
    </div>
  </div>
{/if}
