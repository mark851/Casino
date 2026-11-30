export type SoundEffectId =
  | 'card-flip'
  | 'card-draw'
  | 'chat-pop'
  | 'match'
  | 'win'
  | 'ludo-roll'
  | 'ludo-move'
  | 'ludo-capture'
  | 'ludo-home'
  | 'ludo-six'
  | 'tiktok-vine-boom'
  | 'tiktok-bruh'
  | 'tiktok-bonk'
  | 'tiktok-airhorn'
  | 'tiktok-emotional'
  | 'tiktok-oh-no'
  | 'tiktok-why-running'
  | 'tiktok-heheheha'
  | 'tiktok-slip'
  | 'tiktok-violin'
  | 'tiktok-badum'
  | 'tiktok-cut-g'
  | 'tiktok-fart'
  | 'tiktok-lets-go'
  | 'tiktok-wait-what'
  | 'tiktok-metal-pipe'
  | 'tiktok-wasted'
  | 'tiktok-oof'
  | 'tiktok-kids-yay'
  | 'matatu-deal'
  | 'matatu-play'
  | 'matatu-draw'
  | 'matatu-attack-2'
  | 'matatu-penalty'
  | 'matatu-skip'
  | 'matatu-reverse'
  | 'matatu-again'
  | 'matatu-ace'
  | 'matatu-cutter'
  | 'matatu-kadi-moja'
  | 'matatu-laugh'
  | 'matatu-fart'
  | 'matatu-win'
  | 'matatu-lose'
  | 'click';

const SOUND_MP3_FILES: Partial<Record<SoundEffectId, { file: string; volume?: number }>> = {
  // Direct TikTok Meme Soundboard IDs
  'tiktok-vine-boom': { file: 'vine-boom.mp3', volume: 0.9 },
  'tiktok-bruh': { file: 'bruh.mp3', volume: 0.9 },
  'tiktok-bonk': { file: 'bonk.mp3', volume: 0.95 },
  'tiktok-airhorn': { file: 'airhorn.mp3', volume: 0.75 },
  'tiktok-emotional': { file: 'emotional-damage.mp3', volume: 0.85 },
  'tiktok-oh-no': { file: 'oh-no.mp3', volume: 0.8 },
  'tiktok-why-running': { file: 'why-running.mp3', volume: 0.9 },
  'tiktok-heheheha': { file: 'heheheha.mp3', volume: 0.9 },
  'tiktok-slip': { file: 'goofy-slip.mp3', volume: 0.85 },
  'tiktok-violin': { file: 'sad-violin.mp3', volume: 0.8 },
  'tiktok-badum': { file: 'badumtss.mp3', volume: 0.85 },
  'tiktok-cut-g': { file: 'cut-g.mp3', volume: 0.85 },
  'tiktok-fart': { file: 'fart-reverb.mp3', volume: 0.85 },
  'tiktok-lets-go': { file: 'lets-go.mp3', volume: 0.85 },
  'tiktok-wait-what': { file: 'wait-what.mp3', volume: 0.85 },
  'tiktok-metal-pipe': { file: 'metal-pipe.mp3', volume: 0.65 },
  'tiktok-wasted': { file: 'wasted.mp3', volume: 0.8 },
  'tiktok-oof': { file: 'oof.mp3', volume: 0.9 },
  'tiktok-kids-yay': { file: 'kids-yay.mp3', volume: 0.8 },

  // Matatu Gameplay Events Mapped to Real TikTok Clips
  'matatu-deal': { file: 'lets-go.mp3', volume: 0.82 },
  'matatu-draw': { file: 'goofy-slip.mp3', volume: 0.82 },
  'matatu-attack-2': { file: 'vine-boom.mp3', volume: 0.92 },
  'matatu-penalty': { file: 'emotional-damage.mp3', volume: 0.88 },
  'matatu-skip': { file: 'bonk.mp3', volume: 0.95 },
  'matatu-reverse': { file: 'why-running.mp3', volume: 0.88 },
  'matatu-again': { file: 'heheheha.mp3', volume: 0.88 },
  'matatu-ace': { file: 'bruh.mp3', volume: 0.88 },
  'matatu-cutter': { file: 'cut-g.mp3', volume: 0.88 },
  'matatu-kadi-moja': { file: 'oh-no.mp3', volume: 0.8 },
  'matatu-laugh': { file: 'heheheha.mp3', volume: 0.9 },
  'matatu-fart': { file: 'fart-reverb.mp3', volume: 0.85 },
  'matatu-win': { file: 'kids-yay.mp3', volume: 0.85 },
  'matatu-lose': { file: 'sad-violin.mp3', volume: 0.82 },
};

