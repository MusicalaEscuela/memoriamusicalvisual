/* =========================================================
   MUSICALA · MEMORIA MUSICAL
   game.js
   Juego estático: logo.png, sonidos generados, niveles y palabra clave.
========================================================= */

/* =========================================================
   1. CONFIGURACIÓN
========================================================= */

const ASSETS = {
  logo: "./logo.png"
};

const STORAGE_KEYS = {
  muted: "musicalaMemoryMuted",
  bestPrefix: "musicalaMemoryBestLevel"
};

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
    description: "Observa dónde está cada instrumento antes de que se oculten las cartas."
  },
  {
    id: 2,
    name: "Ritmo en marcha",
    pairs: 5,
    lives: 7,
    previewMs: 1450,
    description: "Busca cinco parejas. Cada instrumento tiene un sonido que puedes usar como pista."
  },
  {
    id: 3,
    name: "Clave secreta",
    pairs: 6,
    lives: 7,
    previewMs: 1150,
    description: "Completa este nivel para desbloquear la palabra clave del recorrido musical."
  },
  {
    id: 4,
    name: "Gran ensayo",
    pairs: 8,
    lives: 6,
    previewMs: 950,
    description: "Encuentra ocho parejas en el tablero más grande."
  }
];

const CARD_LIBRARY = [
  { id: "tambor", symbol: "🥁", label: "Tambor", tone: "DO", frequency: 261.63 },
  { id: "guitarra", symbol: "🎸", label: "Guitarra", tone: "RE", frequency: 293.66 },
  { id: "piano", symbol: "🎹", label: "Piano", tone: "MI", frequency: 329.63 },
  { id: "flauta", symbol: "🪈", label: "Flauta", tone: "FA", frequency: 349.23 },
  { id: "maraca", symbol: "🪇", label: "Maraca", tone: "SOL", frequency: 392.0 },
  { id: "microfono", symbol: "🎤", label: "Voz", tone: "LA", frequency: 440.0 },
  { id: "violin", symbol: "🎻", label: "Violín", tone: "SI", frequency: 493.88 },
  { id: "nota", symbol: "🎵", label: "Nota", tone: "DO+", frequency: 523.25 },
  { id: "corchea", symbol: "♫", label: "Corchea", tone: "RE+", frequency: 587.33 },
  { id: "estrella", symbol: "⭐", label: "Brillo", tone: "MI+", frequency: 659.25 },
  { id: "onda", symbol: "〰️", label: "Onda", tone: "FA+", frequency: 698.46 },
  { id: "campana", symbol: "🔔", label: "Campana", tone: "SOL+", frequency: 783.99 }
];

const CONFETTI_COLORS = ["#7b5cff", "#ff76b7", "#47c7f2", "#ffd76a", "#62d6a4", "#ffac68"];

/* =========================================================
   2. ESTADO
========================================================= */

const state = {
  screen: "start",
  currentLevelIndex: 0,
  unlockedKeyword: false,
  practice: false,

  board: [],
  flippedCards: [],
  lockBoard: false,

  pairsFound: 0,
  moves: 0,
  lives: 0,
  combo: 0,
  bestCombo: 0,

  elapsedSeconds: 0,
  timerIntervalId: null,
  roundToken: 0,
  awaitingNextLevel: false,

  muted: readBooleanFromStorage(STORAGE_KEYS.muted, false),
  audioContext: null,
  toastTimeout: null
};

/* =========================================================
   3. REFERENCIAS DOM
========================================================= */

