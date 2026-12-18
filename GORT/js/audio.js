const AUDIO_DIR = './assets/audio/';

export async function loadAudioFiles() {
  const res = await fetch('/audio-list', { cache: 'no-store' });
  if (!res.ok) return [];
  const files = await res.json();
  return Array.isArray(files) ? files : [];
}

export function playAudioFile(fileName, volume = 0.8) {
  if (!fileName || volume <= 0) return;
  const audio = new Audio(`${AUDIO_DIR}${encodeURIComponent(fileName)}`);
  audio.volume = Math.max(0, Math.min(1, volume));
  audio.play().catch(() => {});
}