export const FUNNY_SOUND_CLIPS: Array<{ id: SoundEffectId; label: string }> = [
  { id: 'tiktok-vine-boom', label: '💀 Vine Boom' },
  { id: 'tiktok-bruh', label: '😤 Bruh' },
  { id: 'tiktok-emotional', label: '💥 Emotional Damage' },
  { id: 'tiktok-bonk', label: '🔨 Bonk!' },
  { id: 'tiktok-heheheha', label: '😂 Heheheha' },
  { id: 'tiktok-why-running', label: '🏃 Why Running?' },
  { id: 'tiktok-oh-no', label: '😱 Oh No!' },
  { id: 'tiktok-cut-g', label: '✂️ Cut G!' },
  { id: 'tiktok-airhorn', label: '🚨 Airhorn' },
  { id: 'tiktok-metal-pipe', label: '🪴 Metal Pipe' },
  { id: 'tiktok-violin', label: '🎻 Sad Violin' },
  { id: 'tiktok-fart', label: '💨 Fart Reverb' },
];

class SoundEffectsManager {
  private muted = false;
  private ctx: AudioContext | null = null;
  private decodedCache = new Map<string, AudioBuffer>();
  private loadingFiles = new Set<string>();
  private preloadedAll = false;
  private activeClipStopper: (() => void) | null = null;
  private listeners = new Set<(muted: boolean) => void>();