const dom = {
  logoImages: document.querySelectorAll("[data-logo]"),
  brandLogo: document.getElementById("brandLogo"),
  heroLogo: document.getElementById("heroLogo"),

  startScreen: document.getElementById("startScreen"),
  gameScreen: document.getElementById("gameScreen"),

  btnStartGame: document.getElementById("btnStartGame"),
  btnPractice: document.getElementById("btnPractice"),
  btnBonusLevel: document.getElementById("btnBonusLevel"),
  levelsModal: document.getElementById("levelsModal"),
  menuLevelTrack: document.getElementById("menuLevelTrack"),
  routeDescription: document.getElementById("routeDescription"),
  pairProgress: document.getElementById("pairProgress"),
  btnOpenLevels: document.getElementById("btnOpenLevels"),
  btnHowToPlay: document.getElementById("btnHowToPlay"),
  btnMute: document.getElementById("btnMute"),

  levelValue: document.getElementById("levelValue"),
  pairsFoundValue: document.getElementById("pairsFoundValue"),
  pairsTotalValue: document.getElementById("pairsTotalValue"),
  movesValue: document.getElementById("movesValue"),
  comboValue: document.getElementById("comboValue"),
  timeValue: document.getElementById("timeValue"),
  livesValue: document.getElementById("livesValue"),
  bestValue: document.getElementById("bestValue"),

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
  btnReturnMenuFromGameOver: document.getElementById("btnReturnMenuFromGameOver"),

  toast: document.getElementById("toast")
};

/* =========================================================
   4. UTILIDADES
========================================================= */

