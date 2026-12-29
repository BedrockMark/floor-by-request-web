/**
 * Singleton Web Audio SFX + lazy Jukebox controller.
 * Defaults to muted (enabled = false) until user toggles SOUND or presses an explicit Play button.
 * Music tunes are never preloaded; they stream only on explicit user interaction and pause on tab hide.
 */

export type TuneName = "tune_lift" | "tune_night";

const STORAGE_KEY = "fbr_sound";

type Listener = (state: AudioState) => void;

export interface AudioState {
  enabled: boolean;
  playingTune: TuneName | null;
}

class AudioController {
  private ctx: AudioContext | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private loading = new Map<string, Promise<AudioBuffer | null>>();
  private enabled = false;
  private tuneEl: HTMLAudioElement | null = null;
  private playingTune: TuneName | null = null;
  private listeners = new Set<Listener>();
  private initialized = false;

  private ensureInit(): void {
    if (this.initialized || typeof window === "undefined") return;
    this.initialized = true;
    try {
      this.enabled = window.localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      this.enabled = false;
    }
    document.addEventListener("visibilitychange", () => {
      if (!this.tuneEl) return;
      if (document.hidden) {
        this.tuneEl.pause();
      } else if (this.playingTune) {
        this.tuneEl.play().catch(() => {});
      }
    });
  }

  getState(): AudioState {
    this.ensureInit();
    return { enabled: this.enabled, playingTune: this.playingTune };
  }

  subscribe(fn: Listener): () => void {
    this.ensureInit();
    this.listeners.add(fn);
    fn(this.getState());
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(): void {
    const snap = this.getState();
    for (const fn of this.listeners) {
      fn(snap);
    }
  }

  setEnabled(next: boolean): void {
    this.ensureInit();
    this.enabled = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // Ignore storage errors in private windows
    }
    if (!next && this.tuneEl) {
      this.tuneEl.pause();
      this.playingTune = null;
    }
    this.emit();
  }

  toggleEnabled(): boolean {
    this.ensureInit();
    const next = !this.enabled;
    this.setEnabled(next);
    if (next) {
      this.play("choose", true);
    }
    return next;
  }

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private async loadBuffer(name: string): Promise<AudioBuffer | null> {
    if (this.buffers.has(name)) {
      return this.buffers.get(name) ?? null;
    }
    if (this.loading.has(name)) {
      return this.loading.get(name) ?? null;
    }
    const ctx = this.getContext();
    if (!ctx) return null;

    const promise = fetch(`/assets/audio/${name}.wav`)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
      .then((buf) => {
        if (buf) this.buffers.set(name, buf);
        this.loading.delete(name);
        return buf;
      })
      .catch(() => {
        this.loading.delete(name);
        return null;
      });
    this.loading.set(name, promise);
    return promise;
  }

  /** Play a short procedural SFX. Set force=true for explicit buttons like "Ring Floor Chime". */
  play(name: string, force = false): void {
    this.ensureInit();
    if (!this.enabled && !force) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const playNow = (buf: AudioBuffer | null) => {
      if (!buf || !this.ctx) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.36;
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(0);
    };

    const cached = this.buffers.get(name);
    if (cached) {
      playNow(cached);
    } else {
      this.loadBuffer(name).then(playNow);
    }
  }

  playChime(index: number, force = false): void {
    const clamped = Math.max(0, Math.min(10, Math.trunc(index)));
    const key = `chime_${String(clamped).padStart(2, "0")}`;
    this.play(key, force);
  }

  /** Lazily stream a jukebox tune on explicit Play click. */
  toggleTune(tune: TuneName): void {
    this.ensureInit();
    if (typeof window === "undefined") return;

    if (this.playingTune === tune && this.tuneEl) {
      this.tuneEl.pause();
      this.playingTune = null;
      this.emit();
      return;
    }

    if (!this.tuneEl) {
      this.tuneEl = new Audio();
      this.tuneEl.loop = true;
      this.tuneEl.volume = 0.42;
      this.tuneEl.preload = "none";
    }

    this.tuneEl.src = `/assets/audio/${tune}.wav`;
    this.playingTune = tune;
    this.tuneEl.play().catch(() => {
      this.playingTune = null;
      this.emit();
    });
    this.emit();
  }

  stopTune(): void {
    if (this.tuneEl) {
      this.tuneEl.pause();
    }
    this.playingTune = null;
    this.emit();
  }
}

export const audio = new AudioController();
