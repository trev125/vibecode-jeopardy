<script lang="ts">
  import { boardData } from '../stores/gameStore';
  import QuestionCell from './QuestionCell.svelte';
  
  const pointValues = [100, 200, 300, 400, 500];
</script>

{#if $boardData}
  <div class="bg-black rounded-xl p-4 shadow-2xl">
    <!-- Categories Row -->
    <div class="grid grid-cols-5 gap-2 mb-2">
      {#each $boardData.categories as category}
        <div class="bg-blue-800 text-yellow-400 font-bold text-center py-4 px-2 rounded-lg border-2 border-yellow-400">
          <div class="text-lg md:text-xl lg:text-2xl leading-tight">
            {category.name.toUpperCase()}
          </div>
        </div>
      {/each}
    </div>
    
    <!-- Questions Grid -->
    <div class="grid grid-cols-5 gap-2">
      {#each pointValues as points}
        {#each $boardData.categories as category}
          {@const question = category.questions.find(q => q.points === points)}
          {#if question}
            <QuestionCell category={category.name} {question} />
          {:else}
            <div class="question-cell bg-gray-800 rounded-lg border-2 border-gray-600" />
          {/if}
        {/each}
      {/each}
    </div>
  </div>
{:else}
  <div class="text-white text-center py-12">
    <div class="text-2xl mb-4">Loading game board...</div>
  </div>
{/if}

<style>
  .question-cell {
    aspect-ratio: 2;
    min-height: 100px;
  }

  @media (max-width: 768px) {
    .question-cell {
      min-height: 80px;
    }
  }
</style>
