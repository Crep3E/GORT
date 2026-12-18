import { formatTime } from './timer.js';

export function renderTabs(state, onSelect) {
  const bar = document.getElementById('game-tabs');
  if (!bar) return;
  bar.innerHTML = '';

  for (const game of state.games || []) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = game.name;
    btn.className = game.id === state.activeGameId ? 'tab active' : 'tab';
    btn.onclick = () => onSelect(game.id);
    bar.appendChild(btn);
  }
}

export function renderControls(state, running, elapsed) {
  const startPause = document.getElementById('button-start-pause');
  const matchTime = document.getElementById('match-time');
  const status = document.getElementById('status-text');
  const masterVol = document.getElementById('master-volume');
  const masterMute = document.getElementById('button-master-mute');

  if (startPause) startPause.textContent = running ? 'Pause' : 'Start';
  if (matchTime) matchTime.textContent = formatTime(elapsed);
  if (status) status.textContent = running ? 'RUNNING' : 'IDLE';
  if (masterVol) masterVol.value = String(state.masterVolume ?? 0.8);
  if (masterMute) masterMute.textContent = state.masterMuted ? 'Unmute All' : 'Mute All';
}

export function renderEvents(game, runtime, audioFiles, handlers) {
  const list = document.getElementById('events-list');
  const tpl = document.getElementById('event-card-template');
  if (!list || !tpl) return;
  list.innerHTML = '';
  if (!game) return;

  for (const ev of game.events || []) {
    const card = tpl.content.firstElementChild.cloneNode(true);
    const rt = runtime?.get(ev.id);

    const name = card.querySelector('.ev-name');
    name.value = ev.name ?? '';
    name.onchange = () => handlers.onUpdate(ev.id, { name: name.value });

    card.querySelector('.ev-phase').textContent = ev.enabled ? (rt?.phase || 'READY') : 'OFF';
    card.querySelector('.ev-next').textContent = `Next: ${formatTime(rt?.remaining ?? ev.intervalSeconds ?? 30)}`;
    card.querySelector('.ev-count').textContent = `x${rt?.triggers ?? 0}`;

    const total = Math.max(1, rt?.phase === 'WAITING' ? (ev.initialDelaySeconds || 1) : (ev.intervalSeconds || 30));
    const rem = rt?.remaining ?? total;
    card.querySelector('.ev-progress').value = Math.max(0, Math.min(1, 1 - rem / total));

    const interval = Math.max(1, Number(ev.intervalSeconds) || 30);
    const intMin = card.querySelector('.int-min');
    const intSec = card.querySelector('.int-sec');
    intMin.value = Math.floor(interval / 60);
    intSec.value = interval % 60;
    const onInterval = () => {
      const sec = Math.max(1, (Number(intMin.value) || 0) * 60 + (Number(intSec.value) || 0));
      handlers.onUpdate(ev.id, { intervalSeconds: sec });
    };
    intMin.onchange = onInterval;
    intSec.onchange = onInterval;

    const sound = card.querySelector('.ev-sound');
    sound.innerHTML = '';
    for (const f of audioFiles) {
      const opt = document.createElement('option');
      opt.value = f;
      opt.textContent = f;
      sound.appendChild(opt);
    }
    const chosen = audioFiles.includes(ev.sound) ? ev.sound : (audioFiles[0] || '');
    sound.value = chosen;
    if (ev.sound !== chosen) ev.sound = chosen;
    sound.onchange = () => handlers.onUpdate(ev.id, { sound: sound.value });

    card.querySelector('.button-test').onclick = () => handlers.onTest(ev.id);

    const vol = card.querySelector('.ev-vol');
    vol.value = String(ev.volume ?? 0.85);
    vol.oninput = () => handlers.onUpdate(ev.id, { volume: Number(vol.value) });

    const mute = card.querySelector('.button-mute');
    mute.textContent = ev.muted ? 'Unmute' : 'Mute';
    mute.onclick = () => handlers.onUpdate(ev.id, { muted: !ev.muted });

    const enable = card.querySelector('.button-enable');
    enable.textContent = ev.enabled ? 'Disable' : 'Enable';
    enable.onclick = () => handlers.onUpdate(ev.id, { enabled: !ev.enabled });

    card.querySelector('.button-del').onclick = () => handlers.onDelete(ev.id);

    const advBox = card.querySelector('.advanced-box');
    card.querySelector('.button-adv').onclick = () => advBox.classList.toggle('hidden');

    const delay = Math.max(0, Number(ev.initialDelaySeconds) || 0);
    const delMin = card.querySelector('.del-min');
    const delSec = card.querySelector('.del-sec');
    delMin.value = Math.floor(delay / 60);
    delSec.value = delay % 60;
    const onDelay = () => {
      const sec = Math.max(0, (Number(delMin.value) || 0) * 60 + (Number(delSec.value) || 0));
      handlers.onUpdate(ev.id, { initialDelaySeconds: sec });
    };
    delMin.onchange = onDelay;
    delSec.onchange = onDelay;

    const playInit = card.querySelector('.ev-play-init');
    playInit.checked = Boolean(ev.playOnInitialStart);
    playInit.onchange = () => handlers.onUpdate(ev.id, { playOnInitialStart: playInit.checked });

    list.appendChild(card);
  }
}