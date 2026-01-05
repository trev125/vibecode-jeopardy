<script lang="ts">
  import { toasts } from '../stores/gameStore';
  import { fly } from 'svelte/transition';
</script>

<div class="fixed top-4 right-4 z-50 space-y-2">
  {#each $toasts as toast (toast.id)}
    <div
      transition:fly="{{ x: 300, duration: 300 }}"
      class="px-6 py-3 rounded-lg shadow-lg {toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'} text-white"
    >
      {toast.message}
    </div>
  {/each}
</div>
