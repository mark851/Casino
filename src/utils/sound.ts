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
  | 'tiktok-oh-no'
  | 'tiktok-emotional'
  | 'tiktok-robert-weide'
  | 'tiktok-side-eye'
  | 'tiktok-why-running'
  | 'tiktok-heheheha'
  | 'tiktok-risitas'
  | 'tiktok-bruh'
  | 'tiktok-rizz'
  | 'tiktok-nani'
  | 'tiktok-dog-doin'
  | 'tiktok-wait-minute'
  | 'tiktok-siuuu'
  | 'tiktok-coffin'
  | 'tiktok-fart'
  | 'tiktok-fail'
  | 'tiktok-metal-pipe'
  | 'tiktok-taco-bell'
  | 'tiktok-violin'
  | 'tiktok-moments'
  | 'tiktok-pop-cat'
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
  | 'matatu-joker'
  | 'matatu-kadi-moja'
  | 'matatu-laugh'
  | 'matatu-fart'
  | 'matatu-win'
  | 'matatu-lose'
  | 'click';

const SOUND_MP3_FILES: Record<SoundEffectId, { file: string; volume?: number }> = {
  // Genuine TikTok Original Viral Funny Sounds
  'tiktok-vine-boom': { file: 'vine-boom.mp3', volume: 0.9 },
  'tiktok-oh-no': { file: 'oh-no.mp3', volume: 0.85 },
  'tiktok-emotional': { file: 'emotional-damage.mp3', volume: 0.9 },
  'tiktok-robert-weide': { file: 'robert-weide.mp3', volume: 0.85 },
  'tiktok-side-eye': { file: 'bombastic-side-eye.mp3', volume: 0.9 },
  'tiktok-why-running': { file: 'why-running.mp3', volume: 0.9 },
  'tiktok-heheheha': { file: 'heheheha.mp3', volume: 0.9 },
  'tiktok-risitas': { file: 'risitas-laugh.mp3', volume: 0.88 },
  'tiktok-bruh': { file: 'bruh.mp3', volume: 0.9 },
  'tiktok-rizz': { file: 'rizz.mp3', volume: 0.85 },
  'tiktok-nani': { file: 'nani.mp3', volume: 0.88 },
  'tiktok-dog-doin': { file: 'what-the-dog-doin.mp3', volume: 0.9 },
  'tiktok-wait-minute': { file: 'wait-a-minute.mp3', volume: 0.88 },
  'tiktok-siuuu': { file: 'siuuu.mp3', volume: 0.88 },
  'tiktok-coffin': { file: 'coffin-dance.mp3', volume: 0.85 },
  'tiktok-fart': { file: 'fart-reverb.mp3', volume: 0.88 },
  'tiktok-fail': { file: 'spongebob-fail.mp3', volume: 0.85 },
  'tiktok-metal-pipe': { file: 'metal-pipe.mp3', volume: 0.72 },
  'tiktok-taco-bell': { file: 'taco-bell.mp3', volume: 0.85 },
  'tiktok-violin': { file: 'sad-violin.mp3', volume: 0.84 },
  'tiktok-moments': { file: 'a-few-moments-later.mp3', volume: 0.9 },
  'tiktok-pop-cat': { file: 'pop-cat.mp3', volume: 0.88 },

  // Matatu Gameplay Events -> 100% TikTok Original Funny Sounds (Zero synth tones)
  'matatu-deal': { file: 'a-few-moments-later.mp3', volume: 0.88 },
  'matatu-play': { file: 'pop-cat.mp3', volume: 0.85 },
  'matatu-draw': { file: 'bruh.mp3', volume: 0.88 },
  'matatu-attack-2': { file: 'vine-boom.mp3', volume: 0.92 },
  'matatu-penalty': { file: 'emotional-damage.mp3', volume: 0.9 },
  'matatu-skip': { file: 'bombastic-side-eye.mp3', volume: 0.9 },
  'matatu-reverse': { file: 'why-running.mp3', volume: 0.9 },
  'matatu-again': { file: 'heheheha.mp3', volume: 0.9 },
  'matatu-ace': { file: 'rizz.mp3', volume: 0.85 },
  'matatu-cutter': { file: 'nani.mp3', volume: 0.88 },
  'matatu-joker': { file: 'coffin-dance.mp3', volume: 0.88 },
  'matatu-kadi-moja': { file: 'oh-no.mp3', volume: 0.86 },
  'matatu-laugh': { file: 'risitas-laugh.mp3', volume: 0.88 },
  'matatu-fart': { file: 'fart-reverb.mp3', volume: 0.88 },
  'matatu-win': { file: 'siuuu.mp3', volume: 0.9 },
  'matatu-lose': { file: 'robert-weide.mp3', volume: 0.86 },

  // Core Table, Chat & Ludo Effects -> Real Audio Clips (Zero synth tones)
  'card-flip': { file: 'card-swap.mp3', volume: 0.8 },
  'card-draw': { file: 'card-swap.mp3', volume: 0.8 },
  'chat-pop': { file: 'pop-cat.mp3', volume: 0.65 },
  match: { file: 'rizz.mp3', volume: 0.82 },
  win: { file: 'siuuu.mp3', volume: 0.88 },
  'ludo-roll': { file: 'card-swap.mp3', volume: 0.72 },
  'ludo-move': { file: 'pop-cat.mp3', volume: 0.75 },
  'ludo-capture': { file: 'vine-boom.mp3', volume: 0.9 },
  'ludo-home': { file: 'taco-bell.mp3', volume: 0.85 },
  'ludo-six': { file: 'heheheha.mp3', volume: 0.86 },
  click: { file: 'card-swap.mp3', volume: 0.65 },
};

export const FUNNY_SOUND_CLIPS: Array<{ id: SoundEffectId; label: string }> = [
  { id: 'tiktok-vine-boom', label: '💀 Vine Boom' },
  { id: 'tiktok-oh-no', label: '😱 Oh No' },
  { id: 'tiktok-emotional', label: '💥 Emotional Damage' },
  { id: 'tiktok-robert-weide', label: '🎺 Robert B. Weide' },
  { id: 'tiktok-side-eye', label: '👀 Bombastic Side Eye' },
  { id: 'tiktok-why-running', label: '🏃 Why Running?' },
  { id: 'tiktok-heheheha', label: '😂 Heheheha' },
  { id: 'tiktok-risitas', label: '🤣 Risitas Laugh' },
  { id: 'tiktok-bruh', label: '😤 Bruh' },
  { id: 'tiktok-rizz', label: '😎 Rizz' },
  { id: 'tiktok-nani', label: '⚡ NANI?!' },
  { id: 'tiktok-dog-doin', label: '🐶 What The Dog Doin' },
  { id: 'tiktok-wait-minute', label: '🤨 Wait A Minute' },
  { id: 'tiktok-siuuu', label: '🐐 SIUUU!' },
  { id: 'tiktok-coffin', label: '⚰️ Coffin Dance' },
  { id: 'tiktok-fart', label: '💨 Fart Reverb' },
  { id: 'tiktok-fail', label: '📉 Boo-Womp Fail' },
  { id: 'tiktok-taco-bell', label: '🔔 Taco Bell' },
  { id: 'tiktok-metal-pipe', label: '🪴 Metal Pipe' },
  { id: 'tiktok-violin', label: '🎻 Sad Violin' },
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

    // Immediate HTMLAudio playback while caching decoded WebAudio buffer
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
    if (!clip) return;
    this.playMp3Clip(clip.file, clip.volume ?? 0.85);
  }
}

export const soundFx = new SoundEffectsManager();
