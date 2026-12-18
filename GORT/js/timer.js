export function formatTime(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export class TimerEngine {
  constructor(onTick, onTrigger) {
    this.onTick = typeof onTick === 'function' ? onTick : () => {};
    this.onTrigger = typeof onTrigger === 'function' ? onTrigger : () => {};
    this.intervalId = null;
    this.running = false;
    this.elapsed = 0;
    this.runtime = new Map();
  }

  initEvents(events = []) {
    this.runtime.clear();
    for (const ev of events) {
      const hasDelay = (ev.initialDelaySeconds || 0) > 0;
      this.runtime.set(ev.id, {
        phase: hasDelay ? 'WAITING' : 'ACTIVE',
        remaining: hasDelay ? ev.initialDelaySeconds : Math.max(1, ev.intervalSeconds || 60),
        triggers: 0,
      });
    }
  }

  start(events = []) {
    if (this.runtime.size === 0) this.initEvents(events);
    this.running = true;
    clearInterval(this.intervalId);
    this.intervalId = setInterval(() => this.tick(events), 1000);
  }

  pause() {
    this.running = false;
    clearInterval(this.intervalId);
  }

  stop(events = []) {
    this.pause();
    this.elapsed = 0;
    this.initEvents(events);
    this.onTick(this.elapsed, this.runtime);
  }

  tick(events = []) {
    this.elapsed += 1;

    for (const ev of events) {
      if (!ev.enabled) continue;
      const rt = this.runtime.get(ev.id);
      if (!rt) continue;

      rt.remaining -= 1;
      if (rt.remaining <= 0) {
        if (rt.phase === 'WAITING') {
          rt.phase = 'ACTIVE';
          rt.remaining = Math.max(1, ev.intervalSeconds || 60);
          if (ev.playOnInitialStart) {
            rt.triggers += 1;
            this.onTrigger(ev);
          }
        } else {
          rt.triggers += 1;
          rt.remaining = Math.max(1, ev.intervalSeconds || 60);
          this.onTrigger(ev);
        }
      }
    }

    this.onTick(this.elapsed, this.runtime);
  }
}