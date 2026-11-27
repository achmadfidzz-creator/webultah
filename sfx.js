/* =========================================================
   SFX — efek suara singkat.
   - Suara sederhana dibuat langsung dengan Web Audio API (tanpa file).
   - Suara realistis diambil dari file di CONFIG.efekSuara.file.
     Kalau file belum ada, suara tersebut diam saja (tidak error).
   - File juga boleh menggantikan suara sintetis: cukup isi path
     dengan nama yang sama (mis. "pop": "assets/sfx/pop.mp3").
   ========================================================= */
window.SFX = (() => {
  "use strict";
  const cfg = (window.CONFIG && window.CONFIG.efekSuara) || {};
  const VOL = typeof cfg.volume === "number" ? cfg.volume : 0.3;
  let ctx = null, master = null, noiseBuf = null;
  let enabled = cfg.aktif !== false;   // diatur oleh tombol speaker
  let suppressed = false;              // diam sementara (mis. saat video diputar)

  /* ---------- File audio ---------- */
  const files = {};
  Object.entries(cfg.file || {}).forEach(([key, src]) => {
    if (!src) return;
    const el = new Audio();
    el.preload = "auto";
    const entry = { el, ok: true };
    el.addEventListener("error", () => { entry.ok = false; });
    el.src = src;
    files[key] = entry;
  });
  function playFile(key, rel = 1) {
    const f = files[key];
    if (!f || !f.ok) return false;
    const a = f.el.cloneNode();
    a.volume = Math.min(1, VOL * 1.4 * rel);
    const p = a.play();
    if (p && p.catch) p.catch(() => {});
    return true;
  }

  /* ---------- Web Audio dasar ---------- */
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = VOL;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  const canPlay = () => enabled && !suppressed;

  function envelope(g, t, peak, attack, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function tone(freq, dur, o = {}) {
    if (!ensure()) return;
    const t = ctx.currentTime + (o.delay || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(o.freqEnd, t + dur);
    envelope(g, t, o.gain ?? 0.5, o.attack ?? 0.005, dur);
    let node = osc;
    if (o.lowpass) {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass"; f.frequency.value = o.lowpass;
      osc.connect(f); node = f;
    }
    node.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  function noise(dur, o = {}) {
    if (!ensure()) return;
    const t = ctx.currentTime + (o.delay || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.filter || "bandpass";
    f.frequency.setValueAtTime(o.freq || 1000, t);
    if (o.freqEnd) f.frequency.exponentialRampToValueAtTime(o.freqEnd, t + dur);
    f.Q.value = o.q ?? 1;
    const g = ctx.createGain();
    envelope(g, t, o.gain ?? 0.4, o.attack ?? 0.003, dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }

  /* ---------- Suara sintetis ---------- */
  const synth = {
    // bip countdown film jadul
    beep: () => tone(1000, 0.2, { gain: 0.35 }),
    beepAkhir: () => { tone(1000, 0.55, { gain: 0.4 }); tone(2000, 0.55, { gain: 0.08 }); },
    // satu letupan popcorn
    pop: (delay = 0) => {
      tone(500 + Math.random() * 400, 0.07, { type: "triangle", freqEnd: 110, gain: 0.55, delay });
      noise(0.025, { filter: "highpass", freq: 2200, gain: 0.25, delay });
    },
    // rentetan letupan saat ember diketuk
    popcorn: () => { for (let i = 0; i < 16; i++) synth.pop(Math.random() * 0.9); },
    // jawaban kuis
    benar: () => {
      tone(1046.5, 0.35, { type: "triangle", gain: 0.35 });
      tone(1568, 0.6, { type: "triangle", gain: 0.35, delay: 0.12 });
    },
    salah: () => tone(160, 0.4, { type: "sawtooth", freqEnd: 105, gain: 0.22, lowpass: 900 }),
    // tiupan "fuuh"
    tiup: () => noise(0.95, { filter: "bandpass", freq: 500, freqEnd: 1300, q: 0.7, gain: 0.55, attack: 0.15 }),
    // cadangan bila file clapperboard belum ada
    clapper: () => {
      noise(0.05, { filter: "highpass", freq: 1500, gain: 0.9 });
      tone(190, 0.09, { type: "square", freqEnd: 70, gain: 0.15, lowpass: 1200 });
    }
  };

  /* ---------- Proyektor (loop selama countdown) ---------- */
  let projTimer = null, projHum = null;
  function startProjector() {
    if (!canPlay() || projTimer || !ensure()) return;
    let n = 0;
    projTimer = setInterval(() => {
      if (!canPlay()) return;
      const accent = n++ % 4 === 0;
      noise(0.022, { filter: "bandpass", freq: 2300 + Math.random() * 900, q: 2.5, gain: accent ? 0.22 : 0.12 });
    }, 62);
    const t = ctx.currentTime;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = "triangle"; osc.frequency.value = 58;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.4);
    osc.connect(g); g.connect(master); osc.start(t);
    projHum = { osc, g };
  }
  function stopProjector() {
    clearInterval(projTimer); projTimer = null;
    if (projHum && ctx) {
      const t = ctx.currentTime;
      projHum.g.gain.cancelScheduledValues(t);
      projHum.g.gain.setValueAtTime(projHum.g.gain.value, t);
      projHum.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      projHum.osc.stop(t + 0.35);
      projHum = null;
    }
  }

  /* ---------- API ---------- */
  return {
    /** Panggil dari interaksi pertama user (aturan autoplay browser). */
    unlock() { ensure(); },
    /** File (kalau ada) diutamakan, lalu suara sintetis, kalau tidak ada keduanya: diam. */
    play(name) {
      if (!canPlay()) return;
      if (playFile(name)) return;
      if (synth[name]) synth[name]();
    },
    startProjector,
    stopProjector,
    setEnabled(v) { enabled = !!v; if (!enabled) stopProjector(); },
    setSuppressed(v) { suppressed = !!v; if (suppressed) stopProjector(); }
  };
})();
