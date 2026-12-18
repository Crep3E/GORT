import { getBlankState, loadPresetGames, loadState, saveGamePreset, saveState } from './storage.js';
import { loadAudioFiles, playAudioFile } from './audio.js';
import { TimerEngine } from './timer.js';
import { renderControls, renderEvents, renderTabs } from './ui.js';

let state = loadState();
let audioFiles = [];

const saveStatus = document.getElementById('save-status');

function activeGame() {
  return state.games.find((g) => g.id === state.activeGameId) || state.games[0] || null;
}

function playEvent(ev) {
  if (!ev || state.masterMuted || ev.muted) return;
  const sound = ev.sound || audioFiles[0] || '';
  const vol = (state.masterVolume ?? 0.8) * (ev.volume ?? 0.85);
  playAudioFile(sound, vol);
}

const engine = new TimerEngine(
  (elapsed, runtime) => {
    renderControls(state, engine.running, elapsed);
    renderEvents(activeGame(), runtime, audioFiles, handlers);
  },
  (ev) => playEvent(ev)
);

function sync() {
  saveState(state);
  if (saveStatus) saveStatus.textContent = 'Saved';
  renderTabs(state, (id) => {
    engine.stop(activeGame()?.events || []);
    state.activeGameId = id;
    sync();
  });
  renderControls(state, engine.running, engine.elapsed);
  renderEvents(activeGame(), engine.runtime, audioFiles, handlers);
}

const handlers = {
  onUpdate(id, patch) {
    const game = activeGame();
    const ev = game?.events.find((e) => e.id === id);
    if (!ev) return;
    Object.assign(ev, patch);
    sync();
  },
  onDelete(id) {
    const game = activeGame();
    if (!game) return;
    game.events = game.events.filter((e) => e.id !== id);
    sync();
  },
  onTest(id) {
    const ev = activeGame()?.events.find((e) => e.id === id);
    playEvent(ev);
  },
};

document.getElementById('button-start-pause').onclick = () => {
  const game = activeGame();
  if (!game) return;
  if (engine.running) engine.pause();
  else engine.start(game.events);
  sync();
};

document.getElementById('button-stop').onclick = () => {
  engine.stop(activeGame()?.events || []);
  sync();
};

document.getElementById('button-master-mute').onclick = () => {
  state.masterMuted = !state.masterMuted;
  sync();
};

document.getElementById('master-volume').oninput = (e) => {
  state.masterVolume = Number(e.target.value);
  saveState(state);
};

document.getElementById('button-add-event').onclick = () => {
  const game = activeGame();
  if (!game) return;
  game.events.push({
    id: String(Date.now() + Math.random()),
    name: 'New Event',
    enabled: true,
    muted: false,
    initialDelaySeconds: 0,
    intervalSeconds: 30,
    playOnInitialStart: true,
    sound: audioFiles[0] || '',
    volume: 0.85,
  });
  engine.initEvents(game.events);
  sync();
};

document.getElementById('button-save-preset').onclick = async () => {
  const game = activeGame();
  if (!game) return;
  const res = await saveGamePreset(game);
  if (saveStatus) saveStatus.textContent = `Saved ${res.saved}`;
};

async function init() {
  const [files, presets] = await Promise.all([loadAudioFiles(), loadPresetGames()]);
  audioFiles = files;

  if (!state.games.length && presets.length) {
    state = { ...getBlankState(), games: presets, activeGameId: presets[0].id };
  } else {
    const names = new Set(state.games.map((g) => g.name.toLowerCase()));
    for (const p of presets) {
      if (!names.has(p.name.toLowerCase())) state.games.push(p);
    }
    if (!state.activeGameId && state.games[0]) state.activeGameId = state.games[0].id;
  }

  for (const game of state.games) {
    for (const ev of game.events) {
      if (!ev.sound && audioFiles[0]) ev.sound = audioFiles[0];
    }
  }

  engine.initEvents(activeGame()?.events || []);
  sync();
}

init();