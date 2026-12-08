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
    previewMs: 3000,
    description: "Observa dónde está cada instrumento antes de que se oculten las cartas."
  },
  {
    id: 2,
    name: "Ritmo en marcha",
    pairs: 5,
    lives: 7,
    previewMs: 2500,
    description: "Busca cinco parejas. Cada instrumento tiene un sonido que puedes usar como pista."
  },
  {
    id: 3,
    name: "Clave secreta",
    pairs: 6,
    lives: 7,
    previewMs: 2200,
    description: "Completa este nivel para desbloquear la palabra clave del recorrido musical."
  },
  {
    id: 4,
    name: "Gran ensayo",
    pairs: 8,
    lives: 6,
    previewMs: 2000,
    description: "Encuentra ocho parejas en el tablero más grande."
  }
];

const SPECIAL_LEVELS = {
  daily: { id: 1, name: "Reto diario", pairs: 6, previewMs: 2800 },
  ear: { id: 1, name: "Parejas de oído", pairs: 4 },
  duel: { id: 1, name: "Duelo local", pairs: 7, previewMs: 3000 }
};

const MEDALS = [
  { id: "precision", name: "Puntería", hint: "Completa un tablero individual sin errores." },
  { id: "streak", name: "En racha", hint: "Encuentra cuatro parejas seguidas." },
  { id: "daily", name: "Al día", hint: "Completa un reto diario." },
  { id: "ear", name: "Buen oído", hint: "Completa un tablero de oído." },
  { id: "duel", name: "A dúo", hint: "Termina un duelo en el mismo dispositivo." }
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
  mode: "classic",
  dailyDate: "",
  turn: 0,
  duelPoints: [0, 0],
  lastHeard: null,
  medals: new Set(readGameData("musicalaMemoryMedals", [])),
  dailyRecords: readGameData("musicalaMemoryDaily", {}),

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
  timerStartedAt: null,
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

  roundFeedback: document.getElementById("roundFeedback"),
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

function readGameData(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(fallback)) return Array.isArray(value) ? value : fallback;
    return value && typeof value === "object" && !Array.isArray(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function currentDailyDate() {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts();
  return ["year", "month", "day"].map(type => parts.find(part => part.type === type).value).join("-");
}

function dailyRandom(date) {
  let seed = Number(date.replaceAll("-", ""));
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function startSpecialMode(mode) {
  state.mode = mode;
  state.practice = true;
  if (mode === "daily") state.dailyDate = currentDailyDate();
  if (mode === "ear" && !getAudioContext()) {
    showToast("Tu dispositivo no pudo iniciar el audio.");
    return;
  }
  startLevel(0);
}

function saveDailyRecord() {
  const best = state.dailyRecords[state.dailyDate];
  const moves = state.moves;
  const seconds = state.elapsedSeconds;
  if (best && (best.moves < moves || (best.moves === moves && best.seconds <= seconds))) {
    return false;
  }
  state.dailyRecords[state.dailyDate] = { moves, seconds };
  const recent = Object.entries(state.dailyRecords).sort(([a], [b]) => b.localeCompare(a)).slice(0, 90);
  state.dailyRecords = Object.fromEntries(recent);
  writeStorage("musicalaMemoryDaily", JSON.stringify(state.dailyRecords));
  return true;
}

function updateModeCards() {
  const today = currentDailyDate();
  const best = state.dailyRecords[today];
  safeSetText(document.getElementById("dailySummary"), best
    ? `Tu marca de hoy · ${best.moves} mov. · ${formatTime(best.seconds)}`
    : "Un tablero para todos cada día");
  const count = MEDALS.filter(medal => state.medals.has(medal.id)).length;
  safeSetText(document.getElementById("medalSummary"), `${count} de ${MEDALS.length} desbloqueadas`);
}

function awardMedals() {
  const achieved = {
    precision: state.mode !== "duel" && state.moves === state.pairsFound,
    streak: state.mode !== "duel" && state.bestCombo >= 4,
    daily: state.mode === "daily",
    ear: state.mode === "ear",
    duel: state.mode === "duel"
  };
  const earned = MEDALS.filter(medal => achieved[medal.id] && !state.medals.has(medal.id));
  if (earned.length) {
    earned.forEach(medal => state.medals.add(medal.id));
    writeStorage("musicalaMemoryMedals", JSON.stringify([...state.medals]));
  }
  return earned.map(medal => medal.name);
}

function showMedals() {
  const list = document.getElementById("medalList");
  list.replaceChildren(...MEDALS.map(medal => {
    const item = document.createElement("li");
    const unlocked = state.medals.has(medal.id);
    item.classList.toggle("is-earned", unlocked);
    const title = document.createElement("strong");
    title.textContent = medal.name;
    const status = document.createElement("small");
    status.textContent = unlocked ? "Desbloqueada" : medal.hint;
    item.append(title, status);
    return item;
  }));
  openModal(document.getElementById("medalsModal"));
}

async function shareDailyResult() {
  const best = state.dailyRecords[state.dailyDate];
  if (!best) return;
  const text = `🎵 Memoria Musical · ${state.dailyDate}\n${best.moves} movimientos · ${formatTime(best.seconds)}\nhttps://musicalaescuela.github.io/memoriamusicalvisual/`;
  if (location.hostname === "appassets.androidplatform.net") {
    location.href = `musicala-share://daily?text=${encodeURIComponent(text)}`;
    return;
  }
  try {
    if (navigator.share) {
      await navigator.share({ text });
      return;
    }
    await navigator.clipboard.writeText(text);
    showToast("Marca copiada.");
  } catch (error) {
    if (error.name === "AbortError") return;
    const field = document.getElementById("shareText");
    field.value = text;
    field.hidden = false;
    field.select();
  }
}

function getCurrentLevel() {
  return SPECIAL_LEVELS[state.mode] ?? LEVELS[state.currentLevelIndex] ?? LEVELS[0];
}

function shuffleArray(items, random = Math.random) {
  const array = [...items];

  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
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
  if (state.timerIntervalId === null) return;
  clearInterval(state.timerIntervalId);
  state.timerIntervalId = null;
  updateElapsed();
  state.timerStartedAt = null;
}

function startTimer() {
  clearTimer();

  state.timerStartedAt = performance.now();
  state.timerIntervalId = setInterval(() => {
    updateElapsed();
    safeSetText(dom.timeValue, formatTime(state.elapsedSeconds));
  }, 250);
}

function updateElapsed() {
  if (state.timerStartedAt !== null) {
    state.elapsedSeconds = Math.floor((performance.now() - state.timerStartedAt) / 1000);
  }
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
  closeModal(document.getElementById("medalsModal"));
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

  const earMode = state.screen === "game" && state.mode === "ear";
  const muted = state.muted && !earMode;
  dom.btnMute.disabled = earMode;
  dom.btnMute.textContent = muted ? "🔇" : "🔊";
  dom.btnMute.setAttribute("aria-pressed", String(!muted));
  dom.btnMute.setAttribute(
    "aria-label",
    earMode ? "Sonido requerido en modo de oído" : muted ? "Activar sonido" : "Desactivar sonido"
  );
}

function getAudioContext() {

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
  if (state.muted && !(state.mode === "ear" && state.screen === "game")) return;

  const audioContext = getAudioContext();
  if (!audioContext) return;

  const now = audioContext.currentTime + (options.delay ?? 0);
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
  const random = state.mode === "daily" ? dailyRandom(state.dailyDate) : Math.random;
  const library = state.mode === "ear" ? CARD_LIBRARY.slice(0, 7) : CARD_LIBRARY;
  const selectedBaseCards = shuffleArray(library, random).slice(0, level.pairs);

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

  return shuffleArray(duplicatedCards, random);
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
  const bestMoves = state.mode === "classic" && !state.practice ? getBestScoreForLevel(level.id) : null;
  const dailyBest = state.mode === "daily" ? state.dailyRecords[state.dailyDate] : null;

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
  safeSetText(dom.bestValue, dailyBest ? `${dailyBest.moves} mov.` : bestMoves ? `${bestMoves} mov.` : "—");
  const duelScore = document.getElementById("duelScore");
  duelScore.hidden = state.mode !== "duel";
  duelScore.textContent = state.mode === "duel"
    ? `Turno de J${state.turn + 1} · J1 ${state.duelPoints[0]} — J2 ${state.duelPoints[1]}`
    : "";
  const replay = document.getElementById("btnReplay");
  replay.hidden = state.mode !== "ear";
  replay.disabled = !state.lastHeard || state.lockBoard;
}

function updateObjectivePanel() {
  const level = getCurrentLevel();

  dom.levelTrack.closest(".progress-panel").hidden = state.mode !== "classic";
  if (state.mode !== "classic") {
    const descriptions = {
      daily: `Tablero del ${state.dailyDate}. Tu mejor marca se ordena por movimientos y luego por tiempo.`,
      ear: "Toca las cartas para escuchar. Busca otra que suene igual.",
      duel: "Si aciertas, conservas el turno. Si fallas, juega la otra persona."
    };
    safeSetText(dom.objectiveTitle, level.name);
    safeSetText(dom.objectiveDescription, descriptions[state.mode]);
    return;
  }
  safeSetText(dom.objectiveTitle, `${state.practice ? "Práctica" : "Nivel"} ${level.id} · ${level.name}`);
  safeSetText(dom.objectiveDescription, state.practice && level.id === 3
    ? "Encuentra las seis parejas y prueba el tablero extra."
    : level.description);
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
  const anonymous = state.mode === "ear";
  if (!anonymous) wrapper.dataset.tone = card.tone.replace("+", "");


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
        <span class="memory-card__tone">${anonymous ? "" : card.tone}</span>
        <div class="memory-card__symbol">${anonymous ? "♫" : card.symbol}</div>
        <div class="memory-card__label">${anonymous ? "Escucha" : card.label}</div>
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
    const identity = state.mode === "ear" ? "Sonido" : card.label;
    const label = card.isMatched
      ? `${identity}, pareja encontrada`
      : card.isFlipped ? `${identity}, destapada` : state.mode === "ear" ? "Escuchar carta" : "Destapar carta";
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
  dom.roundFeedback.textContent = "";
  dom.memoryBoard.classList.remove("is-mismatch");
  state.pairsFound = 0;
  state.moves = 0;
  state.lives = level.lives ?? Infinity;
  state.turn = 0;
  state.duelPoints = [0, 0];
  state.lastHeard = null;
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

  const duration = state.mode === "classic" && state.practice ? 4000 : level.previewMs;
  const endsAt = performance.now() + duration;
  const countdown = dom.roundFeedback;
  let secondsLeft = Math.ceil(duration / 1000);
  while (secondsLeft > 0) {
    countdown.textContent = String(secondsLeft);
    await wait(Math.max(0, endsAt - performance.now() - (secondsLeft - 1) * 1000));
    if (token !== state.roundToken) return;
    secondsLeft -= 1;
  }
  countdown.textContent = "";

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
  if (state.mode === "ear") {
    state.lockBoard = false;
    renderBoard();
    updateBoardStatus("Toca una carta para escuchar su nota.");
    startTimer();
    return;
  }
  playStartSound();

  const token = state.roundToken;
  await previewBoard(level, token);
}

function startGameFromBeginning(practice = false) {
  state.mode = "classic";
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
  updateModeCards();
  updateMuteButton();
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
  if (state.mode === "ear") state.lastHeard = card;
  playCardSound(card);
  renderBoard();
  updateHUD();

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
  if (state.mode === "duel") state.duelPoints[state.turn] += 1;
  state.combo += 1;
  state.bestCombo = Math.max(state.bestCombo, state.combo);

  renderBoard();
  updateHUD();
  if (state.mode !== "ear") {
    const melody = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25];
    playTone(melody[state.pairsFound - 1], { delay: 0.25, duration: 0.22, volume: 0.046 });
  }

  if (state.combo >= 2) {
    dom.roundFeedback.textContent = `Racha ×${state.combo}`;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dom.roundFeedback.animate(
        [{ opacity: 0, transform: "scale(.85)" }, { opacity: 1, transform: "scale(1.08)" }, { transform: "scale(1)" }],
        { duration: 300, easing: "ease-out" }
      );
    }
  }

  const comboText = state.combo >= 2 ? ` Combo x${state.combo}.` : "";
  updateBoardStatus(`¡Pareja encontrada!${comboText}`, "text-success");

  const completed = state.pairsFound === getCurrentLevel().pairs;
  if (completed) clearTimer();
  const token = state.roundToken;
  await wait(360);
  if (token !== state.roundToken) return;

  state.lockBoard = false;
  renderBoard();
  updateHUD();

  if (completed) {
    handleLevelCompleted();
  }
}

async function handleMismatch(firstCard, secondCard) {
  if (!state.practice) state.lives -= 1;
  state.combo = 0;
  dom.roundFeedback.textContent = "";
  dom.memoryBoard.classList.add("is-mismatch");
  updateHUD();
  if (state.mode !== "ear") playMismatchSound();
  updateBoardStatus("Estas cartas son distintas.", "text-danger");

  const token = state.roundToken;
  await wait(1050);
  if (token !== state.roundToken) return;

  dom.memoryBoard.classList.remove("is-mismatch");
  firstCard.isFlipped = false;
  secondCard.isFlipped = false;
  state.flippedCards = [];
  renderBoard();

  if (state.lives <= 0) {
    await handleGameOver();
    return;
  }

  if (state.mode === "duel") state.turn = 1 - state.turn;
  state.lockBoard = false;
  renderBoard();
  updateHUD();
  updateBoardStatus(state.mode === "duel" ? `Ahora juega J${state.turn + 1}.` : "Elige otra carta para seguir.");
}

function handleLevelCompleted() {
  clearTimer();
  state.lockBoard = true;
  state.awaitingNextLevel = true;

  const level = getCurrentLevel();
  const isNewBest = state.mode === "classic"
    ? !state.practice && saveBestScoreForLevel(level.id, state.moves)
    : state.mode === "daily" && saveDailyRecord();
  const earned = awardMedals();
  const nextLabel = !state.practice && shouldUnlockKeywordAfterLevel() && !state.unlockedKeyword
    ? "Ver palabra clave"
    : level.id === LEVELS.length ? "Volver al inicio" : "Siguiente nivel";
  safeSetText(dom.btnNextLevel, state.mode === "classic" ? nextLabel : "Volver a jugar");
  document.getElementById("btnShareResult").hidden = state.mode !== "daily";
  document.getElementById("shareText").hidden = true;
  const [p1, p2] = state.duelPoints;
  const duelResult = `Gana J${p1 > p2 ? 1 : 2} · ${p1} a ${p2}`;
  safeSetText(document.getElementById("levelWinTitle"), state.mode === "duel" ? duelResult : "¡Tablero completado!");
  const rewardText = earned.length ? ` Medallas nuevas · ${earned.join(", ")}.` : "";
  safeSetText(dom.levelWinText, `Encontraste las ${level.pairs} parejas.${isNewBest ? " ¡Nuevo récord!" : ""}${rewardText}`);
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
  if (state.mode !== "classic") {
    startLevel(0);
    return;
  }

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

  document.getElementById("btnDaily").addEventListener("click", () => startSpecialMode("daily"));
  document.getElementById("btnEar").addEventListener("click", () => startSpecialMode("ear"));
  document.getElementById("btnDuel").addEventListener("click", () => startSpecialMode("duel"));
  document.getElementById("btnMedals").addEventListener("click", showMedals);
  document.getElementById("btnResultHome").addEventListener("click", goToMenu);
  document.getElementById("btnShareResult").addEventListener("click", shareDailyResult);
  document.getElementById("btnReplay").addEventListener("click", () => {
    if (state.lastHeard && !state.lockBoard) playCardSound(state.lastHeard);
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
      closeModal(document.getElementById("medalsModal"));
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
  updateModeCards();
}

init();
