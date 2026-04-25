<template>
  <div class="game-container">
    <div class="game-ui">
      <div class="top-bar">
        <div class="stat-item">
          <span class="stat-label">积分</span>
          <span class="stat-value">{{ score }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">金币</span>
          <span class="stat-value coins">{{ coins }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">关卡</span>
          <span class="stat-value level">第{{ level }}关</span>
        </div>
      </div>
      
      <div v-if="showMessage" class="message-overlay">
        <div class="message-box" :class="messageType">
          <h2>{{ messageText }}</h2>
          <p v-if="messageDetails">{{ messageDetails }}</p>
        </div>
      </div>
    </div>
    
    <div ref="gameCanvas" class="game-canvas"></div>
    
    <div class="controls">
      <div class="d-pad">
        <button 
          class="d-btn up" 
          @mousedown="onUpDown" 
          @mouseup="onUpUp"
          @mouseleave="onUpUp"
          @touchstart.prevent="onUpDown"
          @touchend.prevent="onUpUp"
        >
          ↑
        </button>
        <div class="d-pad-row">
          <button 
            class="d-btn left" 
            @mousedown="onLeftDown" 
            @mouseup="onLeftUp"
            @mouseleave="onLeftUp"
            @touchstart.prevent="onLeftDown"
            @touchend.prevent="onLeftUp"
          >
            ←
          </button>
          <div class="d-center"></div>
          <button 
            class="d-btn right" 
            @mousedown="onRightDown" 
            @mouseup="onRightUp"
            @mouseleave="onRightUp"
            @touchstart.prevent="onRightDown"
            @touchend.prevent="onRightUp"
          >
            →
          </button>
        </div>
        <button 
          class="d-btn down" 
          @mousedown="onDownDown" 
          @mouseup="onDownUp"
          @mouseleave="onDownUp"
          @touchstart.prevent="onDownDown"
          @touchend.prevent="onDownUp"
        >
          ↓
        </button>
      </div>
      
      <div class="action-buttons">
        <button 
          class="action-btn start-btn"
          @click="startGame"
          :disabled="!canStart"
        >
          开始抓取
          <span class="cost">(1金币)</span>
        </button>
        
        <button 
          class="action-btn grab-btn"
          @click="triggerGrab"
          :disabled="!canGrab"
        >
          抓取！
        </button>
        
        <button 
          class="action-btn add-coins-btn"
          @click="addCoins"
        >
          +5金币
        </button>
      </div>
    </div>
    
    <div class="instructions">
      <div class="instruction-item">
        <span class="key">W/↑</span>
        <span class="text">向前</span>
      </div>
      <div class="instruction-item">
        <span class="key">S/↓</span>
        <span class="text">向后</span>
      </div>
      <div class="instruction-item">
        <span class="key">A/←</span>
        <span class="text">向左</span>
      </div>
      <div class="instruction-item">
        <span class="key">D/→</span>
        <span class="text">向右</span>
      </div>
      <div class="instruction-item">
        <span class="key">空格</span>
        <span class="text">抓取</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { GameManager, GameState } from '../game/GameManager'
import { InputHandler } from '../game/InputHandler'

const gameCanvas = ref(null)
let gameManager = null
let inputHandler = null

const score = ref(0)
const coins = ref(10)
const level = ref(1)
const gameState = ref(GameState.READY)

const showMessage = ref(false)
const messageText = ref('')
const messageDetails = ref('')
const messageType = ref('info')

const canStart = computed(() => {
  return coins.value > 0 && 
         (gameState.value === GameState.READY || 
          gameState.value === GameState.WIN || 
          gameState.value === GameState.LOSE)
})

const canGrab = computed(() => {
  return gameState.value === GameState.PLAYING
})

onMounted(() => {
  initGame()
})

onUnmounted(() => {
  if (gameManager) {
    gameManager.dispose()
  }
  if (inputHandler) {
    inputHandler.dispose()
  }
})

function initGame() {
  if (!gameCanvas.value) return
  
  gameManager = new GameManager(gameCanvas.value)
  gameManager.init()
  
  gameManager.onScoreChange = (newScore) => {
    score.value = newScore
  }
  
  gameManager.onCoinsChange = (newCoins) => {
    coins.value = newCoins
  }
  
  gameManager.onLevelChange = (newLevel) => {
    level.value = newLevel
    showMessageWithType('升级！', `进入第${newLevel}关`, 'win')
  }
  
  gameManager.onStateChange = (newState) => {
    gameState.value = newState
    
    if (newState === GameState.WIN) {
      showMessageWithType('恭喜！', '抓到娃娃了！', 'win')
    } else if (newState === GameState.LOSE) {
      showMessageWithType('哎呀', '没抓到，再试一次！', 'lose')
    } else if (newState === GameState.GAME_OVER) {
      showMessageWithType('游戏结束', '金币不足，点击+5金币继续', 'lose')
    }
  }
  
  gameManager.onWin = (doll) => {
    console.log('抓到娃娃:', doll.type, '价值:', doll.value)
  }
  
  inputHandler = new InputHandler()
  
  inputHandler.onMove = (dx, dz) => {
    if (gameManager) {
      gameManager.moveClaw(dx, dz)
    }
  }
  
  inputHandler.onGrab = () => {
    if (gameManager) {
      gameManager.triggerGrab()
    }
  }
  
  inputHandler.onStart = () => {
    if (gameManager) {
      gameManager.startGame()
    }
  }
}

function showMessageWithType(text, details, type) {
  messageText.value = text
  messageDetails.value = details
  messageType.value = type
  showMessage.value = true
  
  setTimeout(() => {
    showMessage.value = false
  }, 2000)
}

function startGame() {
  if (gameManager) {
    gameManager.startGame()
  }
}

function triggerGrab() {
  if (gameManager) {
    gameManager.triggerGrab()
  }
}

function addCoins() {
  if (gameManager) {
    gameManager.addCoins(5)
  }
}

function onLeftDown() {
  if (inputHandler) {
    inputHandler.touchControls.left = true
    inputHandler.updateTouchMove()
  }
}

function onLeftUp() {
  if (inputHandler) {
    inputHandler.touchControls.left = false
    inputHandler.updateTouchMove()
  }
}

function onRightDown() {
  if (inputHandler) {
    inputHandler.touchControls.right = true
    inputHandler.updateTouchMove()
  }
}

function onRightUp() {
  if (inputHandler) {
    inputHandler.touchControls.right = false
    inputHandler.updateTouchMove()
  }
}

function onUpDown() {
  if (inputHandler) {
    inputHandler.touchControls.up = true
    inputHandler.updateTouchMove()
  }
}

function onUpUp() {
  if (inputHandler) {
    inputHandler.touchControls.up = false
    inputHandler.updateTouchMove()
  }
}

function onDownDown() {
  if (inputHandler) {
    inputHandler.touchControls.down = true
    inputHandler.updateTouchMove()
  }
}

function onDownUp() {
  if (inputHandler) {
    inputHandler.touchControls.down = false
    inputHandler.updateTouchMove()
  }
}
</script>

<style scoped>
.game-container {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  position: relative;
  overflow: hidden;
}

.game-ui {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10;
  pointer-events: none;
}

.top-bar {
  display: flex;
  justify-content: center;
  gap: 30px;
  padding: 15px 20px;
  background: linear-gradient(180deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0) 100%);
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 20px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.stat-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 4px;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #fff;
}

.stat-value.coins {
  color: #ffd700;
}

.stat-value.level {
  color: #00ff88;
}

.message-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 20;
  pointer-events: auto;
}

