<script lang="ts">
  import type { Question } from '../types';
  import { api } from '../lib/api';
  import { currentQuestion, showToast } from '../stores/gameStore';
  
  export let category: string;
  export let question: Question;
  
  $: isAnswered = question.answered === true;
  $: isCurrent = question.answered === 'current';
  
  async function handleClick() {
    if (isAnswered) return;
    
    try {
      const data = await api.getQuestion(category, question.points);
      currentQuestion.set({
        category,
        points: question.points,
        question: data.question,
        answer: data.answer,
        dailyDouble: question.dailyDouble || false,
      });
    } catch (error) {
      console.error('Error loading question:', error);
      showToast('Failed to load question', 'error');
    }
  }
  
  let cellClass = '';
  $: {
    if (isAnswered) {
      cellClass = 'answered cursor-not-allowed hover:scale-100';
    } else if (isCurrent) {
      cellClass = 'current-question cursor-pointer';
    } else {
      cellClass = 'bg-blue-700 hover:bg-blue-600 cursor-pointer transition-all transform hover:scale-105';
    }
  }
</script>

<button
  class="question-cell {cellClass} text-yellow-400 font-bold text-center flex items-center justify-center rounded-lg border-2 border-blue-500 relative"
  on:click={handleClick}
  disabled={isAnswered}
>
  {#if isAnswered}
    <div class="text-2xl md:text-3xl lg:text-4xl text-gray-500">✓</div>
  {:else}
    <div class="text-2xl md:text-3xl lg:text-4xl">${question.points}</div>
    {#if isCurrent}
      <div class="absolute top-2 left-2 bg-yellow-400 text-black text-xs px-2 py-1 rounded font-bold">
        ACTIVE
      </div>
    {/if}
  {/if}
</button>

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

  .answered {
    background: linear-gradient(45deg, #1f2937, #374151);
    opacity: 0.6;
    border-color: #4b5563;
  }

  .current-question {
    background: linear-gradient(45deg, #dc2626, #ef4444) !important;
    animation: pulse-red 2s infinite;
    border-color: #fbbf24 !important;
  }

  @keyframes pulse-red {
    0%, 100% {
      box-shadow: 0 0 20px rgba(220, 38, 38, 0.6);
    }
    50% {
      box-shadow: 0 0 30px rgba(220, 38, 38, 0.8);
    }
  }
</style>