  constructor() {
    try {
      if (typeof window !== 'undefined') {
        this.muted = window.localStorage.getItem('cr_sound_muted') === '1';
        const unlock = () => {
          const ctx = this.getContext();
          if (ctx && !this.preloadedAll) {
            this.preloadedAll = true;
            this.preloadPriorityClips();
          }
        };
        window.addEventListener('pointerdown', unlock, { passive: true, capture: true });
        window.addEventListener('keydown', unlock, { passive: true, capture: true });
      }
    } catch {
      this.muted = false;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(next: boolean): void {
    this.muted = next;
    if (next && this.activeClipStopper) {
      this.activeClipStopper();
      this.activeClipStopper = null;
    }
    try {
      window.localStorage.setItem('cr_sound_muted', next ? '1' : '0');
    } catch {
      // Ignore storage error
    }
    this.listeners.forEach((fn) => fn(this.muted));
  }

  toggleMuted(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  subscribe(fn: (muted: boolean) => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        this.ctx = new Ctx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private resolveSoundUrls(file: string): string[] {
    const base =
      typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
        ? import.meta.env.BASE_URL
        : '/';
    const cleanBase = base.endsWith('/') ? base : `${base}/`;
    const primary = `${cleanBase}sounds/${file}`;
    const relative = `./sounds/${file}`;
    return primary === relative ? [primary] : [primary, relative];
  }

  private async loadAndDecode(file: string): Promise<AudioBuffer | null> {
    const existing = this.decodedCache.get(file);
    if (existing) return existing;
    if (this.loadingFiles.has(file)) return null;

    const ctx = this.getContext();
    if (!ctx) return null;

    this.loadingFiles.add(file);
    try {
      for (const url of this.resolveSoundUrls(file)) {
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          const ctype = (res.headers.get('content-type') || '').toLowerCase();
          if (ctype.includes('text/html')) continue;
          const arr = await res.arrayBuffer();
          const buffer = await ctx.decodeAudioData(arr);
          this.decodedCache.set(file, buffer);
          return buffer;
        } catch {
          // Try next candidate URL
        }
      }
      return null;
    } finally {
      this.loadingFiles.delete(file);
    }
  }

  private preloadPriorityClips(): void {
    const uniqueFiles = new Set<string>();
    Object.values(SOUND_MP3_FILES).forEach((entry) => {
      if (entry?.file) uniqueFiles.add(entry.file);
    });
    uniqueFiles.forEach((f) => {
      void this.loadAndDecode(f);
    });
  }

  private playMp3Clip(file: string, volume = 0.85): void {
    // Stop any previous long meme clip so sounds never muddy together
    if (this.activeClipStopper) {
      try {
        this.activeClipStopper();
      } catch {
        // Ignore stop errors
      }
      this.activeClipStopper = null;
    }

    const ctx = this.getContext();
    const cached = ctx ? this.decodedCache.get(file) : undefined;
    if (ctx && cached) {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = cached;
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
      this.activeClipStopper = () => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // Ignore already stopped
        }
      };
      src.onended = () => {
        this.activeClipStopper = null;
      };
      return;
    }

    // Immediate HTMLAudio playback while decoding buffer for future instant hits
    void this.loadAndDecode(file);
    if (typeof Audio !== 'undefined') {
      const urls = this.resolveSoundUrls(file);
      const audio = new Audio(urls[0]);
      audio.volume = Math.min(1, Math.max(0.05, volume));
      this.activeClipStopper = () => {
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {
          // Ignore
        }
      };
      audio.onerror = () => {
        if (urls[1] && audio.src !== urls[1]) {
          audio.src = urls[1];
          void audio.play().catch(() => {});
        }
      };
      audio.onended = () => {
        this.activeClipStopper = null;
      };
      void audio.play().catch(() => {});
    }
  }

  play(effect: SoundEffectId): void {
    if (this.muted) return;

    const clip = SOUND_MP3_FILES[effect];
    if (clip) {
      this.playMp3Clip(clip.file, clip.volume ?? 0.85);
      return;
    }

    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const playTone = (
        freq: number,
        dur: number,
        delay = 0,
        type: OscillatorType = 'sine',
        gainVal = 0.08
      ) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + delay);
        gain.gain.setValueAtTime(gainVal, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + dur);
      };

      switch (effect) {
        case 'matatu-play':
          // Quick crisp card slap snap
          playTone(320, 0.045, 0, 'triangle', 0.12);
          playTone(620, 0.05, 0.025, 'sine', 0.1);
          break;
        case 'win':
          playTone(523.25, 0.14, 0, 'triangle', 0.12);
          playTone(659.25, 0.14, 0.11, 'triangle', 0.12);
          playTone(783.99, 0.25, 0.22, 'triangle', 0.14);
          break;
        case 'ludo-capture':
          playTone(440, 0.09, 0, 'sawtooth', 0.09);
          playTone(220, 0.16, 0.08, 'sawtooth', 0.09);
          break;
        case 'ludo-home':
          playTone(587.33, 0.12, 0, 'sine', 0.1);
          playTone(880, 0.2, 0.1, 'sine', 0.11);
          break;
        case 'ludo-six':
          playTone(660, 0.1, 0, 'triangle', 0.1);
          playTone(880, 0.14, 0.08, 'triangle', 0.1);
          break;
        case 'ludo-roll':
          playTone(320, 0.06, 0, 'square', 0.05);
          playTone(420, 0.06, 0.06, 'square', 0.05);
          break;
        case 'ludo-move':
        case 'card-flip':
          playTone(460, 0.07, 0, 'sine', 0.08);
          break;
        case 'chat-pop':
          playTone(620, 0.06, 0, 'sine', 0.07);
          break;
        case 'match':
          playTone(520, 0.1, 0, 'triangle', 0.09);
          playTone(740, 0.14, 0.09, 'triangle', 0.09);
          break;
        default:
          playTone(500, 0.05, 0, 'sine', 0.07);
      }
    } catch {
      // Ignore WebAudio restriction errors
    }
  }
}

export const soundFx = new SoundEffectsManager();
