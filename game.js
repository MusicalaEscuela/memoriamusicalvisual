/* =========================================================
   MUSI · MEMORIA MUSICAL
   game.js
   Lógica principal del minijuego
========================================================= */

/* =========================================================
   1. CONFIGURACIÓN GENERAL
========================================================= */

const GAME_META = {
  title: "Memoria Musical",
  objectiveLevelsToWin: 3,
  finalKeyword: "ARMONÍA"
};

const LEVELS = [
  {
    id: 1,
    name: "Primer eco",
    pairs: 4,
    lives: 8,
    previewMs: 1800,
    description: "Encuentra todas las parejas del nivel 1."
  },
  {
    id: 2,
    name: "Ritmo en marcha",
    pairs: 5,
    lives: 7,
    previewMs: 1400,
    description: "Ahora hay más cartas. Memoriza mejor y falla menos."
  },
  {
    id: 3,
    name: "Clave secreta",
    pairs: 6,
    lives: 7,
    previewMs: 1100,
    description: "Completa este nivel para desbloquear la palabra clave."
  },
  {
    id: 4,
    name: "Gran ensayo",
    pairs: 8,
    lives: 6,
    previewMs: 900,
    description: "Nivel extra. Más cartas, más presión, más drama musical."
  }
];

const CARD_LIBRARY = [
  { id: "tambor", symbol: "🥁", label: "Tambor", tone: "DO" },
  { id: "guitarra", symbol: "🎸", label: "Guitarra", tone: "RE" },
  { id: "piano", symbol: "🎹", label: "Piano", tone: "MI" },
  { id: "flauta", symbol: "🪈", label: "Flauta", tone: "FA" },
  { id: "maraca", symbol: "🪇", label: "Maraca", tone: "SOL" },
  { id: "microfono", symbol: "🎤", label: "Voz", tone: "LA" },
  { id: "violin", symbol: "🎻", label: "Violín", tone: "SI" },
  { id: "nota", symbol: "🎵", label: "Nota", tone: "DO" },
  { id: "corchea", symbol: "♫", label: "Corchea", tone: "RE" },
  { id: "estrella", symbol: "⭐", label: "Brillo", tone: "MI" },
  { id: "onda", symbol: "〰️", label: "Onda", tone: "FA" },
  { id: "campana", symbol: "🔔", label: "Campana", tone: "SOL" }
];

/* =========================================================
   2. ESTADO
========================================================= */

const state = {
  screen: "start",
  currentLevelIndex: 0,
  unlockedKeyword: false,
  gameCompleted: false,

  board: [],
  flippedCards: [],
  lockBoard: false,

  pairsFound: 0,
  moves: 0,
  lives: 0,

  elapsedSeconds: 0,
  timerIntervalId: null,

  awaitingNextLevel: false
};

/* =========================================================
   3. REFERENCIAS DOM
========================================================= */

const dom = {
  startScreen: document.getElementById("startScreen"),
  gameScreen: document.getElementById("gameScreen"),

  startModeLabel: document.getElementById("startModeLabel"),
  startGoalLabel: document.getElementById("startGoalLabel"),

  btnStartGame: document.getElementById("btnStartGame"),
  btnOpenLevels: document.getElementById("btnOpenLevels"),
  btnHowToPlay: document.getElementById("btnHowToPlay"),

  levelValue: document.getElementById("levelValue"),
  pairsFoundValue: document.getElementById("pairsFoundValue"),
  pairsTotalValue: document.getElementById("pairsTotalValue"),
  movesValue: document.getElementById("movesValue"),
  timeValue: document.getElementById("timeValue"),
  livesValue: document.getElementById("livesValue"),

  objectiveTitle: document.getElementById("objectiveTitle"),
  objectiveDescription: document.getElementById("objectiveDescription"),

  btnRestartLevel: document.getElementById("btnRestartLevel"),
  btnBackToMenu: document.getElementById("btnBackToMenu"),

  boardStatus: document.getElementById("boardStatus"),
  memoryBoard: document.getElementById("memoryBoard"),
  levelTrack: document.getElementById("levelTrack"),

  howToPlayModal: document.getElementById("howToPlayModal"),
  levelWinModal: document.getElementById("levelWinModal"),
  keywordModal: document.getElementById("keywordModal"),
  gameOverModal: document.getElementById("gameOverModal"),

  levelWinText: document.getElementById("levelWinText"),
  levelWinMoves: document.getElementById("levelWinMoves"),
  levelWinTime: document.getElementById("levelWinTime"),
  btnNextLevel: document.getElementById("btnNextLevel"),

  keywordValue: document.getElementById("keywordValue"),
  keywordDescription: document.getElementById("keywordDescription"),
  btnKeywordContinue: document.getElementById("btnKeywordContinue"),

  btnRetryLevel: document.getElementById("btnRetryLevel"),
  btnReturnMenuFromGameOver: document.getElementById("btnReturnMenuFromGameOver")
};

