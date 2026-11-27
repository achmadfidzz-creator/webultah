/* =========================================================
   A BIRTHDAY PRODUCTION — main.js
   State machine sederhana: setiap scene = <section data-scene>.
   ========================================================= */
(() => {
  "use strict";

  const C = window.CONFIG || {};
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------------- Storage (aman) ---------------- */
  const STORE_KEY = "abp-progress-v1";
  const store = {
    load() {
      try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; }
    },
    save(data) {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch { /* abaikan */ }
    },
    clear() {
      try { localStorage.removeItem(STORE_KEY); } catch { /* abaikan */ }
    }
  };
  let progress = Object.assign({ visited: [], unlockSeen: false }, store.load());
  const THEATERS = ["t1", "t2", "t3", "t4", "t5"];
  const allDone = () => THEATERS.every((t) => progress.visited.includes(t));

  /* ---------------- Bind teks dari config ---------------- */
  const binds = Object.assign({}, C, {
    namaUpper: String(C.nama || "").toUpperCase(),
    sutradara: String(C.sutradara || "AKU").toUpperCase()
  });
  $$("[data-bind]").forEach((el) => {
    const v = binds[el.dataset.bind];
    if (v !== undefined) el.textContent = v;
  });
  document.title = `Happy Birthday ${C.nama || ""} — A Birthday Production`;

  /* ---------------- Toast ---------------- */
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
  }

  /* ---------------- Musik ---------------- */
  const bgm = $("#bgm");
  const musicBtn = $("#musicBtn");
  let musicWanted = false;   // user ingin musik menyala
  let musicBroken = false;
  bgm.volume = 0.4;
  if (C.musik) bgm.src = C.musik;
  bgm.addEventListener("error", () => { musicBroken = true; updateMusicBtn(); });

  function updateMusicBtn() {
    const playing = !bgm.paused && !musicBroken;
    musicBtn.classList.toggle("off", !musicWanted);
    musicBtn.classList.toggle("playing", playing);
  }
  function playMusic() {
    musicWanted = true;
    SFX.setEnabled(true);
    if (musicBroken) { updateMusicBtn(); return; }
    const p = bgm.play();
    if (p && p.catch) p.catch(() => { /* file belum ada / diblokir */ }).finally(updateMusicBtn);
    updateMusicBtn();
  }
  function pauseMusic(byUser) {
    if (byUser) { musicWanted = false; SFX.setEnabled(false); }
    bgm.pause();
    updateMusicBtn();
  }
  bgm.addEventListener("play", updateMusicBtn);
  bgm.addEventListener("pause", updateMusicBtn);
  musicBtn.addEventListener("click", () => {
    SFX.unlock();
    if (musicWanted) { pauseMusic(true); toast("Suara dimatikan 🔇"); return; }
    playMusic();
    toast(musicBroken ? "File musik belum ada, efek suara tetap menyala" : "Suara dinyalakan 🔊");
  });
  updateMusicBtn();

  /* ---------------- Scene machine ---------------- */
  const lobbyBtn = $("#lobbyBtn");
  let current = null;
  const enterHooks = {};
  const leaveHooks = {};

  function show(name) {
    if (name === current) return;
    const prev = current;
    if (prev && leaveHooks[prev]) leaveHooks[prev]();
    // Finale hanya bisa dibuka kalau kelima teater sudah dilihat
    if (name === "finale" && !allDone()) name = "lobby";
    // Teater dianggap selesai setelah dibuka lalu ditinggalkan
    if (prev && THEATERS.includes(prev) && prev !== name) markVisited(prev);
    $$(".scene").forEach((s) => s.classList.toggle("active", s.dataset.scene === name));
    current = name;
    lobbyBtn.classList.toggle("show", THEATERS.includes(name));
    if (enterHooks[name]) enterHooks[name](prev);
    const sec = $(`[data-scene="${name}"]`);
    if (sec) sec.scrollTop = 0;
  }
  lobbyBtn.addEventListener("click", () => show("lobby"));

  /* =========================================================
     SCENE 0 — TIKET
     ========================================================= */
  const ticket = $("#ticket");
  enterHooks.ticket = () => {
    ticket.classList.remove("torn");
  };
  ticket.addEventListener("click", async () => {
    if (ticket.classList.contains("torn")) return;
    ticket.classList.add("torn");
    SFX.unlock();
    SFX.play("sobekTiket");
    resetProgress();
    playMusic();
    await wait(1250);
    show("countdown");
  });

  /* =========================================================
     SCENE 1 — COUNTDOWN
     ========================================================= */
  const leader = $(".leader");
  const leaderNum = $("#leaderNum");
  const flash = $("#flash");
  const leaderTxt = $(".leader-txt");
  const TICK = 1400; // durasi tiap angka (ms)
  leader.style.setProperty("--tick", TICK / 1000 + "s");
  let countdownRun = 0;
  enterHooks.countdown = async () => {
    const run = ++countdownRun;
    flash.classList.remove("go");
    leader.classList.remove("on", "sweeping");
    leaderTxt.classList.remove("on");
    leaderNum.className = "leader-num";
    await wait(300);
    leader.classList.add("on");
    leaderTxt.classList.add("on");
    SFX.startProjector();
    await wait(900);
    for (const n of [3, 2, 1]) {
      if (run !== countdownRun) return;
      leaderNum.textContent = n;
      leaderNum.className = "leader-num";
      leader.classList.remove("sweeping");
      void leader.offsetWidth; // restart animasi
      leaderNum.classList.add("pop");
      leader.classList.add("sweeping");
      SFX.play(n === 1 ? "beepAkhir" : "beep");
      await wait(TICK - 300);
      if (run !== countdownRun) return;
      if (n !== 1) { leaderNum.classList.remove("pop"); leaderNum.classList.add("out"); }
      await wait(300);
    }
    if (run !== countdownRun) return;
    flash.classList.add("go");
    SFX.stopProjector();
    await wait(550);
    if (run === countdownRun) show("opening");
  };

  /* =========================================================
     SCENE 2 — OPENING
     ========================================================= */
  const opening = $("#scene-opening");
  enterHooks.opening = () => {
    opening.classList.remove("play");
    void opening.offsetWidth;
    requestAnimationFrame(() => opening.classList.add("play"));
    clearTimeout(curtainSfx);
    curtainSfx = setTimeout(() => { if (current === "opening") SFX.play("tirai"); }, 700); // tirai mulai bergerak
  };
  let curtainSfx;
  leaveHooks.countdown = () => SFX.stopProjector();
  leaveHooks.opening = () => clearTimeout(curtainSfx);
  // Lanjut ke lobby HANYA saat tombol "Masuk ke Bioskop" ditekan
  $("#enterBtn").addEventListener("click", () => { if (current === "opening") show("lobby"); });

  /* =========================================================
     SCENE 3 — LOBBY
     ========================================================= */
  const CARDS = [
    { id: "t1", label: "TEATER 1", icon: "🎞️", title: "KENANGAN", sub: "Reel foto", color: "--card-brown" },
    { id: "t2", label: "TEATER 2", icon: "🍿", title: "PESAN", sub: "Popcorn & surat", color: "--card-red" },
    { id: "t3", label: "TEATER 3", icon: "🎂", title: "KUE", sub: "Tiup lilin", color: "--card-blue" },
    { id: "t4", label: "TEATER 4", icon: "🎧", title: "SOUNDTRACK", sub: "Lagu kita", color: "--card-teal" },
    { id: "t5", label: "TEATER 5", icon: "⭐", title: "KUIS", sub: "Seberapa kenal", color: "--card-yellow" },
    { id: "finale", label: "FINALE", icon: "🔒", title: "", sub: "Buka semua teater dulu", color: "--card-locked" }
  ];
  const theatersEl = $("#theaters");
  CARDS.forEach((c, i) => {
    const b = document.createElement("button");
    b.className = "th-card";
    b.dataset.id = c.id;
    b.style.setProperty("--c", `var(${c.color})`);
    b.style.setProperty("--i", i);
    b.style.setProperty("--tilt", `${(Math.random() * 3 - 1.5).toFixed(2)}deg`);
    b.innerHTML = `
      <span class="th-label">${c.label}</span>
      <span class="th-icon" aria-hidden="true">${c.icon}</span>
      <span class="th-title">${c.title}</span>
      <span class="th-subt">${c.sub}</span>
      <span class="badge" aria-hidden="true">✓</span>
      <span class="th-shine" aria-hidden="true"></span>`;
    b.setAttribute("aria-label", `${c.label} ${c.title} — ${c.sub}`);
    b.addEventListener("click", () => {
      if (c.id === "finale") {
        if (!allDone()) {
          const left = THEATERS.filter((t) => !progress.visited.includes(t)).length;
          toast(`Masih ada ${left} teater lagi sebelum Finale 🎬`);
          b.animate([{ transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "none" }], { duration: 250, iterations: 2 });
          return;
        }
        show("finale");
        return;
      }
      show(c.id);
    });
    theatersEl.appendChild(b);
  });

  // bohlam marquee
  $$(".bulbs").forEach((row) => {
    row.innerHTML = "<i></i>".repeat(18);
    [...row.children].forEach((b, i) => {
      b.style.setProperty("--b", i);
      b.style.setProperty("--ph", (i % 3) * 0.4 + "s");
    });
  });

  function renderLobby() {
    $$(".th-card", theatersEl).forEach((card) => {
      const id = card.dataset.id;
      if (id === "finale") {
        const open = allDone();
        card.classList.toggle("locked", !open);
        card.classList.toggle("finale-open", open);
        card.querySelector(".th-icon").textContent = open ? "🎬" : "🔒";
        card.querySelector(".th-title").textContent = open ? "FINALE" : "";
        card.querySelector(".th-subt").textContent = open ? "Pemutaran terakhir" : "Buka semua teater dulu";
        card.setAttribute("aria-label", open ? "Finale — pemutaran terakhir" : "Finale terkunci — buka semua teater dulu");
      } else {
        card.classList.toggle("done", progress.visited.includes(id));
      }
    });
  }

  enterHooks.lobby = () => {
    renderLobby();
    const fin = $('.th-card[data-id="finale"]');
    if (allDone() && !progress.unlockSeen) {
      // tampilkan animasi unlock sekali
      fin.classList.add("locked");
      fin.querySelector(".th-icon").textContent = "🔒";
      setTimeout(() => {
        SFX.play("clapper");
        // Web Animations API supaya tidak bentrok dengan animasi CSS kartu
        fin.animate([
          { transform: "none", boxShadow: "0 0 0 transparent" },
          { transform: "translateX(-4px) rotate(-2deg)", offset: .1 },
          { transform: "translateX(4px) rotate(2deg)", offset: .2 },
          { transform: "translateX(-4px) rotate(-2deg)", offset: .3 },
          { transform: "translateX(4px) rotate(2deg)", offset: .4 },
          { transform: "translateX(-3px) rotate(-1deg)", offset: .5 },
          { transform: "scale(1.06)", boxShadow: "0 0 40px #e8c46a, 0 0 80px rgba(232,196,106,.45)", offset: .7 },
          { transform: "none", boxShadow: "0 0 22px rgba(232,196,106,.45)" }
        ], { duration: 1000, easing: "ease-out" });
        setTimeout(() => {
          renderLobby();
          toast("Finale terbuka! 🎬");
        }, 480);
      }, 2400);
      progress.unlockSeen = true;
      store.save(progress);
    }
  };

  function markVisited(id) {
    if (!progress.visited.includes(id)) {
      progress.visited.push(id);
      store.save(progress);
    }
  }

  /* =========================================================
     TEATER 1 — REEL KENANGAN
     ========================================================= */
  const reel = $("#reel");
  const reelTrack = $("#reelTrack");
  const photos = Array.isArray(C.foto) ? C.foto : [];
  photos.forEach((p, i) => {
    const f = document.createElement("button");
    f.className = "frame";
    f.innerHTML = `<span class="frame-img"><img src="${p.src}" alt="${p.caption || ""}" loading="lazy" draggable="false" /></span>
                   <span class="frame-cap">${p.caption || ""}</span>`;
    f.addEventListener("click", (e) => {
      if (reel.dataset.dragged === "1") { e.preventDefault(); return; }
      openLightbox(i);
    });
    reelTrack.appendChild(f);
  });

  // drag-to-scroll (mouse). Sentuh pakai scroll native.
  (() => {
    let down = false, startX = 0, startScroll = 0, moved = 0;
    reel.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return;
      down = true; moved = 0; startX = e.clientX; startScroll = reel.scrollLeft;
      reel.dataset.dragged = "0";
    });
    window.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      if (moved > 5) { reel.classList.add("dragging"); reel.dataset.dragged = "1"; }
      reel.scrollLeft = startScroll - dx;
    });
    window.addEventListener("pointerup", () => {
      if (!down) return;
      down = false;
      reel.classList.remove("dragging");
      setTimeout(() => { reel.dataset.dragged = "0"; }, 0);
    });
  })();
  const step = () => (reelTrack.querySelector(".frame")?.offsetWidth || 180) + 14;
  $("#reelPrev").addEventListener("click", () => reel.scrollBy({ left: -step() * 2, behavior: reduceMotion ? "auto" : "smooth" }));
  $("#reelNext").addEventListener("click", () => reel.scrollBy({ left: step() * 2, behavior: reduceMotion ? "auto" : "smooth" }));
  enterHooks.t1 = () => { reel.scrollLeft = 0; };

  // Lightbox
  const lb = $("#lightbox"), lbImg = $("#lbImg"), lbCap = $("#lbCap");
  let lbIndex = 0;
  function openLightbox(i) {
    lbIndex = i;
    const p = photos[i];
    lbImg.src = p.src; lbImg.alt = p.caption || "";
    lbCap.textContent = p.caption || "";
    lb.classList.add("open");
    $("#lbClose").focus();
  }
  function closeLightbox() { lb.classList.remove("open"); }
  $("#lbClose").addEventListener("click", closeLightbox);
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLightbox(); });
  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowRight") openLightbox((lbIndex + 1) % photos.length);
    if (e.key === "ArrowLeft") openLightbox((lbIndex - 1 + photos.length) % photos.length);
  });

  /* =========================================================
     TEATER 2 — POPCORN & PESAN
     ========================================================= */
  const popcorn = $("#popcorn");
  const popParticles = $("#popParticles");
  const accordion = $("#accordion");
  const popHint = $("#popHint");
  const messages = Array.isArray(C.pesan) ? C.pesan : [];

  function buildAccordion() {
    accordion.innerHTML = "";
    messages.forEach((m, i) => {
      const item = document.createElement("div");
      item.className = "acc-item";
      item.style.setProperty("--i", i);
      item.innerHTML = `
        <button class="acc-head" aria-expanded="false"><span>${m.judul}</span><span class="arrow" aria-hidden="true">▾</span></button>
        <div class="acc-body"><div><p>${m.isi}</p></div></div>`;
      const head = item.querySelector(".acc-head");
      head.addEventListener("click", () => {
        const willOpen = !item.classList.contains("open");
        $$(".acc-item", accordion).forEach((it) => {
          it.classList.remove("open");
          it.querySelector(".acc-head").setAttribute("aria-expanded", "false");
        });
        if (willOpen) {
          item.classList.add("open");
          head.setAttribute("aria-expanded", "true");
        }
      });
      accordion.appendChild(item);
    });
  }

  const popRain = $("#popRain");
  function popcornRain(n) {
    for (let i = 0; i < n; i++) {
      const k = document.createElement("span");
      k.className = "rain-kernel";
      const dur = 2.6 + Math.random() * 2.2;
      const delay = Math.random() * 1.6;
      k.style.left = Math.random() * 100 + "%";
      k.style.setProperty("--dur", dur + "s");
      k.style.setProperty("--delay", delay + "s");
      k.style.setProperty("--drift", Math.round(Math.random() * 120 - 60) + "px");
      k.style.setProperty("--rot", Math.round(Math.random() * 720 - 360) + "deg");
      k.style.setProperty("--s", (0.8 + Math.random() * 0.9).toFixed(2));
      popRain.appendChild(k);
      setTimeout(() => k.remove(), (dur + delay) * 1000 + 100);
    }
  }
  leaveHooks.t2 = () => { popRain.innerHTML = ""; };

  popcorn.addEventListener("click", () => {
    SFX.play("popcorn");
    popcorn.classList.remove("shake");
    void popcorn.offsetWidth;
    popcorn.classList.add("shake");
    for (let i = 0; i < 34; i++) {
      const k = document.createElement("span");
      k.className = "kernel";
      k.style.setProperty("--dx", `${Math.round(Math.random() * 340 - 170)}px`);
      k.style.setProperty("--dy", `${Math.round(-70 - Math.random() * 130)}px`);
      k.style.animationDelay = `${Math.random() * 180}ms`;
      popParticles.appendChild(k);
      setTimeout(() => k.remove(), 1300);
    }
    popcornRain(40);
    if (!accordion.children.length) {
      setTimeout(buildAccordion, 500);
      popHint.textContent = "Ketuk tiap scene untuk membaca";
      popHint.classList.remove("pulse");
    }
  });
  enterHooks.t2 = () => { /* pertahankan pesan yang sudah terbuka */ };

  /* =========================================================
     TEATER 3 — KUE
     ========================================================= */
  const cake = $("#cake");
  const candlesEl = $("#candles");
  const micBtn = $("#micBtn");
  const micStatus = $("#micStatus");
  const wishEl = $("#wish");
  const cakeHint = $("#cakeHint");
  const nCandles = Math.max(1, Math.min(9, C.jumlahLilin || 5));
  let blown = false;
  let mic = null; // { stream, ctx, raf }

  function buildCandles() {
    candlesEl.innerHTML = "";
    for (let i = 0; i < nCandles; i++) {
      const c = document.createElement("span");
      c.className = "candle";
      c.style.setProperty("--c", i);
      c.style.left = (nCandles === 1 ? 50 : 4 + (92 * i) / (nCandles - 1)) + "%";
      const h = 34 + ((i * 7) % 3) * 4;
      c.style.height = h + "px";
      c.innerHTML = `<span class="flame"></span><span class="smoke"></span><span class="smoke"></span>`;
      candlesEl.appendChild(c);
    }
  }

  function resetCake() {
    blown = false;
    buildCandles();
    wishEl.classList.remove("show");
    wishEl.textContent = "";
    cakeHint.textContent = "Tutup mata, buat permohonan, lalu tiup lilin.";
    micBtn.disabled = false;
    micBtn.textContent = "🌬️ Tiup pakai mikrofon";
    micStatus.textContent = "";
  }

  async function blowOut() {
    if (blown) return;
    blown = true;
    stopMic();
    SFX.play("tiup");
    micBtn.disabled = true;
    micStatus.textContent = "";
    cakeHint.textContent = "Fuuuh… 🌬️";
    const candles = $$(".candle", candlesEl);
    for (const c of candles) {
      c.classList.add("out");
      await wait(170);
    }
    await wait(300);
    SFX.play("terompet");
    fireConfetti();
    wishEl.textContent = C.ucapanKue || "Make a wish… semoga semua yang kamu harapkan jadi kenyataan.";
    requestAnimationFrame(() => wishEl.classList.add("show"));
    cakeHint.textContent = "Permohonanmu sudah dikirim ke semesta ✨";
  }

  cake.addEventListener("click", blowOut);

  micBtn.addEventListener("click", async () => {
    if (blown) return;
    if (mic) { stopMic(); micStatus.textContent = "Mikrofon dimatikan. Ketuk kue untuk meniup."; micBtn.textContent = "🌬️ Tiup pakai mikrofon"; return; }
    if (!navigator.mediaDevices?.getUserMedia) {
      micStatus.textContent = "Mikrofon tidak didukung — ketuk kuenya saja ya.";
      return;
    }
    try {
      micStatus.textContent = "Meminta izin mikrofon…";
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      src.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      mic = { stream, ctx, raf: 0 };
      micBtn.textContent = "⏹ Matikan mikrofon";
      micStatus.textContent = "Sekarang tiup ke arah mikrofon…";
      let loud = 0;
      const tick = () => {
        if (!mic) return;
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
        const rms = Math.sqrt(sum / data.length);
        loud = rms > 0.16 ? loud + 1 : Math.max(0, loud - 1);
        if (loud > 8) { blowOut(); return; }
        mic.raf = requestAnimationFrame(tick);
      };
      tick();
    } catch (err) {
      stopMic();
      micStatus.textContent = "Izin mikrofon ditolak — ketuk kuenya untuk meniup lilin.";
    }
  });

  function stopMic() {
    if (!mic) return;
    cancelAnimationFrame(mic.raf);
    mic.stream.getTracks().forEach((t) => t.stop());
    try { mic.ctx.close(); } catch { /* abaikan */ }
    mic = null;
  }

  // Confetti
  const confettiCanvas = $("#confetti");
  let confettiFn = null;
  function fireConfetti() {
    const colors = ["#c3111c", "#e8c46a", "#ffffff", "#3b6fd1", "#f5ecc8"];
    if (window.confetti && window.confetti.create) {
      confettiFn = confettiFn || window.confetti.create(confettiCanvas, { resize: true, useWorker: true });
      // ledakan besar dari kiri & kanan
      confettiFn({ particleCount: 90, angle: 55, spread: 65, startVelocity: 62, origin: { x: 0, y: 0.8 }, colors });
      confettiFn({ particleCount: 90, angle: 125, spread: 65, startVelocity: 62, origin: { x: 1, y: 0.8 }, colors });
      // lalu hujan confetti dari kedua sisi
      const end = Date.now() + 2500;
      (function frame() {
        confettiFn({ particleCount: 4, angle: 60, spread: 55, startVelocity: 55, origin: { x: 0, y: 0.75 }, colors });
        confettiFn({ particleCount: 4, angle: 120, spread: 55, startVelocity: 55, origin: { x: 1, y: 0.75 }, colors });
        if (Date.now() < end) requestAnimationFrame(frame);
      })();
    } else {
      simpleConfetti(colors);
    }
  }
  // fallback kalau CDN gagal dimuat
  function simpleConfetti(colors) {
    const cv = confettiCanvas, ctx = cv.getContext("2d");
    const W = (cv.width = cv.offsetWidth), H = (cv.height = cv.offsetHeight);
    const parts = Array.from({ length: 160 }, () => ({
      x: Math.random() * W, y: -20 - Math.random() * H * 0.5,
      w: 6 + Math.random() * 6, h: 4 + Math.random() * 4,
      vy: 2 + Math.random() * 3, vx: Math.random() * 2 - 1,
      r: Math.random() * Math.PI, vr: Math.random() * 0.2 - 0.1,
      c: colors[(Math.random() * colors.length) | 0]
    }));
    const t0 = performance.now();
    (function draw(t) {
      ctx.clearRect(0, 0, W, H);
      parts.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      });
      if (t - t0 < 4500) requestAnimationFrame(draw); else ctx.clearRect(0, 0, W, H);
    })(t0);
  }

  enterHooks.t3 = () => resetCake();
  leaveHooks.t3 = () => stopMic();

  /* =========================================================
     TEATER 4 — SOUNDTRACK
     ========================================================= */
  const video = $("#video");
  const videoFrame = $(".video-frame");
  $("#videoPath").textContent = C.video || "assets/laut.mp4";
  if (C.video) video.src = C.video;
  else videoFrame.classList.add("missing");
  video.addEventListener("error", () => videoFrame.classList.add("missing"));
  let musicWasOn = false;
  video.addEventListener("play", () => {
    SFX.setSuppressed(true);
    musicWasOn = musicWanted && !bgm.paused;
    if (musicWasOn) bgm.pause();
  });
  const resumeAfterVideo = () => {
    SFX.setSuppressed(false); if (musicWasOn && musicWanted) { bgm.play().catch(() => {}); } musicWasOn = false; };
  video.addEventListener("pause", resumeAfterVideo);
  video.addEventListener("ended", resumeAfterVideo);
  leaveHooks.t4 = () => { if (!video.paused) video.pause(); };

  /* =========================================================
     TEATER 5 — KUIS
     ========================================================= */
  const quizEl = $("#quiz");
  const questions = Array.isArray(C.kuis) ? C.kuis : [];
  let qi = 0, score = 0;

  function renderQuestion(first) {
    const q = questions[qi];
    quizEl.classList.add("quiz-anim");
    quizEl.style.setProperty("--base", first ? "0.9s" : "0s");
    quizEl.innerHTML = `
      <div class="quiz-head"><span>Pertanyaan ${qi + 1}/${questions.length}</span><span>Skor ${score}</span></div>
      <p class="quiz-q">${q.q}</p>
      <div class="quiz-opts">${q.options.map((o, i) => `<button class="quiz-opt" style="--o:${i + 1}" data-i="${i}">${o}</button>`).join("")}</div>`;
    $$(".quiz-opt", quizEl).forEach((btn) => btn.addEventListener("click", () => answer(+btn.dataset.i)));
  }

  function answer(i) {
    const q = questions[qi];
    const btns = $$(".quiz-opt", quizEl);
    btns.forEach((b) => (b.disabled = true));
    const correct = i === q.answer;
    if (correct) score++;
    SFX.play(correct ? "benar" : "salah");
    btns.forEach((b, bi) => {
      if (bi === q.answer) b.classList.add("correct");
      else if (bi === i) b.classList.add("wrong");
      else b.classList.add("dim");
    });
    $(".quiz-head span:last-child", quizEl).textContent = `Skor ${score}`;
    const next = document.createElement("button");
    next.className = "quiz-next";
    next.textContent = qi < questions.length - 1 ? "LANJUT" : "LIHAT SKOR";
    next.addEventListener("click", () => {
      qi++;
      if (qi < questions.length) renderQuestion(); else renderEnd();
    });
    quizEl.appendChild(next);
    next.focus({ preventScroll: true });
  }

  function renderEnd() {
    const total = questions.length;
    const tiers = (C.pesanSkor || []).slice().sort((a, b) => b.min - a.min);
    const msg = (tiers.find((t) => score >= t.min) || { teks: "" }).teks;
    quizEl.innerHTML = `
      <div class="quiz-end">
        <p class="mono-label gold">Skor akhir</p>
        <div class="quiz-score">${score}<small>/${total}</small></div>
        <p class="quiz-msg">${msg}</p>
        <div class="row">
          <button class="pill" id="quizRetry">↻ Ulangi</button>
          <button class="pill" id="quizLobby">← Lobby</button>
        </div>
      </div>`;
    $("#quizRetry").addEventListener("click", () => { startQuiz(); quizEl.style.setProperty("--base", "0s"); });
    $("#quizLobby").addEventListener("click", () => show("lobby"));
    if (score === total) fireConfettiOn(quizEl);
  }
  function fireConfettiOn() {
    if (window.confetti) window.confetti({ particleCount: 90, spread: 80, origin: { y: 0.5 }, colors: ["#e8c46a", "#ffffff", "#c3111c"] });
  }
  function startQuiz() {
    qi = 0; score = 0;
    if (questions.length) renderQuestion(true);
    else quizEl.innerHTML = `<p class="quiz-q">Belum ada pertanyaan di config.js</p>`;
  }
  enterHooks.t5 = () => startQuiz();

  /* =========================================================
     FINALE
     ========================================================= */
  const finaleActions = $("#finaleActions");
  let finaleTimer;
  enterHooks.finale = () => {
    const cv = $(".credits-viewport"), cr = $("#credits");
    const fromPx = window.innerHeight - (cv.getBoundingClientRect().top + cr.offsetTop);
    cr.style.setProperty("--roll-from", Math.max(fromPx, 0) + "px");
    finaleActions.classList.remove("show");
    clearTimeout(finaleTimer);
    finaleTimer = setTimeout(() => finaleActions.classList.add("show"), 11500);
  };
  leaveHooks.finale = () => clearTimeout(finaleTimer);

  function resetProgress() {
    store.clear();
    progress = { visited: [], unlockSeen: false };
    renderLobby();
  }
  $("#replayBtn").addEventListener("click", () => {
    resetProgress();
    accordion.innerHTML = "";
    popHint.textContent = "Ketuk popcorn-nya";
    popHint.classList.add("pulse");
    renderLobby();
    show("ticket");
  });
  $("#finaleLobbyBtn").addEventListener("click", () => show("lobby"));
  $("#shareBtn").addEventListener("click", async () => {
    const data = { title: document.title, text: `Happy Birthday ${C.nama || ""}! 🎬🎂`, url: location.href };
    if (navigator.share) {
      try { await navigator.share(data); } catch { /* dibatalkan */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(location.href);
      toast("Link disalin ke clipboard 📋");
    } catch {
      toast("Salin link ini: " + location.href);
    }
  });

  /* ---------------- Start ---------------- */
  // Dev helper: ?dev=1&scene=lobby (atau t1..t5) untuk lompat langsung saat mengedit.
  const qs = new URLSearchParams(location.search);
  const startScene = qs.get("dev") === "1" ? qs.get("scene") : null;
  const valid = ["ticket", "countdown", "opening", "lobby", ...THEATERS, "finale"];
  show(valid.includes(startScene) ? startScene : "ticket");
})();
