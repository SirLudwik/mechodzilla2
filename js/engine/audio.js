// ----------------------------------------------------------------------------
//  Audio: w pełni syntezowane przez WebAudio — zero plików dźwiękowych.
//  Ten sam zapas brzmień co w wersji oryginalnej, opakowany w klasę.
// ----------------------------------------------------------------------------

export class Sound {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.laser = null;   // { osc, gain, filter }
  }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled) this.setLaser(false);
    else this.ensure();
    return this.enabled;
  }

  /** Ciągły szum lasera — włączany i wyłączany, nie odtwarzany od nowa. */
  setLaser(on) {
    const ac = this.ensure();
    if (!ac) return;

    if (!on) {
      if (this.laser) {
        const { osc, gain } = this.laser;
        const now = ac.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.stop(now + 0.1);
        this.laser = null;
      }
      return;
    }
    if (this.laser) return;

    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const filter = ac.createBiquadFilter();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, ac.currentTime);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1250, ac.currentTime);
    filter.Q.setValueAtTime(2.4, ac.currentTime);
    gain.gain.setValueAtTime(0.001, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.085, ac.currentTime + 0.06);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    this.laser = { osc, gain, filter };
  }

  boom(scale = 1) {
    const ac = this.ensure();
    if (!ac) return;
    const dur = 0.45 * scale;
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900 * scale, ac.currentTime);
    filter.frequency.exponentialRampToValueAtTime(120, ac.currentTime + dur);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.22, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start();
  }

  roar(mega = false) {
    const ac = this.ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(mega ? 150 : 110, now);
    osc.frequency.exponentialRampToValueAtTime(mega ? 34 : 46, now + (mega ? 0.9 : 0.6));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(mega ? 0.3 : 0.19, now + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (mega ? 0.95 : 0.65));
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + (mega ? 1 : 0.7));
  }

  pickup() {
    const ac = this.ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.22);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  nextMap() {
    const ac = this.ensure();
    if (!ac) return;
    [330, 440, 554, 660].forEach((f, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const t = ac.currentTime + i * 0.09;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  shot() {
    const ac = this.ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.08);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }
}
