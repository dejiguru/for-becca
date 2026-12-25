/* ============================================================
   BECCA'S CHRISTMAS GIFT — ONE-SCREEN ANDROID DECK & 3D TREE
   ============================================================ */

(function () {
  const cfg = window.GIFT_CONFIG;
  if (!cfg) return;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // Audio state declared early so goToStep() never hits TDZ ReferenceError!
  const bgAudio = $("#bg-music");
  if (bgAudio) {
    bgAudio.volume = 0.65;
    bgAudio.load();
  }
  let musicOn = true;

  // ---------- Toast ----------
  let toastTimer = null;
  function showToast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2300);
  }

  function checkImage(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(false);
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = src;
    });
  }

  // ---------- Step Deck Controller (One Screen at a Time!) ----------
  const slides = $$(".slide");
  const stepLabels = [
    "Next: Photos →",
    "Our Video →",
    "Next: 3D Tree →",
    "Next: Coupons →",
    "Next: Letter →",
    "Final Gift →",
    "Replay ↺"
  ];
  const stepDotsWrap = $("#step-dots");
  let currentStep = 0;
  let foilInitialized = false;

  slides.forEach((_, idx) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "step-dot";
    dot.setAttribute("aria-label", `Go to screen ${idx + 1}`);
    dot.addEventListener("click", () => goToStep(idx));
    stepDotsWrap.appendChild(dot);
  });

  function goToStep(idx) {
    const clamped = Math.max(0, Math.min(slides.length - 1, idx));
    currentStep = clamped;
    slides.forEach((s, i) => {
      s.classList.toggle("is-active", i === clamped);
      s.classList.toggle("is-past", i < clamped);
      if (i === clamped) s.scrollTop = 0; // ALWAYS start at top of screen!
    });
    // Pause video whenever leaving the special video slide (index 2)
    const specVid = $("#special-video-el");
    const specOverlay = $("#video-play-btn");
    const specIcon = $("#video-play-icon");
    if (specVid && clamped !== 2) {
      specVid.pause();
      if (specOverlay) specOverlay.classList.remove("is-playing");
      if (specIcon) specIcon.textContent = "▶";
    }
    // Pause any videos inside Polaroids when leaving screen 1
    if (clamped !== 1) {
      $$("#polaroid-stage video").forEach((v) => v.pause());
    }
    $$(".step-dot", stepDotsWrap).forEach((d, i) => {
      d.classList.toggle("active", i === clamped);
      d.classList.toggle("done", i < clamped);
    });

    if (clamped === 6 && !foilInitialized) {
      requestAnimationFrame(() => setupFoil());
    }
    if (clamped === 0) {
      window.scrollTo(0, 0);
    }
    // Resume background music when leaving the video slide if music is enabled
    if (clamped !== 2 && musicOn && bgAudio && bgAudio.paused) {
      bgAudio.play().catch(() => {});
    }
  }

  goToStep(0);

  // ---------- Whole-Website Favorite Food Lock ----------
  const siteLock = $("#site-lock");
  const SITE_LOCK_KEY = "becca_xmas_unlocked_v3";
  const lockCfg = cfg.siteLock;

  if (lockCfg && lockCfg.enabled && siteLock) {
    let unlocked = false;
    try { unlocked = localStorage.getItem(SITE_LOCK_KEY) === "1"; } catch {}

    if (unlocked) {
      siteLock.classList.add("is-unlocked");
      goToStep(0);
    } else {
      $("#site-lock-kicker").textContent = lockCfg.kicker || "Merry Christmas";
      $("#site-lock-title").textContent = lockCfg.title || "Before You Open This...";
      $("#site-lock-question").textContent = lockCfg.question || "What is your favorite food?";
      $("#site-lock-hint").textContent = lockCfg.hint || "";
      if (lockCfg.isPlaceholder) $("#site-lock-placeholder-note").classList.remove("hidden");

      const card = $(".site-lock-card", siteLock);
      const fb = $("#site-lock-feedback");
      $("#site-lock-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const raw = $("#site-lock-input").value.trim().toLowerCase().replace(/\s+/g, " ");
        const accepted = (lockCfg.acceptedAnswers || []).map((a) =>
          a.trim().toLowerCase().replace(/\s+/g, " ")
        );
        const ok = accepted.some((ans) => ans && (raw === ans || raw.includes(ans)));
        if (ok) {
          fb.textContent = "";
          if (window.location.hash) history.replaceState(null, "", window.location.pathname);
          siteLock.classList.add("is-unlocked");
          try { localStorage.setItem(SITE_LOCK_KEY, "1"); } catch {}
          // Force Screen 1 (Hero) from the very top and start Christmas song!
          goToStep(0);
          startBgMusic();
          burstSparkles(90);
          showToast(`Merry Christmas, ${cfg.recipientNickname}!`);
        } else {
          fb.textContent = "Nope, try again — you know your favorite food!";
          card.classList.remove("shake");
          void card.offsetWidth;
          card.classList.add("shake");
        }
      });
    }
  } else if (siteLock) {
    siteLock.classList.add("is-unlocked");
  }

  // ---------- Bind Text ----------
  document.title = cfg.pageTitle || `For ${cfg.recipientNickname} — Merry Christmas`;
  $$("[data-bind='nickname']").forEach((el) => (el.textContent = cfg.recipientNickname));
  $("#intro-kicker").textContent = cfg.introKicker;
  $("#hero-name").textContent = cfg.recipientNickname;
  $("#intro-subtitle").textContent = cfg.introSubtitle;
  $("#hero-year").textContent = cfg.year;
  $("#seal-monogram").textContent = (cfg.recipientNickname || "B").charAt(0).toUpperCase();

  checkImage(cfg.heroPhotoSrc).then((ok) => {
    $("#globe-photo").src = ok ? cfg.heroPhotoSrc : cfg.heroPhotoFallback;
  });

  // ---------- Ambient Falling Snow ----------
  const snowCanvas = $("#snow-canvas");
  const snowCtx = snowCanvas.getContext("2d");
  let snowFlakes = [];

  function initSnow() {
    snowCanvas.width = window.innerWidth;
    snowCanvas.height = window.innerHeight;
    const count = Math.min(22, Math.max(14, Math.floor(window.innerWidth / 24)));
    snowFlakes = Array.from({ length: count }, () => ({
      x: Math.random() * snowCanvas.width,
      y: Math.random() * snowCanvas.height,
      r: 1.5 + Math.random() * 2.8,
      vy: 0.45 + Math.random() * 0.9,
      vx: (Math.random() - 0.5) * 0.35,
      wobble: Math.random() * Math.PI * 2,
      alpha: 0.45 + Math.random() * 0.45
    }));
  }
  function drawSnow() {
    snowCtx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
    for (const f of snowFlakes) {
      f.wobble += 0.015;
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.wobble) * 0.25;
      if (f.y > snowCanvas.height + 6) { f.y = -6; f.x = Math.random() * snowCanvas.width; }
      if (f.x > snowCanvas.width + 6) f.x = -6;
      if (f.x < -6) f.x = snowCanvas.width + 6;
      snowCtx.beginPath();
      snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      snowCtx.fillStyle = `rgba(255,255,255,${f.alpha})`;
      snowCtx.fill();
    }
    requestAnimationFrame(drawSnow);
  }
  initSnow();
  drawSnow();
  window.addEventListener("resize", initSnow);

  // ---------- Confetti Sparkle Burst ----------
  const confettiCanvas = $("#confetti-canvas");
  const confettiCtx = confettiCanvas.getContext("2d");
  let particles = [];
  let confettiRunning = false;

  function resizeConfetti() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  resizeConfetti();
  window.addEventListener("resize", resizeConfetti);

  function burstSparkles(count = 65) {
    const colors = ["#c41e3a", "#145a32", "#ffffff", "#e0b33a", "#268a50"];
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.38;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.8 + Math.random() * 7;
      particles.push({
        x: cx, y: cy,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 2.6,
        size: 4 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 1, decay: 0.013 + Math.random() * 0.012,
        rot: Math.random() * Math.PI
      });
    }
    if (!confettiRunning) { confettiRunning = true; tickConfetti(); }
  }
  function tickConfetti() {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    particles = particles.filter((p) => p.life > 0);
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.16; p.vx *= 0.985; p.rot += 0.09; p.life -= p.decay;
      confettiCtx.save();
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate(p.rot);
      confettiCtx.globalAlpha = Math.max(0, p.life);
      confettiCtx.fillStyle = p.color;
      confettiCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      confettiCtx.restore();
    }
    if (particles.length > 0) requestAnimationFrame(tickConfetti);
    else { confettiRunning = false; confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height); }
  }

  // Click Sparkles Everywhere
  document.addEventListener("pointerdown", (e) => {
    if (e.target.closest("#scratch-canvas, #tree-3d-canvas")) return;
    const colors = ["#c41e3a", "#145a32", "#eab32a", "#df2946"];
    for (let i = 0; i < 6; i++) {
      const s = document.createElement("span");
      s.className = "click-sparkle";
      const ang = (Math.PI * 2 * i) / 6 + Math.random() * 0.4;
      const dist = 22 + Math.random() * 26;
      s.style.left = `${e.clientX}px`;
      s.style.top = `${e.clientY}px`;
      s.style.background = colors[i % colors.length];
      s.style.setProperty("--dx", `${Math.cos(ang) * dist}px`);
      s.style.setProperty("--dy", `${Math.sin(ang) * dist}px`);
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 720);
    }
  });

  // ---------- Interactive Snow Globe ----------
  const snowGlobe = $("#snow-globe");
  const globeCanvas = $("#globe-snow-canvas");
  const globeCtx = globeCanvas.getContext("2d");
  const globeHint = $("#globe-hint");
  let globeTurb = 0;
  globeCanvas.width = 240;
  globeCanvas.height = 240;
  const globeFlakes = Array.from({ length: 24 }, () => ({
    x: Math.random() * 240, y: Math.random() * 240,
    r: 1.4 + Math.random() * 2.2, vy: 0.55 + Math.random() * 1.0, vx: (Math.random() - 0.5) * 0.5
  }));
  function animateGlobe() {
    if (currentStep === 0) {
      globeCtx.clearRect(0, 0, 240, 240);
      globeTurb *= 0.94;
      globeCtx.fillStyle = "rgba(255,255,255,0.9)";
      for (const f of globeFlakes) {
        f.y += f.vy + (Math.random() - 0.5) * globeTurb;
        f.x += f.vx + Math.sin(f.y * 0.05) * (0.35 + globeTurb * 0.25);
        if (f.y > 240) f.y = -4;
        if (f.y < -6) f.y = 240;
        if (f.x > 244) f.x = -4;
        if (f.x < -4) f.x = 244;
        globeCtx.beginPath();
        globeCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        globeCtx.fill();
      }
    }
    requestAnimationFrame(animateGlobe);
  }
  animateGlobe();

  let globeClearedOnce = false;
  function shakeGlobe() {
    globeTurb = 8.5;
    snowGlobe.classList.remove("shaking");
    void snowGlobe.offsetWidth;
    snowGlobe.classList.add("shaking", "cleared");
    if (navigator.vibrate) navigator.vibrate(50);
    if (!globeClearedOnce) {
      globeClearedOnce = true;
      globeHint.textContent = "Opening your photos...";
      playChime();
      burstSparkles(34);
      setTimeout(() => {
        if (currentStep === 0) goToStep(1);
      }, 1500);
    } else {
      playChime();
      burstSparkles(28);
      goToStep(1);
    }
  }
  snowGlobe.addEventListener("click", shakeGlobe);

  // ---------- Real Android Phone Shake Detection ----------
  let lastShakeAt = 0;
  let lastAcc = { x: 0, y: 0, z: 0 };
  function onPhoneShake() {
    if (!siteLock.classList.contains("is-unlocked")) return;
    if (navigator.vibrate) navigator.vibrate(60);
    if (currentStep === 0) {
      shakeGlobe();
    } else if (currentStep === 1) {
      // Surprise random Polaroid on shake!
      const next = (pIdx + 1 + Math.floor(Math.random() * Math.max(1, memories.length - 1))) % memories.length;
      showPolaroid(next);
      burstSparkles(22);
      showToast("Shuffled to a surprise photo!");
    } else if (currentStep === 2) {
      burstSparkles(45);
      showToast("Sending you love!");
    } else if (currentStep === 3) {
      // Spin the 3D tree faster on shake!
      spinVel = 0.24;
      burstSparkles(30);
    } else if (currentStep < slides.length - 1) {
      goToStep(currentStep + 1);
      burstSparkles(36);
    }
  }

  if (window.DeviceMotionEvent) {
    window.addEventListener("devicemotion", (e) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x === null) return;
      const delta = Math.abs(a.x - lastAcc.x) + Math.abs(a.y - lastAcc.y) + Math.abs(a.z - lastAcc.z);
      lastAcc = { x: a.x, y: a.y, z: a.z };
      const now = Date.now();
      if (delta > 26 && now - lastShakeAt > 1100) {
        lastShakeAt = now;
        onPhoneShake();
      }
    });
  }

  // ---------- Real Christmas Song (ON by default!) ----------
  const musicBtn = $("#music-toggle");
  const musicLabel = $(".music-label", musicBtn);

  function updateMusicUI() {
    musicBtn.classList.toggle("playing", musicOn);
    musicBtn.setAttribute("aria-pressed", String(musicOn));
    musicLabel.textContent = musicOn ? "On" : "Off";
  }

  function startBgMusic() {
    if (!musicOn || !bgAudio || currentStep === 2) return;
    if (!bgAudio.paused) return;
    const p = bgAudio.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {});
    }
  }

  function playChime() {}

  updateMusicUI();
  startBgMusic();

  // Keep retrying on every user gesture until browser unlocks audio playback!
  ["click", "touchstart", "keydown"].forEach((evt) => {
    document.addEventListener(evt, (e) => {
      if (e.target && e.target.closest && e.target.closest("#music-toggle")) return;
      if (musicOn && bgAudio && bgAudio.paused && currentStep !== 2) {
        startBgMusic();
      }
    }, { passive: true });
  });

  musicBtn.addEventListener("click", () => {
    musicOn = !musicOn;
    updateMusicUI();
    if (musicOn) {
      if (bgAudio) {
        bgAudio.play().then(() => {
          showToast("Christmas music ON");
        }).catch(() => {
          showToast("Tap anywhere once to start music");
        });
      }
    } else {
      if (bgAudio) bgAudio.pause();
      showToast("Music paused");
    }
  });

  // ---------- Polaroid Single-Card Carousel (Mobile-Optimized) ----------
  const pStage = $("#polaroid-stage");
  const pCounter = $("#pol-counter");
  const memories = cfg.memories || [];
  let pIdx = 0;
  const pSlots = [];

  function showPolaroid(i) {
    pIdx = (i + memories.length) % memories.length;
    pSlots.forEach((slot, idx) => {
      const isActive = idx === pIdx;
      slot.classList.toggle("active", isActive);
      const vid = $("video", slot);
      if (vid && !isActive) vid.pause();
    });
    pCounter.textContent = `Photo ${pIdx + 1} of ${memories.length}`;
  }

  memories.forEach(async (item, idx) => {
    const slot = document.createElement("div");
    slot.className = `polaroid-slot${idx === 0 ? " active" : ""}`;
    const card = document.createElement("div");
    card.className = "polaroid-card";
    card.style.setProperty("--tilt", `${item.tilt || 0}deg`);
    let src = item.src;
    if (item.type === "image" && item.fallbackSrc) {
      const ok = await checkImage(item.src);
      if (!ok) src = item.fallbackSrc;
    }
    const mediaHtml =
      item.type === "video"
        ? `<video class="polaroid-media" src="${src}" poster="${item.poster || ""}" playsinline muted loop preload="metadata"></video><span class="video-badge">▶ Video</span>`
        : `<img class="polaroid-media" src="${src}" alt="${item.frontTitle}" decoding="async" />`;

    card.innerHTML = `
      <div class="polaroid-face polaroid-front">
        <div class="polaroid-media-wrap">
          ${mediaHtml}
          <div class="develop-overlay"><span class="develop-chip">Tap to Reveal</span></div>
        </div>
        <div class="polaroid-meta">
          <h3 class="polaroid-title">${item.frontTitle}</h3>
          <span class="polaroid-date">${item.dateLabel}</span>
        </div>
        <p class="polaroid-subhint">Tap to reveal · tap again to flip</p>
      </div>
      <div class="polaroid-face polaroid-back">
        <span class="back-kicker">Note for ${cfg.recipientNickname}</span>
        <p class="back-note">"${item.backNote}"</p>
        <div class="back-footer"><span>${item.dateLabel}</span><span>Tap to flip back ↺</span></div>
      </div>
    `;
    const videoEl = $("video", card);
    const subhint = $(".polaroid-subhint", card);
    card.addEventListener("click", () => {
      if (!card.classList.contains("is-developed")) {
        card.classList.add("is-developed");
        if (videoEl) videoEl.play().catch(() => {});
        subhint.textContent = "Tap again to read the note ↻";
        playChime();
      } else {
        card.classList.toggle("is-flipped");
      }
    });
    slot.appendChild(card);
    pStage.appendChild(slot);
    pSlots.push(slot);
  });

  pCounter.textContent = `Photo 1 of ${memories.length}`;

  // Thumb swipe (Android) AND mouse drag (PC/DevTools) for Polaroids!
  let polDragStartX = 0;
  let polDragging = false;
  let polDidSwipe = false;

  pStage.addEventListener("pointerdown", (e) => {
    polDragging = true;
    polDidSwipe = false;
    polDragStartX = e.clientX;
  });

  pStage.addEventListener("pointerup", (e) => {
    if (!polDragging) return;
    polDragging = false;
    const dx = e.clientX - polDragStartX;
    if (Math.abs(dx) > 36) {
      polDidSwipe = true;
      if (dx < 0) {
        if (pIdx >= memories.length - 1) {
          burstSparkles(24);
          goToStep(2); // Past last photo → Our Only Video Together!
        } else {
          showPolaroid(pIdx + 1);
        }
      } else if (pIdx > 0) {
        showPolaroid(pIdx - 1);
      }
      // Clear flag right after current click cycle
      setTimeout(() => { polDidSwipe = false; }, 120);
    }
  });

  // Prevent swipe drag from triggering accidental tap-to-flip
  pStage.addEventListener("click", (e) => {
    if (polDidSwipe) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);

  // Keyboard arrow navigation (helpful when previewing on desktop)
  document.addEventListener("keydown", (e) => {
    if (!siteLock.classList.contains("is-unlocked")) return;
    if (e.target.tagName === "INPUT") return;
    if (e.key === "ArrowRight") goToStep(currentStep + 1);
    if (e.key === "ArrowLeft") goToStep(currentStep - 1);
  });

  // Global horizontal swipe navigation across ALL 7 screens (like Stories!)
  // Skips drags inside the 3D tree, scratch foil, Polaroid stack, or text inputs.
  let globalTouchX = 0;
  let globalTouchY = 0;
  let globalTouchBlocked = false;
  document.addEventListener("touchstart", (e) => {
    if (!siteLock.classList.contains("is-unlocked")) {
      globalTouchBlocked = true;
      return;
    }
    const target = e.target;
    globalTouchBlocked = Boolean(
      target && target.closest &&
      target.closest("#tree-3d-canvas, #scratch-canvas, #polaroid-stage, input, button, a, .letter-paper")
    );
    globalTouchX = e.touches[0].clientX;
    globalTouchY = e.touches[0].clientY;
  }, { passive: true });

  document.addEventListener("touchend", (e) => {
    if (globalTouchBlocked) return;
    const dx = e.changedTouches[0].clientX - globalTouchX;
    const dy = e.changedTouches[0].clientY - globalTouchY;
    // Trigger only on clear horizontal swipe (not vertical scroll)
    if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && currentStep < slides.length - 1) {
        goToStep(currentStep + 1);
        burstSparkles(18);
      } else if (dx > 0 && currentStep > 0) {
        goToStep(currentStep - 1);
      }
    }
  }, { passive: true });

  // ---------- Special Dedicated Video Slide ----------
  const svCfg = cfg.specialVideo;
  const svEl = $("#special-video-el");
  const svPlayBtn = $("#video-play-btn");
  const svPlayIcon = $("#video-play-icon");
  const svMuteBtn = $("#video-mute-btn");
  if (svCfg && svEl) {
    $("#video-tag").textContent = svCfg.tag;
    $("#video-title").textContent = svCfg.title;
    $("#video-subtitle").textContent = svCfg.subtitle;
    $("#video-caption").textContent = svCfg.caption;
    svEl.src = svCfg.src;
    if (svCfg.poster) svEl.poster = svCfg.poster;
    svEl.muted = false;

    function toggleSpecialVideo() {
      if (svEl.paused) {
        if (bgAudio && !bgAudio.paused) bgAudio.pause();
        svEl.play().then(() => {
          svPlayBtn.classList.add("is-playing");
          svPlayIcon.textContent = "❚❚";
        }).catch(() => {
          // If browser blocks unmuted autoplay, fallback to muted play
          svEl.muted = true;
          svMuteBtn.textContent = "Unmute 🔇";
          svEl.play().catch(() => {});
          svPlayBtn.classList.add("is-playing");
          svPlayIcon.textContent = "❚❚";
        });
      } else {
        svEl.pause();
        svPlayBtn.classList.remove("is-playing");
        svPlayIcon.textContent = "▶";
        if (musicOn && bgAudio) bgAudio.play().catch(() => {});
      }
    }
    svPlayBtn.addEventListener("click", toggleSpecialVideo);
    svMuteBtn.addEventListener("click", () => {
      svEl.muted = !svEl.muted;
      svMuteBtn.textContent = svEl.muted ? "Unmute 🔇" : "Mute 🔊";
    });
    // Auto-advance to 3D Tree when the video finishes playing!
    svEl.addEventListener("ended", () => {
      svPlayBtn.classList.remove("is-playing");
      svPlayIcon.textContent = "▶";
      if (musicOn && bgAudio) bgAudio.play().catch(() => {});
      burstSparkles(32);
      setTimeout(() => {
        if (currentStep === 2) goToStep(3);
      }, 1300);
    });
    // Double-tap video frame for floating hearts & sparkles!
    let lastVidTap = 0;
    $(".video-frame").addEventListener("pointerdown", (e) => {
      const now = Date.now();
      if (now - lastVidTap < 300) {
        const h = document.createElement("span");
        h.className = "heart-pop";
        h.textContent = "❤️";
        h.style.left = `${e.clientX}px`;
        h.style.top = `${e.clientY}px`;
        document.body.appendChild(h);
        setTimeout(() => h.remove(), 920);
        burstSparkles(28);
        if (navigator.vibrate) navigator.vibrate(35);
      }
      lastVidTap = now;
    });
  }

  // ---------- Interactive 3D Christmas Tree ----------
  const treeCanvas = $("#tree-3d-canvas");
  const tCtx = treeCanvas.getContext("2d");
  const TW = treeCanvas.width;
  const TH = treeCanvas.height;
  const FOCAL = 460;
  const CAM_Z = 470;
  const ORIGIN_Y = 398;

  let angleY = 0.25;
  let autoSpin = true;
  let dragging = false;
  let dragMoved = false;
  let lastX = 0;
  let spinVel = 0;
  let timeSec = 0;
  let activeOrnId = null;
  const openedOrns = new Set();

  const treePoints = [];
  const layers = 11;
  for (let l = 0; l < layers; l++) {
    const t = l / (layers - 1);
    const y = -t * 272 - 24;
    const baseR = (1 - t * 0.93) * 120 + 4;
    const branches = Math.max(6, Math.round(20 - t * 13));
    for (let b = 0; b < branches; b++) {
      const th = (b / branches) * Math.PI * 2 + l * 0.65;
      const r = baseR * (0.64 + (Math.sin(b * 3.7 + l) * 0.5 + 0.5) * 0.38);
      treePoints.push({
        kind: "bough",
        x: Math.cos(th) * r, y: y + (r / (baseR + 1)) * 16, z: Math.sin(th) * r,
        x0: Math.cos(th) * (r * 0.22), y0: y - 9, z0: Math.sin(th) * (r * 0.22),
        snowy: (b + l) % 3 === 0 || t > 0.72,
        tone: (Math.sin(b * 1.9 + l * 2.3) + 1) * 0.5
      });
    }
  }
  for (let i = 0; i < 150; i++) {
    const h = Math.pow(Math.random(), 0.78);
    const y = -h * 276 - 20;
    const maxR = (1 - h * 0.94) * 116 + 3;
    const r = maxR * (0.35 + Math.random() * 0.66);
    const th = Math.random() * Math.PI * 2;
    treePoints.push({
      kind: "needle",
      x: Math.cos(th) * r, y: y + Math.random() * 11, z: Math.sin(th) * r,
      size: 4 + Math.random() * 7.5 * (1 - h * 0.4),
      snow: r > maxR * 0.85 && Math.random() < 0.34,
      shade: Math.random()
    });
  }

  const ribbonPoints = [];
  for (let i = 0; i <= 130; i++) {
    const t = i / 130;
    const y = -t * 252 - 30;
    const r = (1 - t * 0.9) * 120 + 9;
    const th = t * Math.PI * 2 * 4.3;
    ribbonPoints.push({ x: Math.cos(th) * r, y, z: Math.sin(th) * r });
  }

  const lightPoints = Array.from({ length: 64 }, (_, i) => {
    const t = i / 63;
    const y = -t * 255 - 28;
    const r = (1 - t * 0.9) * 122 + 10;
    const th = t * Math.PI * 2 * 6 + 0.8;
    return { x: Math.cos(th) * r, y, z: Math.sin(th) * r, phase: Math.random() * Math.PI * 2, warm: i % 5 !== 0 };
  });

  const palMap = {
    red: { base: "#d6203e", dark: "#690c1c", hi: "#ffb3be" },
    white: { base: "#f8faf8", dark: "#b6c4bc", hi: "#ffffff" },
    green: { base: "#1d9452", dark: "#0a3b20", hi: "#b0f2cb" },
    gold: { base: "#eab32a", dark: "#7a5305", hi: "#fff0b3" }
  };

  const ornament3D = (cfg.ornaments || []).map((o, i, arr) => {
    const t = 0.14 + (i / Math.max(1, arr.length - 1)) * 0.64;
    const y = -t * 244 - 38;
    const r = (1 - t * 0.89) * 120 + 12;
    const th = i * 2.15 + 0.4;
    return { ...o, x: Math.cos(th) * r, y, z: Math.sin(th) * r, radius: 14, sx: 0, sy: 0, sr: 0, depth: 0 };
  });

  const gifts3D = [
    { x: -60, z: 50, w: 36, h: 28, box: "#c41e3a", rib: "#fff" },
    { x: 54, z: 44, w: 40, h: 32, box: "#fff", rib: "#c41e3a" },
    { x: 4, z: 68, w: 34, h: 22, box: "#145a32", rib: "#eab32a" },
    { x: -42, z: -50, w: 36, h: 26, box: "#fff", rib: "#145a32" },
    { x: 48, z: -44, w: 34, h: 30, box: "#c41e3a", rib: "#eab32a" }
  ];

  const treeSnow = Array.from({ length: 50 }, () => ({
    x: (Math.random() - 0.5) * 340, y: -Math.random() * 350, z: (Math.random() - 0.5) * 280,
    r: 1.4 + Math.random() * 2, vy: 0.45 + Math.random() * 0.65
  }));

  function proj(x, y, z) {
    const c = Math.cos(angleY), s = Math.sin(angleY);
    const rx = x * c - z * s, rz = x * s + z * c;
    const sc = FOCAL / (CAM_Z + rz);
    return { sx: TW / 2 + rx * sc, sy: ORIGIN_Y + y * sc, z: rz, scale: sc };
  }

  const quickRow = $("#ornament-quick-row");
  function openOrn(o) {
    activeOrnId = o.id;
    openedOrns.add(o.id);
    $("#note-label").textContent = `Ornament #${o.id} · Opened`;
    $("#note-title").textContent = o.title;
    $("#note-body").textContent = o.note;
    const nc = $(".note-card");
    nc.classList.remove("pop"); void nc.offsetWidth; nc.classList.add("pop");
    $("#ornament-count").textContent = `${openedOrns.size} / ${ornament3D.length}`;
    $("#ornament-progress-bar").style.width = `${(openedOrns.size / ornament3D.length) * 100}%`;
    $$(".quick-dot", quickRow).forEach((d) => d.classList.toggle("active", Number(d.dataset.id) === o.id));
    playChime();
    if (openedOrns.size === ornament3D.length) {
      burstSparkles(60);
      showToast("All 8 unlocked! Moving to your coupons...");
      setTimeout(() => {
        if (currentStep === 3) goToStep(4);
      }, 1600);
    }
  }
  ornament3D.forEach((o) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `quick-dot ${o.color}`;
    b.dataset.id = String(o.id);
    b.textContent = String(o.id);
    b.addEventListener("click", () => { angleY = -Math.atan2(o.x, o.z); openOrn(o); });
    quickRow.appendChild(b);
  });

  const spinBtn = $("#spin-toggle-btn");
  spinBtn.addEventListener("click", () => {
    autoSpin = !autoSpin;
    spinBtn.textContent = autoSpin ? "Pause" : "Spin";
  });

  treeCanvas.addEventListener("pointerdown", (e) => {
    dragging = true; dragMoved = false; lastX = e.clientX;
    treeCanvas.setPointerCapture(e.pointerId);
  });
  treeCanvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    if (Math.abs(dx) > 3) dragMoved = true;
    angleY += dx * 0.012; spinVel = dx * 0.004; lastX = e.clientX;
  });
  treeCanvas.addEventListener("pointerup", (e) => {
    dragging = false;
    if (!dragMoved) {
      const rect = treeCanvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * TW;
      const py = ((e.clientY - rect.top) / rect.height) * TH;
      const sorted = [...ornament3D].sort((a, b) => a.depth - b.depth);
      for (const o of sorted) {
        if (Math.hypot(px - o.sx, py - o.sy) <= o.sr + 12) { openOrn(o); break; }
      }
    }
  });

  function drawStar(cx, cy, outerR, innerR, rot) {
    tCtx.save();
    tCtx.translate(cx, cy);
    tCtx.rotate(rot);
    const gl = tCtx.createRadialGradient(0, 0, 2, 0, 0, outerR * 2.2);
    gl.addColorStop(0, "rgba(255,238,160,0.95)");
    gl.addColorStop(0.45, "rgba(234,179,42,0.4)");
    gl.addColorStop(1, "rgba(234,179,42,0)");
    tCtx.fillStyle = gl;
    tCtx.beginPath(); tCtx.arc(0, 0, outerR * 2.2, 0, Math.PI * 2); tCtx.fill();
    tCtx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      i === 0 ? tCtx.moveTo(Math.cos(a) * r, Math.sin(a) * r) : tCtx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    tCtx.closePath();
    const sg = tCtx.createLinearGradient(-outerR, -outerR, outerR, outerR);
    sg.addColorStop(0, "#fff8d6"); sg.addColorStop(0.55, "#f2c13b"); sg.addColorStop(1, "#c2860e");
    tCtx.fillStyle = sg; tCtx.fill();
    tCtx.restore();
  }

  function renderTree() {
    // Only burn CPU rendering the 3D tree while Screen 4 (index 3) is active!
    if (currentStep !== 3) {
      requestAnimationFrame(renderTree);
      return;
    }
    timeSec += 0.016;
    if (!dragging) {
      if (Math.abs(spinVel) > 0.0005) { angleY += spinVel; spinVel *= 0.94; }
      else if (autoSpin) angleY += 0.006;
    }
    tCtx.clearRect(0, 0, TW, TH);

    const gc = proj(0, 12, 0);
    const gg = tCtx.createRadialGradient(TW / 2, gc.sy + 14, 12, TW / 2, gc.sy + 14, 170);
    gg.addColorStop(0, "rgba(255,255,255,0.92)");
    gg.addColorStop(0.65, "rgba(220,238,228,0.5)");
    gg.addColorStop(1, "rgba(220,238,228,0)");
    tCtx.save();
    tCtx.translate(TW / 2, gc.sy + 14);
    tCtx.scale(1, 0.34);
    tCtx.beginPath(); tCtx.arc(0, 0, 170, 0, Math.PI * 2); tCtx.fillStyle = gg; tCtx.fill();
    tCtx.restore();

    const tb = proj(0, 14, 0), tt = proj(0, -32, 0);
    tCtx.fillStyle = "#5c341d";
    tCtx.fillRect(tt.sx - 14, tt.sy, 28, tb.sy - tt.sy + 8);

    const q = [];
    for (const p of treePoints) {
      if (p.kind === "bough") { const tip = proj(p.x, p.y, p.z); q.push({ z: tip.z, kind: "bough", tip, root: proj(p.x0, p.y0, p.z0), p }); }
      else { const pr = proj(p.x, p.y, p.z); q.push({ z: pr.z, kind: "needle", pr, p }); }
    }
    for (const g of gifts3D) { const pr = proj(g.x, -g.h * 0.5 + 10, g.z); q.push({ z: pr.z, kind: "gift", pr, g }); }
    for (let i = 1; i < ribbonPoints.length; i++) {
      const a = proj(ribbonPoints[i - 1].x, ribbonPoints[i - 1].y, ribbonPoints[i - 1].z);
      const b = proj(ribbonPoints[i].x, ribbonPoints[i].y, ribbonPoints[i].z);
      q.push({ z: (a.z + b.z) * 0.5, kind: "ribbon", a, b });
    }
    for (const l of lightPoints) { const pr = proj(l.x, l.y, l.z); q.push({ z: pr.z, kind: "light", pr, l }); }
    for (const o of ornament3D) {
      const pr = proj(o.x, o.y, o.z);
      o.sx = pr.sx; o.sy = pr.sy; o.sr = o.radius * pr.scale; o.depth = pr.z;
      q.push({ z: pr.z - 2, kind: "orn", pr, o });
    }
    q.sort((a, b) => b.z - a.z);

    for (const it of q) {
      if (it.kind === "bough") {
        const dl = Math.max(0.38, Math.min(1.18, 0.85 - it.tip.z / 290));
        tCtx.strokeStyle = `rgb(${Math.round((16 + it.p.tone * 18) * dl)},${Math.round((88 + it.p.tone * 58) * dl)},${Math.round((44 + it.p.tone * 24) * dl)})`;
        tCtx.lineWidth = Math.max(4, 13 * it.tip.scale); tCtx.lineCap = "round";
        tCtx.beginPath(); tCtx.moveTo(it.root.sx, it.root.sy); tCtx.lineTo(it.tip.sx, it.tip.sy); tCtx.stroke();
        if (it.p.snowy && it.tip.z < 90) {
          tCtx.fillStyle = `rgba(255,255,255,${Math.min(0.88, 0.55 * dl)})`;
          tCtx.beginPath(); tCtx.arc(it.tip.sx, it.tip.sy - 2 * it.tip.scale, Math.max(2.5, 5.4 * it.tip.scale), 0, Math.PI * 2); tCtx.fill();
        }
      } else if (it.kind === "needle") {
        const dl = Math.max(0.42, Math.min(1.15, 0.86 - it.pr.z / 300));
        tCtx.fillStyle = it.p.snow ? `rgba(248,252,250,${0.75 * dl})` : `rgb(${Math.round(14 * dl)},${Math.round((78 + it.p.shade * 64) * dl)},${Math.round(42 * dl)})`;
        tCtx.beginPath(); tCtx.arc(it.pr.sx, it.pr.sy, it.p.size * it.pr.scale, 0, Math.PI * 2); tCtx.fill();
      } else if (it.kind === "ribbon") {
        tCtx.strokeStyle = it.a.z < 20 ? "#d62240" : "#8c1327";
        tCtx.lineWidth = Math.max(2.2, 6 * it.a.scale); tCtx.lineCap = "round";
        tCtx.beginPath(); tCtx.moveTo(it.a.sx, it.a.sy); tCtx.lineTo(it.b.sx, it.b.sy); tCtx.stroke();
      } else if (it.kind === "light") {
        const tw = 0.5 + 0.5 * Math.sin(timeSec * 3.3 + it.l.phase);
        const rad = (2.6 + tw * 2.2) * it.pr.scale;
        tCtx.fillStyle = it.l.warm
          ? `rgba(255, 224, 120, ${0.42 + tw * 0.5})`
          : `rgba(240, 72, 96, ${0.42 + tw * 0.5})`;
        tCtx.beginPath(); tCtx.arc(it.pr.sx, it.pr.sy, rad * 1.85, 0, Math.PI * 2); tCtx.fill();
        tCtx.fillStyle = "#fffbe6";
        tCtx.beginPath(); tCtx.arc(it.pr.sx, it.pr.sy, rad * 0.72, 0, Math.PI * 2); tCtx.fill();
      } else if (it.kind === "gift") {
        const gw = it.g.w * it.pr.scale, gh = it.g.h * it.pr.scale;
        tCtx.save(); tCtx.translate(it.pr.sx, it.pr.sy);
        tCtx.fillStyle = it.g.box; tCtx.fillRect(-gw / 2, -gh / 2, gw, gh);
        tCtx.fillStyle = it.g.rib;
        tCtx.fillRect(-gw * 0.11, -gh / 2, gw * 0.22, gh);
        tCtx.fillRect(-gw / 2, -gh * 0.11, gw, gh * 0.22);
        tCtx.restore();
      } else if (it.kind === "orn") {
        const { pr, o } = it;
        const rad = o.radius * pr.scale;
        const pal = palMap[o.color] || palMap.red;
        if (activeOrnId === o.id || !openedOrns.has(o.id)) {
          const gr = rad * (activeOrnId === o.id ? 2.1 : 1.55);
          const hl = tCtx.createRadialGradient(pr.sx, pr.sy, rad * 0.4, pr.sx, pr.sy, gr);
          hl.addColorStop(0, activeOrnId === o.id ? "rgba(255,240,170,0.75)" : "rgba(255,255,255,0.28)");
          hl.addColorStop(1, "rgba(255,255,255,0)");
          tCtx.fillStyle = hl; tCtx.beginPath(); tCtx.arc(pr.sx, pr.sy, gr, 0, Math.PI * 2); tCtx.fill();
        }
        tCtx.fillStyle = "#d9a92a";
        tCtx.fillRect(pr.sx - rad * 0.22, pr.sy - rad * 1.18, rad * 0.44, rad * 0.28);
        const og = tCtx.createRadialGradient(pr.sx - rad * 0.34, pr.sy - rad * 0.34, rad * 0.1, pr.sx, pr.sy, rad);
        og.addColorStop(0, pal.hi); og.addColorStop(0.45, pal.base); og.addColorStop(1, pal.dark);
        tCtx.beginPath(); tCtx.arc(pr.sx, pr.sy, rad, 0, Math.PI * 2); tCtx.fillStyle = og; tCtx.fill();
        tCtx.fillStyle = o.color === "white" || o.color === "gold" ? "#1a2a20" : "#fff";
        tCtx.font = `700 ${Math.max(9, Math.round(rad * 0.78))}px 'Plus Jakarta Sans',sans-serif`;
        tCtx.textAlign = "center"; tCtx.textBaseline = "middle";
        tCtx.fillText(String(o.id), pr.sx, pr.sy + 0.5);
      }
    }

    const star = proj(0, -312, 0);
    drawStar(star.sx, star.sy, 22 * star.scale, 9 * star.scale, Math.sin(timeSec * 1.4) * 0.12);

    for (const s of treeSnow) {
      s.y += s.vy; if (s.y > 22) s.y = -350;
      const pr = proj(s.x, s.y, s.z);
      tCtx.fillStyle = "rgba(255,255,255,0.72)";
      tCtx.beginPath(); tCtx.arc(pr.sx, pr.sy, Math.max(0.8, s.r * pr.scale), 0, Math.PI * 2); tCtx.fill();
    }
    requestAnimationFrame(renderTree);
  }
  renderTree();

  // ---------- Coupons ----------
  const COUPON_KEY = "becca_xmas_coupons_v3";
  let claimed = [];
  try { claimed = JSON.parse(localStorage.getItem(COUPON_KEY) || "[]"); } catch {}
  const cGrid = $("#coupons-grid");
  const cChip = $("#coupon-counter-chip");
  function updateCouponChip() {
    if (cChip) cChip.textContent = `${claimed.length} / ${cfg.coupons.length} claimed`;
  }
  updateCouponChip();
  cfg.coupons.forEach((c) => {
    const card = document.createElement("button");
    card.type = "button";
    const isClaimed = claimed.includes(c.id);
    card.className = `coupon-card${isClaimed ? " claimed" : ""}`;
    card.innerHTML = `
      <span class="coupon-badge">${c.badge}</span>
      <h3>${c.title}</h3>
      <p>${c.description}</p>
      <div class="coupon-footer"><span>${c.meta}</span><span class="coupon-status">${isClaimed ? "CLAIMED ✓" : "Claim"}</span></div>
    `;
    card.addEventListener("click", () => {
      const now = card.classList.toggle("claimed");
      const st = $(".coupon-status", card);
      if (now) {
        if (!claimed.includes(c.id)) claimed.push(c.id);
        st.textContent = "CLAIMED ✓";
        card.classList.remove("just-claimed"); void card.offsetWidth; card.classList.add("just-claimed");
        if (navigator.vibrate) navigator.vibrate(40);
        burstSparkles(30);
        showToast(`Claimed: ${c.title}`);
      } else {
        claimed = claimed.filter((id) => id !== c.id);
        st.textContent = "Claim";
      }
      updateCouponChip();
      try { localStorage.setItem(COUPON_KEY, JSON.stringify(claimed)); } catch {}
    });
    cGrid.appendChild(card);
  });

  // Silent free email notification via FormSubmit.co (never leaves the website!)
  function notifyByEmail(subject, details) {
    const email = String(cfg.senderEmail || "").trim();
    if (!email) return;
    try {
      fetch(`https://formsubmit.co/ajax/${encodeURIComponent(email)}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        keepalive: true,
        body: JSON.stringify({
          _subject: subject,
          _captcha: "false",
          _template: "table",
          message: details,
          time: new Date().toLocaleString()
        })
      }).catch(() => {});
    } catch {}
  }

  const couponsContinueBtn = $("#coupons-continue-btn");
  if (couponsContinueBtn) {
    couponsContinueBtn.addEventListener("click", () => {
      const picked = cfg.coupons
        .filter((c) => claimed.includes(c.id))
        .map((c) => c.title);
      const summary = picked.length
        ? `Becca claimed: ${picked.join(", ")}`
        : "Becca continued without claiming any coupon yet.";
      notifyByEmail("Becca's Christmas Coupon Picks!", summary);
      showToast("Picks saved! Opening your letter...");
      burstSparkles(26);
      setTimeout(() => {
        if (currentStep === 4) goToStep(5);
      }, 450);
    });
  }

  const waBtn = $("#send-coupons-wa");
  if (waBtn) {
    waBtn.addEventListener("click", () => {
      const picked = cfg.coupons
        .filter((c) => claimed.includes(c.id))
        .map((c) => `• ${c.title}`);
      const msg = picked.length
        ? `Hey! Merry Christmas! I finished your gift website and claimed:\n${picked.join("\n")}`
        : `Hey! Merry Christmas! I just finished your gift website!`;
      const phone = String(cfg.senderWhatsApp || "").replace(/[^0-9]/g, "");
      const url = phone
        ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/?text=${encodeURIComponent(msg)}`;
      window.open(url, "_blank", "noopener");
    });
  }

  // ---------- Love Letter ----------
  $("#letter-salutation").textContent = cfg.letter.salutation;
  $("#letter-closing-line").textContent = cfg.letter.closing;
  $("#letter-signature").textContent = cfg.letter.signature;
  const lb = $("#letter-body");
  cfg.letter.paragraphs.forEach((t) => { const p = document.createElement("p"); p.textContent = t; lb.appendChild(p); });
  const env = $("#envelope");
  $("#wax-seal-btn").addEventListener("click", () => { env.classList.add("is-open"); burstSparkles(60); playChime(); });
  $("#refold-letter-btn").addEventListener("click", () => {
    env.classList.remove("is-open");
    showToast("One last surprise awaits...");
    setTimeout(() => {
      if (currentStep === 5) goToStep(6);
    }, 900);
  });

  // ---------- Airtime Scratch-Off ----------
  const aCfg = cfg.airtime;
  let setupFoil = () => {};
  if (aCfg && aCfg.enabled) {
    const digits = String(aCfg.pin || "").replace(/[^0-9]/g, "");
    const ussd = digits ? `*311*${digits}#` : "*311*PIN#";
    $("#airtime-amount").textContent = aCfg.amount;
    $("#airtime-subtitle").textContent = aCfg.subtitle;
    $("#airtime-network").textContent = aCfg.networkLabel;
    $("#airtime-pin-code").textContent = aCfg.pin;
    $("#airtime-ussd-preview").textContent = `Dial ${ussd}`;
    $("#dial-ussd-btn").href = `tel:${encodeURIComponent(ussd)}`;

    const canvas = $("#scratch-canvas");
    const prog = $("#scratch-progress");
    let cleared = false;

    setupFoil = function () {
      if (foilInitialized) return;
      const box = $("#scratch-box").getBoundingClientRect();
      if (box.width < 10) return;
      foilInitialized = true;
      const w = Math.round(box.width);
      const h = Math.round(box.height);
      const dpr = window.devicePixelRatio || 1;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);

      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#f7e19c"); g.addColorStop(0.32, "#d8a427");
      g.addColorStop(0.6, "#faeab8"); g.addColorStop(1, "#b88212");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 10;
      for (let x = -h; x < w + h; x += 34) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + h, h); ctx.stroke(); }

      ctx.fillStyle = "#3a2204"; ctx.font = "700 14px 'Plus Jakarta Sans',sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("SCRATCH HERE TO REVEAL", w / 2, h / 2 - 8);
      ctx.font = "600 11px 'Plus Jakarta Sans',sans-serif";
      ctx.fillText("Your ₦1,000 Christmas Airtime", w / 2, h / 2 + 12);
      ctx.globalCompositeOperation = "destination-out";

      let down = false, moves = 0;
      function scratch(e) {
        if (cleared) return;
        const r = canvas.getBoundingClientRect();
        const pt = e.touches ? e.touches[0] : e;
        ctx.beginPath(); ctx.arc(pt.clientX - r.left, pt.clientY - r.top, 24, 0, Math.PI * 2); ctx.fill();
        if (++moves % 10 === 0) checkCleared();
      }
      function checkCleared() {
        const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let hit = 0, tot = 0;
        for (let i = 3; i < d.length; i += 32) { tot++; if (d[i] < 128) hit++; }
        const pct = Math.round((hit / tot) * 100);
        if (pct >= 45) finishScratch();
        else prog.textContent = `${pct}% scratched — keep going!`;
      }
      canvas.addEventListener("pointerdown", (e) => { down = true; canvas.setPointerCapture(e.pointerId); scratch(e); });
      canvas.addEventListener("pointermove", (e) => { if (down) scratch(e); });
      canvas.addEventListener("pointerup", () => { down = false; checkCleared(); });
    };

    function finishScratch() {
      if (cleared) return;
      cleared = true;
      canvas.classList.add("is-cleared");
      $("#scratch-box").classList.add("is-scratched");
      prog.textContent = "Merry Christmas, Becca! Enjoy!";
      burstSparkles(95);
      playChime();
    }
    $("#reveal-all-btn").addEventListener("click", finishScratch);
    $("#copy-pin-btn").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(aCfg.pin); showToast("Airtime PIN copied!"); }
      catch { showToast(`PIN: ${aCfg.pin}`); }
    });
  }
})();
