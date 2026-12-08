// Master clock for the show.
// With music loaded, time comes from the <audio> element (stays correct even if frames drop).
// Without music, a silent performance.now()-based clock runs, so scenes can be built before audio exists.
//
// Bluetooth speakers play audio late. `latencyMs` delays the visuals by the same amount:
//   showTime = audioTime - latencyMs / 1000

export class MasterClock {
  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'auto';
    this.hasAudio = false;
    this.latencyMs = 0;
    this.playing = false;
    this._silentBase = 0;      // silent clock: media time at _silentStart
    this._silentStart = 0;
    this.audio.addEventListener('ended', () => { this.playing = false; });
    this._lastMedia = -1;      // watchdog: media time seen at _lastMove
    this._lastMove = 0;
    this._lastKick = 0;
    this.recoveries = 0;       // how many times the watchdog restarted the music (shown in the perf label)
  }

  // Watchdog, called once per frame while the show runs. iPad Safari has been seen to stop the music on its own at the
  // s02 → s03 change (the first story clips start loading and decoding there), leaving the show frozen until the
  // operator pressed Play again. If we still mean to play but the element is paused, or its time has not moved for
  // 1.5 s, start it again from where it is (at most once a second; this runs from the original Play's permission).
  tick(now = performance.now()) {
    if (!this.hasAudio || !this.playing || this.audio.ended) { this._lastMedia = -1; return; }
    const m = this.audio.currentTime;
    if (m !== this._lastMedia) { this._lastMedia = m; this._lastMove = now; }
    const stuck = this.audio.paused || now - this._lastMove > 1500;
    if (!stuck || now - this._lastKick < 1000) return;
    this._lastKick = now; this.recoveries++;
    console.warn(`master clock: music stopped at ${m.toFixed(2)} s, restarting`);
    if (!this.audio.paused) this.audio.currentTime = m;      // stalled while "playing": a seek in place re-primes it
    this.audio.play().catch(() => {});
  }

  load(src) {
    this.audio.src = src;
    this.hasAudio = !!src;
    this.seek(0);
  }

  // Raw media time (what the speakers are playing, before latency correction).
  get mediaTime() {
    if (this.hasAudio) return this.audio.currentTime;
    return this.playing ? this._silentBase + (performance.now() - this._silentStart) / 1000 : this._silentBase;
  }

  get showTime() { return this.mediaTime - this.latencyMs / 1000; }

  async play() {
    if (this.hasAudio) {
      try { await this.audio.play(); } catch (e) { console.warn('audio play blocked', e); return; }
    } else {
      this._silentStart = performance.now();
    }
    this.playing = true;
  }

  pause() {
    this.playing = false;               // first, so the watchdog never fights a real pause
    if (this.hasAudio) this.audio.pause();
    else this._silentBase = this.mediaTime;
    this.playing = false;
  }

  // Seek in show time (the latency is added back to get media time).
  seek(showT) {
    const media = Math.max(0, showT + this.latencyMs / 1000);
    if (this.hasAudio) this.audio.currentTime = media;
    this._silentBase = media;
    this._silentStart = performance.now();
  }
}

// Short beep for the sync test (needs a user gesture to create the AudioContext first).
let actx = null;
export function beep() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.25, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.12);
    o.connect(g).connect(actx.destination);
    o.start(); o.stop(actx.currentTime + 0.13);
  } catch { /* no audio available */ }
}