function readBooleanFromStorage(key, fallbackValue) {
  try {
    const value = localStorage.getItem(key);
    if (value === null) return fallbackValue;
    return value === "true";
  } catch (error) {
    return fallbackValue;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch (error) {
    // Si el navegador bloquea localStorage, el juego sigue funcionando. Qué detalle tan raro, internet.
  }
}

function getBestScoreForLevel(levelId) {
  try {
    const rawValue = localStorage.getItem(`${STORAGE_KEYS.bestPrefix}:${levelId}`);
    const parsedValue = Number(rawValue);
    return Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : null;
  } catch (error) {
    return null;
  }
}

function saveBestScoreForLevel(levelId, moves) {
  const currentBest = getBestScoreForLevel(levelId);

  if (currentBest === null || moves < currentBest) {
    writeStorage(`${STORAGE_KEYS.bestPrefix}:${levelId}`, moves);
    return true;
  }

  return false;
}

function getCurrentLevel() {
  return LEVELS[state.currentLevelIndex] || LEVELS[0];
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
  const safeSeconds = Math.max(0, Number(totalSeconds) || 0);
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

function showToast(message) {
  if (!dom.toast) return;

  window.clearTimeout(state.toastTimeout);
  dom.toast.textContent = message;
  dom.toast.classList.add("is-visible");

  state.toastTimeout = window.setTimeout(() => {
    dom.toast.classList.remove("is-visible");
  }, 2200);
}

function openModal(modalElement) {
  if (!modalElement) return;
  if (modalElement.classList.contains("is-open")) return;
  modalElement.returnFocus = document.activeElement;
  modalElement.classList.add("is-open");
  modalElement.setAttribute("aria-hidden", "false");
  document.querySelector(".app-shell").inert = true;
  modalElement.querySelector("button")?.focus();
}

function closeModal(modalElement) {
  if (!modalElement?.classList.contains("is-open")) return;
  modalElement.classList.remove("is-open");
  document.querySelector(".app-shell").inert = false;
  modalElement.returnFocus?.focus({ preventScroll: true });
  modalElement.setAttribute("aria-hidden", "true");
}

function closeAllModals() {
  closeModal(dom.levelsModal);
  closeModal(dom.howToPlayModal);
  closeModal(dom.levelWinModal);
  closeModal(dom.keywordModal);
  closeModal(dom.gameOverModal);
}

function safeSetText(element, value) {
  if (element) element.textContent = value;
}

/* =========================================================
   5. LOGO Y AUDIO
========================================================= */

function loadLogo() {
  if (!dom.logoImages.length) {
    document.body.classList.add("logo-missing");
    return;
  }

  let loadedCount = 0;
  let failedCount = 0;

  dom.logoImages.forEach((image) => {
    image.src = ASSETS.logo;

    if (image.complete && image.naturalWidth > 0) {
      loadedCount += 1;
      document.body.classList.add("logo-loaded");
      return;
    }

    image.addEventListener(
      "load",
      () => {
        loadedCount += 1;
        if (loadedCount > 0) {
          document.body.classList.add("logo-loaded");
          document.body.classList.remove("logo-missing");
        }
      },
      { once: true }
    );

    image.addEventListener(
      "error",
      () => {
        failedCount += 1;
        if (failedCount === dom.logoImages.length && loadedCount === 0) {
          document.body.classList.add("logo-missing");
        }
      },
      { once: true }
    );
  });
}

function updateMuteButton() {
  if (!dom.btnMute) return;

  dom.btnMute.textContent = state.muted ? "🔇" : "🔊";
  dom.btnMute.setAttribute("aria-pressed", String(!state.muted));
  dom.btnMute.setAttribute(
    "aria-label",
    state.muted ? "Activar sonido" : "Desactivar sonido"
  );
}

function getAudioContext() {
  if (state.muted) return null;

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;

  if (!state.audioContext) {
    state.audioContext = new AudioContextClass();
  }

  if (state.audioContext.state === "suspended") {
    state.audioContext.resume().catch(() => {});
  }

  return state.audioContext;
}

function playTone(frequency, options = {}) {
  if (state.muted) return;

  const audioContext = getAudioContext();
  if (!audioContext) return;

  const now = audioContext.currentTime;
  const duration = options.duration ?? 0.22;
  const type = options.type ?? "sine";
  const volume = options.volume ?? 0.05;
  const detune = options.detune ?? 0;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  oscillator.detune.setValueAtTime(detune, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  oscillator.connect(gain);
  gain.connect(audioContext.destination);

  oscillator.start(now);
  oscillator.stop(now + duration + 0.03);
}

function playCardSound(card) {
  playTone(card.frequency, {
    duration: 0.24,
    type: "triangle",
    volume: 0.052
  });
}

function playMatchSound() {
  const notes = [523.25, 659.25, 783.99];
  notes.forEach((frequency, index) => {
    window.setTimeout(() => {
      playTone(frequency, {
        duration: 0.18,
        type: "sine",
        volume: 0.052
      });
    }, index * 92);
  });
}

function playMismatchSound() {
  playTone(196, { duration: 0.18, type: "sawtooth", volume: 0.032 });
  window.setTimeout(() => {
    playTone(164.81, { duration: 0.22, type: "triangle", volume: 0.034 });
  }, 110);
}

function playLevelWinSound() {
  [392, 493.88, 587.33, 783.99].forEach((frequency, index) => {
    window.setTimeout(() => {
      playTone(frequency, {
        duration: 0.2,
        type: "sine",
        volume: 0.055
      });
    }, index * 94);
  });
}

function playStartSound() {
  [261.63, 329.63, 392].forEach((frequency, index) => {
    window.setTimeout(() => {
      playTone(frequency, {
        duration: 0.16,
        type: "triangle",
        volume: 0.04
      });
    }, index * 70);
  });
}

/* =========================================================
   6. DATOS DE TABLERO
========================================================= */

function buildLevelDeck(level) {
  const selectedBaseCards = shuffleArray(CARD_LIBRARY).slice(0, level.pairs);

  const duplicatedCards = selectedBaseCards.flatMap((card, index) => {
    const pairId = `${card.id}-${index}`;

    return [
      {
        uid: `${pairId}-a`,
        pairId,
        symbol: card.symbol,
        label: card.label,
        tone: card.tone,
        frequency: card.frequency,
        isFlipped: false,
        isMatched: false
      },
      {
        uid: `${pairId}-b`,
        pairId,
        symbol: card.symbol,
        label: card.label,
        tone: card.tone,
        frequency: card.frequency,
        isFlipped: false,
        isMatched: false
      }
    ];
  });

  return shuffleArray(duplicatedCards);
}

/* =========================================================
   7. RENDER
========================================================= */

function showScreen(screenName) {
  state.screen = screenName;

  dom.startScreen?.classList.toggle("screen--active", screenName === "start");
  dom.gameScreen?.classList.toggle("screen--active", screenName === "game");
}

function updateHUD() {
  const level = getCurrentLevel();
  const bestMoves = getBestScoreForLevel(level.id);

  safeSetText(dom.levelValue, String(level.id));
  safeSetText(dom.pairsFoundValue, String(state.pairsFound));
  safeSetText(dom.pairsTotalValue, String(level.pairs));
  safeSetText(dom.movesValue, String(state.moves));
  safeSetText(dom.comboValue, `x${state.combo}`);
  safeSetText(dom.timeValue, formatTime(state.elapsedSeconds));
  safeSetText(dom.livesValue, state.practice ? "∞" : String(state.lives));
  dom.livesValue.setAttribute("aria-label", state.practice ? "Intentos ilimitados" : String(state.lives));
  dom.pairProgress.max = level.pairs;
  dom.pairProgress.value = state.pairsFound;
  safeSetText(dom.routeDescription, state.practice
    ? "Practica en los cuatro tableros a tu ritmo."
    : "Completa 3 niveles para revelar la palabra clave.");
  safeSetText(dom.bestValue, bestMoves && !state.practice ? `${bestMoves} mov.` : "—");
}

function updateObjectivePanel() {
  const level = getCurrentLevel();

  safeSetText(dom.objectiveTitle, `${state.practice ? "Práctica" : "Nivel"} ${level.id} · ${level.name}`);
  safeSetText(dom.objectiveDescription, level.description);
}

function updateBoardStatus(message, tone = "") {
  if (!dom.boardStatus) return;

  dom.boardStatus.textContent = message;
  dom.boardStatus.classList.remove("text-success", "text-warning", "text-danger");

  if (tone) {
    dom.boardStatus.classList.add(tone);
  }
}

function renderLevelTrack(track = dom.levelTrack) {
  const inGame = track === dom.levelTrack;
  track.innerHTML = "";

  LEVELS.forEach((level, index) => {
    const step = document.createElement("article");
    step.className = "level-step";

    const isComplete = inGame && (index < state.currentLevelIndex || (index === state.currentLevelIndex && state.awaitingNextLevel));
    const isCurrent = inGame && index === state.currentLevelIndex && !isComplete;
    if (isComplete) {
      step.classList.add("is-complete");
    } else if (isCurrent) {
      step.classList.add("is-current");
    }

    const status = isComplete ? "Superado" : isCurrent ? "Actual" : level.id === 4 ? "Extra" : "";

    const bestMoves = getBestScoreForLevel(level.id);
    const bestText = bestMoves ? ` · Mejor ${bestMoves} mov.` : "";

    step.innerHTML = `
      <div class="level-step__top">
        <div class="level-step__badge">${level.id}</div>
        <span class="level-step__status">${status}</span>
      </div>
      <h4>${level.name}</h4>
      <p>${level.pairs} parejas · ${inGame && state.practice ? "Sin límite" : `${level.lives} intentos`}${bestText}</p>
    `;

    track.appendChild(step);
  });
}

function createCardElement(card) {
  const wrapper = document.createElement("article");
  wrapper.className = "memory-card";
  wrapper.dataset.uid = card.uid;


  wrapper.innerHTML = `
    <button
      class="memory-card__button"
      type="button"
      data-card-id="${card.uid}"
    ></button>

    <div class="memory-card__inner" aria-hidden="true">
      <div class="memory-card__face memory-card__front">
        <div class="memory-card__front-icon">♪</div>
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
  const board = dom.memoryBoard;
  if (!board.firstElementChild) {
    board.replaceChildren(...state.board.map(createCardElement));
    board.style.setProperty("--board-columns", state.board.length === 10 ? "5" : "4");
  }

  state.board.forEach((card, index) => {
    const wrapper = board.children[index];
    const button = wrapper.firstElementChild;
    wrapper.classList.toggle("is-flipped", card.isFlipped);
    wrapper.classList.toggle("is-matched", card.isMatched);
    wrapper.classList.toggle("is-disabled", state.lockBoard);
    const label = card.isMatched
      ? `${card.label}, pareja encontrada`
      : card.isFlipped ? `${card.label}, destapada` : "Destapar carta";
    button.setAttribute("aria-label", `Carta ${index + 1}. ${label}`);
    button.setAttribute("aria-disabled", String(!canFlipCard(card)));
  });
}

function renderAll() {
  updateHUD();
  updateObjectivePanel();
  renderLevelTrack();
  renderBoard();
  updateMuteButton();
}

/* =========================================================
   8. FLUJO DE JUEGO
========================================================= */

function resetRoundStateForLevel(level) {
  state.roundToken += 1;
  state.board = buildLevelDeck(level);
  dom.memoryBoard.replaceChildren();
  state.flippedCards = [];
  state.lockBoard = true;
  state.pairsFound = 0;
  state.moves = 0;
  state.lives = level.lives;
  state.combo = 0;
  state.bestCombo = 0;
  state.elapsedSeconds = 0;
  state.awaitingNextLevel = false;
}

async function previewBoard(level, token) {
  updateBoardStatus("Observa las cartas antes de que se oculten.", "text-warning");

  state.board.forEach((card) => {
    card.isFlipped = true;
  });
  renderBoard();

  await wait(level.previewMs);
  if (token !== state.roundToken) return;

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

  const safeLevelIndex = Math.max(0, Math.min(levelIndex, LEVELS.length - 1));
  state.currentLevelIndex = safeLevelIndex;
  const level = getCurrentLevel();

  resetRoundStateForLevel(level);
  showScreen("game");
  window.scrollTo({ top: 0, behavior: "instant" });
  renderAll();
  dom.memoryBoard.querySelector("button")?.focus({ preventScroll: true });
  playStartSound();

  const token = state.roundToken;
  await previewBoard(level, token);
}

function startGameFromBeginning(practice = false) {
  state.practice = practice;
  state.unlockedKeyword = false;
  startLevel(0);
}

function goToMenu() {
  clearTimer();
  closeAllModals();

  state.roundToken += 1;
  state.board = [];
  state.flippedCards = [];
  state.lockBoard = false;
  state.pairsFound = 0;
  state.moves = 0;
  state.lives = 0;
  state.combo = 0;
  state.bestCombo = 0;
  state.elapsedSeconds = 0;
  state.awaitingNextLevel = false;

  showScreen("start");
  dom.btnStartGame.focus();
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
  playCardSound(card);
  renderBoard();

  if (state.flippedCards.length === 1) {
    updateBoardStatus("Ahora encuentra su pareja.");
    return;
  }

  state.moves += 1;
  updateHUD();
  state.lockBoard = true;
  renderBoard();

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
  state.combo += 1;
  state.bestCombo = Math.max(state.bestCombo, state.combo);

  renderBoard();
  updateHUD();
  playMatchSound();

  const comboText = state.combo >= 2 ? ` Combo x${state.combo}.` : "";
  updateBoardStatus(`¡Pareja encontrada!${comboText}`, "text-success");

  const token = state.roundToken;
  await wait(360);
  if (token !== state.roundToken) return;

  state.lockBoard = false;
  renderBoard();

  if (state.pairsFound === getCurrentLevel().pairs) {
    await handleLevelCompleted();
  }
}

async function handleMismatch(firstCard, secondCard) {
  if (!state.practice) state.lives -= 1;
  state.combo = 0;
  updateHUD();
  playMismatchSound();
  updateBoardStatus("Estas cartas son distintas.", "text-danger");

  const token = state.roundToken;
  await wait(1050);
  if (token !== state.roundToken) return;

  firstCard.isFlipped = false;
  secondCard.isFlipped = false;
  state.flippedCards = [];
  renderBoard();

  if (state.lives <= 0) {
    await handleGameOver();
    return;
  }

  state.lockBoard = false;
  renderBoard();
  updateBoardStatus("Elige otra carta para seguir.");
}

async function handleLevelCompleted() {
  clearTimer();
  state.lockBoard = true;
  state.awaitingNextLevel = true;

  const level = getCurrentLevel();
  const isNewBest = !state.practice && saveBestScoreForLevel(level.id, state.moves);
  const nextLabel = !state.practice && shouldUnlockKeywordAfterLevel() && !state.unlockedKeyword
    ? "Ver palabra clave"
    : level.id === LEVELS.length ? "Volver al inicio" : "Siguiente nivel";
  safeSetText(dom.btnNextLevel, nextLabel);

  safeSetText(dom.levelWinText, `Encontraste todas las parejas de ${level.name}.${isNewBest ? " ¡Nuevo récord!" : ""}`);
  safeSetText(dom.levelWinMoves, String(state.moves));
  safeSetText(dom.levelWinTime, formatTime(state.elapsedSeconds));

  renderBoard();
  renderLevelTrack();
  updateHUD();
  playLevelWinSound();
  launchConfetti(isNewBest ? 44 : 30);
  openModal(dom.levelWinModal);
}

async function handleGameOver() {
  clearTimer();
  state.lockBoard = true;
  state.combo = 0;

  renderBoard();
  updateHUD();
  openModal(dom.gameOverModal);
}

function shouldUnlockKeywordAfterLevel() {
  return state.currentLevelIndex + 1 >= GAME_META.objectiveLevelsToWin;
}

function openKeywordReward() {
  state.unlockedKeyword = true;

  safeSetText(dom.keywordValue, GAME_META.finalKeyword);
  safeSetText(
    dom.keywordDescription,
    "Guarda esta palabra para continuar en la aventura de Musi."
  );

  playLevelWinSound();
  launchConfetti(60);
  openModal(dom.keywordModal);
}

function handleNextLevelFlow() {
  closeModal(dom.levelWinModal);

  if (!state.practice && shouldUnlockKeywordAfterLevel() && !state.unlockedKeyword) {
    openKeywordReward();
    return;
  }

  const nextLevelIndex = state.currentLevelIndex + 1;

  if (nextLevelIndex < LEVELS.length) {
    startLevel(nextLevelIndex);
  } else {
    goToMenu();
  }
}

/* =========================================================
   9. EFECTOS VISUALES
========================================================= */

function launchConfetti(amount = 34) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  for (let index = 0; index < amount; index += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = CONFETTI_COLORS[index % CONFETTI_COLORS.length];
    piece.style.setProperty("--x", `${Math.random() * 180 - 90}px`);
    piece.style.animationDelay = `${Math.random() * 180}ms`;
    piece.style.animationDuration = `${850 + Math.random() * 540}ms`;

    document.body.appendChild(piece);
    window.setTimeout(() => piece.remove(), 1600);
  }
}

/* =========================================================
   10. EVENTOS UI
========================================================= */

function handleBoardClick(event) {
  const button = event.target.closest("[data-card-id]");
  if (!button) return;

  const cardUid = button.dataset.cardId;
  handleCardFlip(cardUid);
}

function bindMainEvents() {
  dom.btnStartGame?.addEventListener("click", () => {
    startGameFromBeginning();
  });

  dom.btnOpenLevels?.addEventListener("click", () => {
    renderLevelTrack(dom.menuLevelTrack);
    openModal(dom.levelsModal);
  });

  dom.btnPractice.addEventListener("click", () => startGameFromBeginning(true));
  dom.btnBonusLevel.addEventListener("click", () => startLevel(LEVELS.length - 1));

  dom.btnHowToPlay?.addEventListener("click", () => {
    openModal(dom.howToPlayModal);
  });

  dom.btnMute?.addEventListener("click", () => {
    state.muted = !state.muted;
    writeStorage(STORAGE_KEYS.muted, state.muted);
    updateMuteButton();
    showToast(state.muted ? "Sonido desactivado." : "Sonido activado.");

    if (!state.muted) {
      playStartSound();
    }
  });

  dom.btnRestartLevel?.addEventListener("click", () => {
    startLevel(state.currentLevelIndex);
  });

  dom.btnBackToMenu?.addEventListener("click", () => {
    goToMenu();
  });

  dom.memoryBoard?.addEventListener("click", handleBoardClick);

  dom.btnNextLevel?.addEventListener("click", () => {
    handleNextLevelFlow();
  });

  dom.btnKeywordContinue?.addEventListener("click", () => {
    closeModal(dom.keywordModal);
    goToMenu();
  });

  dom.btnRetryLevel?.addEventListener("click", () => {
    closeModal(dom.gameOverModal);
    startLevel(state.currentLevelIndex);
  });

  dom.btnReturnMenuFromGameOver?.addEventListener("click", () => {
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
      closeModal(dom.howToPlayModal);
      closeModal(dom.levelsModal);
    }
  });

}

/* =========================================================
   11. INIT
========================================================= */

function init() {
  loadLogo();
  updateMuteButton();
  showScreen("start");
  bindMainEvents();
}

init();