.message-box {
  padding: 30px 50px;
  background: rgba(0, 0, 0, 0.9);
  border-radius: 20px;
  text-align: center;
  border: 3px solid rgba(255, 255, 255, 0.3);
  animation: popIn 0.3s ease-out;
}

.message-box.win {
  border-color: #00ff88;
  box-shadow: 0 0 30px rgba(0, 255, 136, 0.5);
}

.message-box.lose {
  border-color: #ff4444;
  box-shadow: 0 0 30px rgba(255, 68, 68, 0.5);
}

@keyframes popIn {
  0% { transform: scale(0.5); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

.message-box h2 {
  font-size: 32px;
  margin: 0 0 10px 0;
  color: #fff;
}

.message-box.win h2 {
  color: #00ff88;
}

.message-box.lose h2 {
  color: #ff6666;
}

.message-box p {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.8);
  margin: 0;
}

.game-canvas {
  flex: 1;
  width: 100%;
  position: relative;
}

.controls {
  position: absolute;
  bottom: 20px;
  left: 0;
  right: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 30px;
  z-index: 10;
}

.d-pad {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
}

.d-pad-row {
  display: flex;
  gap: 5px;
}

.d-btn {
  width: 60px;
  height: 60px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(145deg, #3a3a5c, #2a2a4c);
  color: #fff;
  font-size: 24px;
  font-weight: bold;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.1s;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1);
  user-select: none;
  -webkit-user-select: none;
  touch-action: none;
}

.d-btn:active {
  transform: translateY(2px);
  background: linear-gradient(145deg, #2a2a4c, #3a3a5c);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.d-center {
  width: 60px;
  height: 60px;
}

.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.action-btn {
  padding: 15px 30px;
  border: none;
  border-radius: 15px;
  font-size: 18px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
  position: relative;
  overflow: hidden;
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none !important;
}

.action-btn:not(:disabled):active {
  transform: translateY(2px);
}

.start-btn {
  background: linear-gradient(145deg, #00cc66, #00aa55);
  color: white;
}

.start-btn:hover:not(:disabled) {
  background: linear-gradient(145deg, #00dd77, #00bb66);
}

.grab-btn {
  background: linear-gradient(145deg, #ff6b35, #e65c2b);
  color: white;
  font-size: 24px;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% { box-shadow: 0 4px 8px rgba(255, 107, 53, 0.4); }
  50% { box-shadow: 0 4px 20px rgba(255, 107, 53, 0.8); }
}

.add-coins-btn {
  background: linear-gradient(145deg, #ffd700, #ffaa00);
  color: #333;
}

.cost {
  font-size: 12px;
  opacity: 0.8;
  margin-left: 5px;
}

.instructions {
  position: absolute;
  bottom: 120px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 20px;
  padding: 10px 20px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 10px;
  pointer-events: none;
}

.instruction-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.key {
  padding: 4px 8px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 4px;
  font-size: 12px;
  color: #fff;
  font-family: monospace;
}

.text {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

@media (max-width: 768px) {
  .controls {
    flex-direction: column;
    gap: 20px;
    padding: 0 15px;
  }
  
  .action-buttons {
    flex-direction: row;
    gap: 10px;
  }
  
  .action-btn {
    padding: 12px 20px;
    font-size: 16px;
  }
  
  .grab-btn {
    font-size: 20px;
  }
  
  .instructions {
    display: none;
  }
  
  .top-bar {
    gap: 15px;
    padding: 10px;
  }
  
  .stat-item {
    padding: 8px 15px;
  }
  
  .stat-value {
    font-size: 20px;
  }
}
</style>
