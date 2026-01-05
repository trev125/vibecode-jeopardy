<script lang="ts">
  import { gameState } from '../stores/gameStore';
  import { gameConfig } from '../stores/configStore';
  
  $: teams = $gameConfig?.teams || [];
  
  // Map colors to Tailwind classes
  const colorClasses: Record<string, { bg: string, border: string }> = {
    green: { bg: 'bg-green-700', border: 'border-green-500' },
    red: { bg: 'bg-red-700', border: 'border-red-500' },
    yellow: { bg: 'bg-yellow-600', border: 'border-yellow-500' },
    blue: { bg: 'bg-blue-600', border: 'border-blue-400' },
  };
  
  function getColorClasses(color: string) {
    return colorClasses[color] || { bg: 'bg-gray-700', border: 'border-gray-500' };
  }
</script>

<div class="flex justify-around space-x-4 my-6">
  {#each teams as team}
    {@const colors = getColorClasses(team.color)}
    <div class="{colors.bg} text-white px-6 py-3 rounded-lg border-2 {colors.border}">
      <div class="text-sm font-semibold">{team.name}</div>
      <div class="text-3xl font-bold">${$gameState.scores[team.id]}</div>
    </div>
  {/each}
</div>
