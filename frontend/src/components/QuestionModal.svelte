<script lang="ts">
  import { currentQuestion, gameState, boardData } from '../stores/gameStore';
  import BuzzerStatus from './BuzzerStatus.svelte';
  
  let showAnswer = false;
  let previousIsAnswered = false;
  
  $: question = $currentQuestion;
  $: buzzedPlayer = $gameState.buzzed_player;
  
  // Check if question is answered in the board data
  $: isQuestionAnswered = question && $boardData?.categories
    .find(c => c.name === question.category)
    ?.questions.find(q => q.points === question.points)
    ?.answered === true;
  
  // Reset showAnswer when question changes
  $: if (question) {
    showAnswer = false;
    previousIsAnswered = false;
  }
  
  // Show answer when question is marked as answered
  // For daily doubles: show immediately (they're done whether correct or incorrect)
  // For regular questions: 2 second delay (only marked answered when correct)
  $: if (isQuestionAnswered && !previousIsAnswered) {
    previousIsAnswered = true;
    
    // Check if it's a daily double
    const isDailyDouble = question?.dailyDouble || $gameState.daily_double;
    
    if (isDailyDouble) {
      // Show answer immediately for daily doubles
      showAnswer = true;
    } else {
      // 2 second delay for regular questions (marked correct)
      setTimeout(() => {
        showAnswer = true;
      }, 2000);
    }
  }
  
  function close() {
    currentQuestion.set(null);
    showAnswer = false;
  }
  
  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      close();
    }
  }
</script>

<svelte:window on:keydown={handleKeydown} />

{#if question}
  <div class="fixed inset-0 bg-black bg-opacity-75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <div class="bg-blue-900 rounded-xl shadow-2xl max-w-4xl w-full max-h-screen overflow-y-auto border-4 border-yellow-400">
      <div class="p-8 text-center relative">
        <button
          on:click={close}
          class="absolute top-4 right-4 text-white hover:text-yellow-400 text-3xl font-bold"
        >
          ✕
        </button>
        
        <div class="text-yellow-400 text-2xl font-bold mb-4">{question.category}</div>
        
        {#if question.dailyDouble}
          <div class="mb-4">
            <div class="bg-red-600 text-white px-6 py-3 rounded-lg border-4 border-yellow-400 animate-pulse shadow-lg">
              <div class="text-2xl font-black tracking-wider">⚡ DAILY DOUBLE! ⚡</div>
              <div class="text-sm font-semibold mt-1">Think about how many points you want to wager</div>
            </div>
          </div>
        {/if}
        
        <div class="text-6xl font-bold text-white mb-8">${question.points}</div>
        <div class="text-3xl text-blue-100 mb-8 leading-relaxed">{question.question}</div>
        
        {#if $gameState.buzzers_ready && !$gameState.buzzed_player}
          <div class="mb-6">
            <div class="bg-green-500 text-white px-6 py-3 rounded-lg border-2 border-green-300 animate-pulse shadow-lg">
              <div class="text-xl font-bold">🚨 BUZZERS ACTIVE - Ready to Buzz In! 🚨</div>
            </div>
          </div>
        {/if}
        
        <BuzzerStatus />
        
        {#if showAnswer}
          <div class="mt-8">
            <div class="bg-yellow-400 text-black p-6 rounded-lg text-2xl font-bold">
              {question.answer}
            </div>
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}
