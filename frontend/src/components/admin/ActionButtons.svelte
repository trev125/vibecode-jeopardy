<script lang="ts">
  import { resetScores } from '../../stores/adminStore';
  import { resetBoard, resetBoardAndScores } from '../../stores/gameStore';
  
  async function handleResetBoard() {
    if (confirm('Are you sure you want to reset the board? All question progress will be lost.')) {
      await resetBoard();
    }
  }
  
  async function handleResetBoardAndScores() {
    if (confirm('Are you sure you want to reset BOTH the board and scores? This will reset everything!')) {
      await resetBoardAndScores();
    }
  }
</script>

<div class="text-center space-x-4">
  <button
    on:click={resetScores}
    class="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-6 rounded-md transition-colors"
  >
    🔄 Reset Scores
  </button>
  <button
    on:click={handleResetBoard}
    class="bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-6 rounded-md transition-colors"
  >
    🎯 Reset Board
  </button>
  <button
    on:click={handleResetBoardAndScores}
    class="bg-purple-500 hover:bg-purple-600 text-white font-bold py-3 px-6 rounded-md transition-colors"
  >
    🔄 Reset Board & Scores
  </button>
</div>
