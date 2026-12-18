const KEY = 'gort_static_state_v1';

export function getBlankState() {
  return {
    activeGameId: null,
    masterMuted: false,
    masterVolume: 0.8,
    games: [],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return getBlankState();
    const parsed = JSON.parse(raw);
    return {
      activeGameId: parsed.activeGameId ?? null,
      masterMuted: Boolean(parsed.masterMuted),
      masterVolume: Number(parsed.masterVolume ?? 0.8),
      games: Array.isArray(parsed.games) ? parsed.games : [],
    };
  } catch {
    return getBlankState();
  }
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export async function loadPresetGames() {
  const res = await fetch('/presets-list', { cache: 'no-store' });
  if (!res.ok) return [];
  const items = await res.json();
  return items.map((item) => ({
    id: item.data?.id || item.file,
    name: item.data?.name || item.file.replace(/\.json$/i, ''),
    events: Array.isArray(item.data?.events) ? item.data.events : [],
  }));
}

export async function saveGamePreset(game) {
  const res = await fetch('/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: game.name, data: game }),
  });
  return res.json();
}