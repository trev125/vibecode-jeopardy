<script lang="ts">
  import { adminState, markCurrentCorrect, markCurrentIncorrect, activateBuzzers, skipQuestion } from '../../stores/adminStore';
  import { gameState } from '../../stores/gameStore';
  import { gameConfig } from '../../stores/configStore';
  
  $: question = $adminState.currentQuestion;
  $: state = $gameState;
  $: buzzedPlayer = state.buzzed_player;
  $: teams = $gameConfig?.teams || [];
  
  let buttonsDisabled = false;
  let showAnswer = false;
  
  // Daily Double state
  let dailyDoubleTeam = '';
  let dailyDoubleWager = 0;
  let isDailyDoubleConfigured = false;
  
  // Track current question to detect changes
  let currentQuestionKey = '';
  
  // Reset when question actually changes (not on every reactive update)
  $: {
    const newKey = question ? `${question.category}-${question.points}` : '';
    if (newKey !== currentQuestionKey) {
      currentQuestionKey = newKey;
      buttonsDisabled = false;
      showAnswer = true; // Always show answer immediately for admin
      
      // Reset daily double state
      if (question?.dailyDouble) {
        dailyDoubleTeam = '';
        dailyDoubleWager = question.points; // Default to question value
        isDailyDoubleConfigured = false;
      } else {
        isDailyDoubleConfigured = true; // Not a daily double, so "configured"
      }
    }
  }
  
  // Re-enable buttons when a new player buzzes in, OR when buzzers are ready but no one has buzzed
  $: if (buzzedPlayer) {
    buttonsDisabled = false;
  } else if (state.buzzers_ready && !buzzedPlayer) {
    // If buzzers are ready but no one has buzzed in, enable the skip button
    buttonsDisabled = false;
  }
  
  function getPlayerName(player: string | null) {
    if (!player) return '';
    const team = teams.find(t => t.id === player);
    return team?.name || player.charAt(0).toUpperCase() + player.slice(1);
  }
  
  $: displayPoints = question && isDailyDoubleConfigured && dailyDoubleWager > 0
    ? dailyDoubleWager
    : question?.points || 0;
  
  async function handleActivateBuzzers() {
    await activateBuzzers();
  }
  
  async function handleSetDailyDouble() {
    if (!dailyDoubleTeam || dailyDoubleWager <= 0) {
      return;
    }
    
    // Set the state value to the wagered amount
    await fetch('/set_daily_double', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        team: dailyDoubleTeam, 
        wager: dailyDoubleWager 
      }),
    });
    
    isDailyDoubleConfigured = true;
  }
  
  async function handleCorrect() {
    buttonsDisabled = true;
    await markCurrentCorrect();
  }
  
  async function handleIncorrect() {
    buttonsDisabled = true;
    await markCurrentIncorrect();
  }
  
  async function handleSkipQuestion() {
    buttonsDisabled = true;
    await skipQuestion();
  }
</script>

{#if question}
  <div class="bg-white p-6 rounded-lg shadow-md mb-6">
    <h2 class="text-xl font-bold text-gray-800 mb-4">📝 Current Question</h2>
    
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <div class="text-sm font-medium text-gray-600 mb-1">Category & Points</div>
        <div class="text-lg font-semibold text-blue-600">
          {question.category} - ${displayPoints}
          {#if question.dailyDouble || state.daily_double}
            <span class="text-yellow-600">(Daily Double!)</span>
          {/if}
        </div>
      </div>
      <div>
        <div class="text-sm font-medium text-gray-600 mb-1">Question</div>
        <div class="text-base text-gray-800">{question.question}</div>
      </div>
    </div>
    
    <div class="mt-4">
      <div class="text-sm font-medium text-gray-600 mb-1">Answer</div>
      <div class="text-base font-medium text-green-700 bg-green-50 p-3 rounded border">
        {question.answer}
      </div>
    </div>
    
    {#if question.dailyDouble && !isDailyDoubleConfigured}
      <!-- Daily Double Configuration -->
      <div class="mt-6 bg-yellow-50 border-2 border-yellow-400 p-4 rounded-lg">
        <h3 class="text-lg font-bold text-yellow-800 mb-3">⚡ Daily Double Configuration</h3>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label for="dd-team" class="block text-sm font-medium text-gray-700 mb-2">
              Which team selected this question?
            </label>
            <select
              id="dd-team"
              bind:value={dailyDoubleTeam}
              class="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-yellow-500"
            >
              <option value="">-- Select Team --</option>
              {#each teams as team}
                <option value={team.id}>{team.name}</option>
              {/each}
            </select>
          </div>
          
          <div>
            <label for="dd-wager" class="block text-sm font-medium text-gray-700 mb-2">
              Wager Amount
            </label>
            <input
              id="dd-wager"
              type="number"
              bind:value={dailyDoubleWager}
              class="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-yellow-500"
            />
          </div>
        </div>
        
        <button
          on:click={handleSetDailyDouble}
          disabled={!dailyDoubleTeam || dailyDoubleWager <= 0}
          class="w-full bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-lg transition-colors"
        >
          Set Daily Double
        </button>
      </div>
    {:else if !question.dailyDouble}
      <!-- Regular Question - Buzzer Controls -->
      <div class="mt-4">
        <div class="text-sm font-medium text-gray-600 mb-1">Buzzer Status</div>
        {#if buzzedPlayer}
          <div class="text-base font-medium p-3 rounded border bg-yellow-100 text-yellow-800">
            <strong>🔔 {getPlayerName(buzzedPlayer)} Team has buzzed in!</strong>
          </div>
        {:else}
          <div class="text-base font-medium p-3 rounded border bg-gray-50 text-gray-700">
            No one has buzzed in yet
          </div>
        {/if}
      </div>
      
      <div class="mt-4">
        <button
          on:click={handleActivateBuzzers}
          class="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
        >
          🚨 Activate Buzzers
        </button>
      </div>
    {/if}
    
    {#if isDailyDoubleConfigured}
      <div class="mt-6 flex gap-4">
        <button
          on:click={handleCorrect}
          disabled={buttonsDisabled || (!question.dailyDouble && !buzzedPlayer)}
          class="bg-green-500 hover:bg-green-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-lg transition-colors flex-1"
        >
          ✅ Mark {question.dailyDouble ? getPlayerName(dailyDoubleTeam) : 'Buzzed Player'} Correct
        </button>
        <button
          on:click={handleIncorrect}
          disabled={buttonsDisabled || (!question.dailyDouble && !buzzedPlayer)}
          class="bg-red-500 hover:bg-red-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-lg transition-colors flex-1"
        >
          ❌ Mark {question.dailyDouble ? getPlayerName(dailyDoubleTeam) : 'Buzzed Player'} Incorrect
        </button>
      </div>
      
      {#if !question.dailyDouble && !buzzedPlayer && state.buzzers_ready}
        <div class="mt-4">
          <button
            on:click={handleSkipQuestion}
            disabled={buttonsDisabled}
            class="w-full bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-lg transition-colors"
          >
            ⏭️ Skip Question (No teams can answer)
          </button>
        </div>
      {/if}
      
      {#if buttonsDisabled}
        <div class="mt-4 text-center text-sm text-gray-600">
          Question answered! You can select a new question from the board.
        </div>
      {/if}
    {/if}
  </div>
{/if}