/* =========================================================
   4. UTILIDADES
========================================================= */

function getCurrentLevel() {
  return LEVELS[state.currentLevelIndex];
}

function shuffleArray(items) {
  const array = [...items];
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clearTimer() {
  if (state.timerIntervalId) {
    clearInterval(state.timerIntervalId);
    state.timerIntervalId = null;
  }
}

function startTimer() {
  clearTimer();
  state.timerIntervalId = setInterval(() => {
    state.elapsedSeconds += 1;
    updateHUD();
  }, 1000);
}

function openModal(modalElement) {
  if (!modalElement) return;
  modalElement.classList.add("is-open");
  modalElement.setAttribute("aria-hidden", "false");
}

function closeModal(modalElement) {
  if (!modalElement) return;
  modalElement.classList.remove("is-open");
  modalElement.setAttribute("aria-hidden", "true");
}

function closeAllModals() {
  closeModal(dom.howToPlayModal);
  closeModal(dom.levelWinModal);
  closeModal(dom.keywordModal);
  closeModal(dom.gameOverModal);
}

/* =========================================================
   5. DATOS DE TABLERO
========================================================= */

function buildLevelDeck(level) {
  const selectedBaseCards = shuffleArray(CARD_LIBRARY).slice(0, level.pairs);

  const duplicatedCards = selectedBaseCards.flatMap((card, index) => {
    return [
      {
        uid: `${card.id}-${index}-a`,
        pairId: `${card.id}-${index}`,
        symbol: card.symbol,
        label: card.label,
        tone: card.tone,
        isFlipped: false,
        isMatched: false
      },
      {
        uid: `${card.id}-${index}-b`,
        pairId: `${card.id}-${index}`,
        symbol: card.symbol,
        label: card.label,
        tone: card.tone,
        isFlipped: false,
        isMatched: false
      }
    ];
  });

  return shuffleArray(duplicatedCards);
}

/* =========================================================
   6. RENDER PRINCIPAL
========================================================= */

function showScreen(screenName) {
  state.screen = screenName;

  dom.startScreen.classList.toggle("screen--active", screenName === "start");
  dom.gameScreen.classList.toggle("screen--active", screenName === "game");
}

function updateStartScreen() {
  dom.startModeLabel.textContent = "Progresión por niveles";
  dom.startGoalLabel.textContent = `Completar ${GAME_META.objectiveLevelsToWin} niveles`;
}

function updateHUD() {
  const level = getCurrentLevel();

  dom.levelValue.textContent = String(level.id);
  dom.pairsFoundValue.textContent = String(state.pairsFound);
  dom.pairsTotalValue.textContent = String(level.pairs);
  dom.movesValue.textContent = String(state.moves);
  dom.timeValue.textContent = formatTime(state.elapsedSeconds);
  dom.livesValue.textContent = String(state.lives);
}

function updateObjectivePanel() {
  const level = getCurrentLevel();

  dom.objectiveTitle.textContent = `Encuentra todas las parejas del nivel ${level.id}`;
  dom.objectiveDescription.textContent =
    level.description ||
    "Destapa cartas y encuentra todas las parejas musicales.";
}

function updateBoardStatus(message, tone = "") {
  dom.boardStatus.textContent = message;
  dom.boardStatus.classList.remove("text-success", "text-warning", "text-danger");

  if (tone) {
    dom.boardStatus.classList.add(tone);
  }
}

function renderLevelTrack() {
  dom.levelTrack.innerHTML = "";

  LEVELS.forEach((level, index) => {
    const step = document.createElement("article");
    step.className = "level-step";

    if (index < state.currentLevelIndex) {
      step.classList.add("is-complete");
    } else if (index === state.currentLevelIndex) {
      step.classList.add("is-current");
    }

    const status =
      index < state.currentLevelIndex
        ? "Superado"
        : index === state.currentLevelIndex
          ? "Actual"
          : "Pendiente";

    step.innerHTML = `
      <div class="level-step__top">
        <div class="level-step__badge">${level.id}</div>
        <span class="level-step__status">${status}</span>
      </div>
      <h4>${level.name}</h4>
      <p>${level.pairs} parejas · ${level.lives} intentos</p>
    `;

    dom.levelTrack.appendChild(step);
  });
}

function createCardElement(card) {
  const wrapper = document.createElement("article");
  wrapper.className = "memory-card";
  wrapper.dataset.uid = card.uid;

  if (card.isFlipped) wrapper.classList.add("is-flipped");
  if (card.isMatched) wrapper.classList.add("is-matched");
  if (state.lockBoard) wrapper.classList.add("is-disabled");

  wrapper.innerHTML = `
    <button
      class="memory-card__button"
      type="button"
      aria-label="Destapar carta ${card.label}"
      data-card-id="${card.uid}"
    ></button>

    <div class="memory-card__inner">
      <div class="memory-card__face memory-card__front">
        <div class="memory-card__front-icon">🎵</div>
      </div>

      <div class="memory-card__face memory-card__back">
        <span class="memory-card__tone">${card.tone}</span>
        <div class="memory-card__symbol">${card.symbol}</div>
        <div class="memory-card__label">${card.label}</div>
      </div>
    </div>
  `;

  return wrapper;
}

function renderBoard() {
  dom.memoryBoard.innerHTML = "";

  state.board.forEach((card) => {
    const cardElement = createCardElement(card);
    dom.memoryBoard.appendChild(cardElement);
  });
}

function renderAll() {
  updateStartScreen();
  updateHUD();
  updateObjectivePanel();
  renderLevelTrack();
  renderBoard();
}

/* =========================================================
   7. FLUJO DE JUEGO
========================================================= */

function resetRoundStateForLevel(level) {
  state.board = buildLevelDeck(level);
  state.flippedCards = [];
  state.lockBoard = true;
  state.pairsFound = 0;
  state.moves = 0;
  state.lives = level.lives;
  state.elapsedSeconds = 0;
  state.awaitingNextLevel = false;
}

async function previewBoard(level) {
  updateBoardStatus("Observa bien las cartas...", "text-warning");

  state.board.forEach((card) => {
    card.isFlipped = true;
  });
  renderBoard();

  await wait(level.previewMs);

  state.board.forEach((card) => {
    if (!card.isMatched) {
      card.isFlipped = false;
    }
  });

  state.lockBoard = false;
  renderBoard();
  updateBoardStatus("Destapa dos cartas para comenzar.");
  startTimer();
}

async function startLevel(levelIndex = 0) {
  closeAllModals();
  clearTimer();

  state.currentLevelIndex = levelIndex;
  const level = getCurrentLevel();

  resetRoundStateForLevel(level);
  showScreen("game");
  renderAll();

  await previewBoard(level);
}

function startGameFromBeginning() {
  state.unlockedKeyword = false;
  state.gameCompleted = false;
  startLevel(0);
}

function goToMenu() {
  clearTimer();
  closeAllModals();

  state.board = [];
  state.flippedCards = [];
  state.lockBoard = false;
  state.pairsFound = 0;
  state.moves = 0;
  state.lives = 0;
  state.elapsedSeconds = 0;
  state.awaitingNextLevel = false;

  updateStartScreen();
  showScreen("start");
}

function getCardByUid(uid) {
  return state.board.find((card) => card.uid === uid) || null;
}

function canFlipCard(card) {
  if (!card) return false;
  if (state.lockBoard) return false;
  if (card.isMatched) return false;
  if (card.isFlipped) return false;
  if (state.flippedCards.length >= 2) return false;
  return true;
}

async function handleCardFlip(cardUid) {
  const card = getCardByUid(cardUid);
  if (!canFlipCard(card)) return;

  card.isFlipped = true;
  state.flippedCards.push(card);
  renderBoard();

  if (state.flippedCards.length === 1) {
    updateBoardStatus("Ahora encuentra su pareja.");
    return;
  }

  state.moves += 1;
  updateHUD();
  state.lockBoard = true;

  const [firstCard, secondCard] = state.flippedCards;
  const isMatch = firstCard.pairId === secondCard.pairId;

  if (isMatch) {
    await handleMatch(firstCard, secondCard);
  } else {
    await handleMismatch(firstCard, secondCard);
  }
}

async function handleMatch(firstCard, secondCard) {
  firstCard.isMatched = true;
  secondCard.isMatched = true;

  state.flippedCards = [];
  state.pairsFound += 1;

  renderBoard();
  updateHUD();
  updateBoardStatus("¡Pareja encontrada!", "text-success");

  await wait(520);

  state.lockBoard = false;

  if (state.pairsFound === getCurrentLevel().pairs) {
    await handleLevelCompleted();
  } else {
    updateBoardStatus("Muy bien. Sigue buscando.");
  }
}

async function handleMismatch(firstCard, secondCard) {
  state.lives -= 1;
  updateHUD();
  updateBoardStatus("No coinciden. Intenta recordarlas mejor.", "text-danger");

  await wait(850);

  firstCard.isFlipped = false;
  secondCard.isFlipped = false;
  state.flippedCards = [];
  renderBoard();

  if (state.lives <= 0) {
    await handleGameOver();
    return;
  }

  state.lockBoard = false;
  updateBoardStatus("Sigue intentando.");
}

async function handleLevelCompleted() {
  clearTimer();
  state.lockBoard = true;
  state.awaitingNextLevel = true;

  const level = getCurrentLevel();

  dom.levelWinText.textContent = `Encontraste todas las parejas de ${level.name}.`;
  dom.levelWinMoves.textContent = String(state.moves);
  dom.levelWinTime.textContent = formatTime(state.elapsedSeconds);

  renderLevelTrack();
  openModal(dom.levelWinModal);
}

async function handleGameOver() {
  clearTimer();
  state.lockBoard = true;

  openModal(dom.gameOverModal);
}

function shouldUnlockKeywordAfterLevel() {
  return state.currentLevelIndex + 1 >= GAME_META.objectiveLevelsToWin;
}

function openKeywordReward() {
  state.unlockedKeyword = true;
  state.gameCompleted = true;

  dom.keywordValue.textContent = GAME_META.finalKeyword;
  dom.keywordDescription.textContent =
    "Guarda esta palabra para continuar en la aventura de Musi y abrir el siguiente paso.";

  openModal(dom.keywordModal);
}

function handleNextLevelFlow() {
  closeModal(dom.levelWinModal);

  if (shouldUnlockKeywordAfterLevel() && !state.unlockedKeyword) {
    openKeywordReward();
    return;
  }

  const nextLevelIndex = state.currentLevelIndex + 1;

  if (nextLevelIndex < LEVELS.length) {
    startLevel(nextLevelIndex);
  } else {
    openKeywordReward();
  }
}

/* =========================================================
   8. EVENTOS UI
========================================================= */

function handleBoardClick(event) {
  const button = event.target.closest("[data-card-id]");
  if (!button) return;

  const cardUid = button.dataset.cardId;
  handleCardFlip(cardUid);
}

function bindMainEvents() {
  dom.btnStartGame.addEventListener("click", () => {
    startGameFromBeginning();
  });

  dom.btnOpenLevels.addEventListener("click", () => {
    showScreen("game");
    startLevel(0);
  });

  dom.btnHowToPlay.addEventListener("click", () => {
    openModal(dom.howToPlayModal);
  });

  dom.btnRestartLevel.addEventListener("click", () => {
    startLevel(state.currentLevelIndex);
  });

  dom.btnBackToMenu.addEventListener("click", () => {
    goToMenu();
  });

  dom.memoryBoard.addEventListener("click", handleBoardClick);

  dom.btnNextLevel.addEventListener("click", () => {
    handleNextLevelFlow();
  });

  dom.btnKeywordContinue.addEventListener("click", () => {
    closeModal(dom.keywordModal);
    goToMenu();
  });

  dom.btnRetryLevel.addEventListener("click", () => {
    closeModal(dom.gameOverModal);
    startLevel(state.currentLevelIndex);
  });

  dom.btnReturnMenuFromGameOver.addEventListener("click", () => {
    closeModal(dom.gameOverModal);
    goToMenu();
  });

  document.querySelectorAll("[data-close-modal]").forEach((button) => {
    button.addEventListener("click", () => {
      const modalId = button.getAttribute("data-close-modal");
      const modal = document.getElementById(modalId);
      closeModal(modal);
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeAllModals();
    }
  });
}

/* =========================================================
   9. ACCESIBILIDAD Y AJUSTE DINÁMICO
========================================================= */

function updateBoardColumns() {
  const totalCards = state.board.length;

  let columns = 4;
  if (totalCards <= 8) columns = 4;
  else if (totalCards === 10) columns = 5;
  else if (totalCards === 12) columns = 4;
  else if (totalCards >= 16) columns = 4;

  dom.memoryBoard.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 118px))`;

  if (window.innerWidth <= 760) {
    if (totalCards === 10) {
      dom.memoryBoard.style.gridTemplateColumns = `repeat(5, minmax(0, 82px))`;
    } else {
      dom.memoryBoard.style.gridTemplateColumns = `repeat(4, minmax(0, 82px))`;
    }
  }

  if (window.innerWidth <= 560) {
    if (totalCards === 10) {
      dom.memoryBoard.style.gridTemplateColumns = `repeat(5, minmax(0, 1fr))`;
    } else {
      dom.memoryBoard.style.gridTemplateColumns = `repeat(4, minmax(0, 1fr))`;
    }
  }
}

const originalRenderBoard = renderBoard;
renderBoard = function patchedRenderBoard() {
  originalRenderBoard();
  updateBoardColumns();
};

/* =========================================================
   10. INIT
========================================================= */

function init() {
  updateStartScreen();
  showScreen("start");
  bindMainEvents();
}

init();