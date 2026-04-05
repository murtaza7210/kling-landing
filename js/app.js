/* ═══════════════════════════════════════════════
   KLING — Scroll-Driven Product Landing
   ═══════════════════════════════════════════════ */

const FRAME_COUNT  = 121;
const FRAME_SPEED  = 2.0;   // 1.8–2.2 sweet spot
const IMAGE_SCALE  = 0.86;  // padded cover, prevents clipping
const FRAME_PATH   = "frames/frame_";
const FRAME_EXT    = ".webp";
const FRAME_DIGITS = 4;

/* ─── STATE ────────────────────────────────────── */
let frames       = [];
let currentFrame = 0;
let bgColor      = "#000000";

/* ─── ELEMENTS ─────────────────────────────────── */
const loader      = document.getElementById("loader");
const loaderBar   = document.getElementById("loader-bar");
const loaderPct   = document.getElementById("loader-percent");
const canvasWrap  = document.getElementById("canvas-wrap");
const canvas      = document.getElementById("canvas");
const ctx         = canvas.getContext("2d");
const heroSection = document.getElementById("hero");
const scrollCont  = document.getElementById("scroll-container");
const overlay     = document.getElementById("dark-overlay");
const marqueeWrap = document.getElementById("marquee-1");

/* ─── UTILS ────────────────────────────────────── */
function pad(n, len) {
  return String(n).padStart(len, "0");
}

function frameURL(i) {
  return FRAME_PATH + pad(i + 1, FRAME_DIGITS) + FRAME_EXT;
}

/* ─── CANVAS SETUP ─────────────────────────────── */
function resizeCanvas() {
  const dpr  = window.devicePixelRatio || 1;
  const cw   = canvasWrap.offsetWidth;
  const ch   = canvasWrap.offsetHeight;
  canvas.width  = cw * dpr;
  canvas.height = ch * dpr;
  canvas.style.width  = cw + "px";
  canvas.style.height = ch + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawFrame(currentFrame);
}

/* sample bg color from frame corners */
function sampleBgColor(img) {
  const offscreen = document.createElement("canvas");
  offscreen.width  = 8;
  offscreen.height = 8;
  const oc = offscreen.getContext("2d");
  oc.drawImage(img, 0, 0, 8, 8);
  const d = oc.getImageData(0, 0, 1, 1).data;
  bgColor = `rgb(${d[0]},${d[1]},${d[2]})`;
}

function drawFrame(index) {
  const img = frames[index];
  if (!img || !img.complete) return;

  const cw = canvasWrap.offsetWidth  || window.innerWidth * 0.67;
  const ch = canvasWrap.offsetHeight || window.innerHeight;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;

  /* padded-cover: fills canvas while keeping IMAGE_SCALE breathing room */
  const scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (cw - dw) / 2;
  const dy = (ch - dh) / 2;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, dx, dy, dw, dh);
}

/* ─── FRAME LOADER ─────────────────────────────── */
function loadFrames() {
  return new Promise((resolve) => {
    frames = new Array(FRAME_COUNT).fill(null);
    let loaded = 0;

    const updateUI = () => {
      const pct = Math.round((loaded / FRAME_COUNT) * 100);
      loaderBar.style.width = pct + "%";
      loaderPct.textContent  = pct + "%";
    };

    function loadFrame(i) {
      const img = new Image();
      img.onload = () => {
        frames[i] = img;
        loaded++;
        updateUI();
        if (i === 0) { sampleBgColor(img); resizeCanvas(); drawFrame(0); }
        if (loaded === FRAME_COUNT) resolve();
      };
      img.onerror = () => {
        loaded++;
        updateUI();
        if (loaded === FRAME_COUNT) resolve();
      };
      img.src = frameURL(i);
    }

    /* phase 1: first 10 frames fast */
    for (let i = 0; i < Math.min(10, FRAME_COUNT); i++) loadFrame(i);

    /* phase 2: remaining frames */
    for (let i = 10; i < FRAME_COUNT; i++) loadFrame(i);
  });
}

/* ─── LENIS SMOOTH SCROLL ──────────────────────── */
function initLenis() {
  const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ─── HERO WORD REVEAL ──────────────────────────── */
function initHeroWords() {
  const words = document.querySelectorAll(".hero-heading .word");
  words.forEach((w, i) => {
    setTimeout(() => w.classList.add("word-visible"), 200 + i * 180);
  });
  /* hero tagline */
  gsap.from(".hero-tagline", {
    opacity: 0, y: 30, duration: 1.1, ease: "power3.out", delay: 0.9
  });
  gsap.from(".hero-standalone .section-label", {
    opacity: 0, y: 20, duration: 0.9, ease: "power3.out", delay: 0.4
  });
  gsap.from(".scroll-indicator", {
    opacity: 0, y: 15, duration: 0.9, ease: "power3.out", delay: 1.3
  });
}

/* ─── HEADER FADE ───────────────────────────────── */
function initHeader() {
  gsap.from(".site-header", {
    opacity: 0, y: -20, duration: 1.0, ease: "power3.out", delay: 0.2
  });
}

/* ─── HERO FADE OUT ON SCROLL ────────────────────── */
function initHeroTransition() {
  ScrollTrigger.create({
    trigger: scrollCont,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      /* hero fades out quickly as scroll begins */
      heroSection.style.opacity = Math.max(0, 1 - p * 18);
    }
  });
}

/* ─── FRAME SCRUB ───────────────────────────────── */
function initFrameScrub() {
  ScrollTrigger.create({
    trigger: scrollCont,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const accelerated = Math.min(self.progress * FRAME_SPEED, 1);
      const index = Math.min(
        Math.floor(accelerated * FRAME_COUNT),
        FRAME_COUNT - 1
      );
      if (index !== currentFrame) {
        currentFrame = index;
        /* sample bg color periodically */
        if (index % 20 === 0 && frames[index]) sampleBgColor(frames[index]);
        requestAnimationFrame(() => drawFrame(index));
      }
    }
  });
}

/* ─── SECTION ANIMATIONS ────────────────────────── */
function buildTimeline(type, children) {
  const tl = gsap.timeline({ paused: true });
  switch (type) {
    case "fade-up":
      tl.from(children, {
        y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out"
      });
      break;
    case "slide-left":
      tl.from(children, {
        x: -80, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out"
      });
      break;
    case "slide-right":
      tl.from(children, {
        x: 80, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out"
      });
      break;
    case "scale-up":
      tl.from(children, {
        scale: 0.85, opacity: 0, stagger: 0.12, duration: 1.0, ease: "power2.out"
      });
      break;
    case "rotate-in":
      tl.from(children, {
        y: 40, rotation: 3, opacity: 0, stagger: 0.1, duration: 0.9, ease: "power3.out"
      });
      break;
    case "stagger-up":
      tl.from(children, {
        y: 60, opacity: 0, stagger: 0.15, duration: 0.8, ease: "power3.out"
      });
      break;
    case "clip-reveal":
      tl.from(children, {
        clipPath: "inset(100% 0 0 0)", opacity: 0,
        stagger: 0.15, duration: 1.2, ease: "power4.inOut"
      });
      break;
    default:
      tl.from(children, {
        opacity: 0, stagger: 0.1, duration: 0.8, ease: "power3.out"
      });
  }
  return tl;
}

function initSections() {
  const sections = document.querySelectorAll(".scroll-section");

  sections.forEach((section) => {
    const enter  = parseFloat(section.dataset.enter)  / 100;
    const leave  = parseFloat(section.dataset.leave)  / 100;
    const type   = section.dataset.animation || "fade-up";
    const persist = section.dataset.persist === "true";

    /* sections are position:fixed — no absolute positioning needed */

    /* grab animatable children */
    const children = section.querySelectorAll(
      ".section-label, .section-heading, .section-body, .section-note, .cta-button, .stat"
    );

    const tl = buildTimeline(type, children);
    let hasPlayed = false;

    ScrollTrigger.create({
      trigger: scrollCont,
      start: "top top",
      end: "bottom bottom",
      scrub: false,
      onUpdate: (self) => {
        const p = self.progress;

        if (p >= enter && p <= leave) {
          /* section visible window */
          section.style.opacity = "1";
          section.classList.add("is-visible");

          if (!hasPlayed) {
            tl.play(0);
            hasPlayed = true;

            /* start counters if stats section */
            if (section.classList.contains("section-stats")) {
              animateCounters(section);
            }
          }
        } else {
          if (persist && hasPlayed && p > leave) {
            /* persist: keep visible after leave */
            return;
          }
          section.style.opacity = "0";
          section.classList.remove("is-visible");

          if (!persist || p < enter) {
            hasPlayed = false;
            tl.pause(0);
          }
        }
      }
    });
  });
}

/* ─── COUNTER ANIMATIONS ────────────────────────── */
function animateCounters(section) {
  section.querySelectorAll(".stat-number").forEach((el) => {
    const target   = parseFloat(el.dataset.value);
    const decimals = parseInt(el.dataset.decimals || "0");

    gsap.to(el, {
      duration: 2.2,
      ease: "power1.out",
      onUpdate: function () {
        const val = gsap.getProperty(el, "--count-val");
        el.textContent =
          decimals === 0
            ? Math.floor(this.targets()[0]._countVal).toLocaleString()
            : parseFloat(this.targets()[0]._countVal).toFixed(decimals);
      },
    });

    /* use a custom proxy object */
    const proxy = { _countVal: 0 };
    gsap.to(proxy, {
      _countVal: target,
      duration: 2.2,
      ease: "power1.out",
      onUpdate: () => {
        el.textContent =
          decimals === 0
            ? Math.floor(proxy._countVal).toLocaleString()
            : proxy._countVal.toFixed(decimals);
      },
    });
  });
}

/* ─── DARK OVERLAY ──────────────────────────────── */
function initDarkOverlay() {
  /* find stats section overlay range */
  const statsSection = document.querySelector(".section-stats");
  if (!statsSection) return;

  const enter = parseFloat(statsSection.dataset.overlayEnter || statsSection.dataset.enter) / 100 - 0.03;
  const leave = parseFloat(statsSection.dataset.overlayLeave || statsSection.dataset.leave) / 100 + 0.03;
  const fadeRange = 0.04;

  ScrollTrigger.create({
    trigger: scrollCont,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      let opacity = 0;

      if (p >= enter - fadeRange && p < enter) {
        opacity = (p - (enter - fadeRange)) / fadeRange;
      } else if (p >= enter && p <= leave) {
        opacity = 0.91;
      } else if (p > leave && p <= leave + fadeRange) {
        opacity = 0.91 * (1 - (p - leave) / fadeRange);
      }

      overlay.style.opacity = Math.max(0, Math.min(1, opacity));
    }
  });
}

/* ─── MARQUEE ───────────────────────────────────── */
function initMarquee() {
  const APPEAR  = 0.28;
  const FADEOUT = 0.68;
  const text    = marqueeWrap.querySelector(".marquee-text");

  gsap.to(text, {
    xPercent: -30,
    ease: "none",
    scrollTrigger: {
      trigger: scrollCont,
      start: "top top",
      end: "bottom bottom",
      scrub: true
    }
  });

  ScrollTrigger.create({
    trigger: scrollCont,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      let op = 0;
      if (p >= APPEAR && p <= APPEAR + 0.06) op = (p - APPEAR) / 0.06;
      else if (p > APPEAR + 0.06 && p < FADEOUT) op = 1;
      else if (p >= FADEOUT && p <= FADEOUT + 0.06) op = 1 - (p - FADEOUT) / 0.06;
      marqueeWrap.style.opacity = Math.max(0, Math.min(1, op));
    }
  });
}

/* ─── BOOT ──────────────────────────────────────── */
async function boot() {
  gsap.registerPlugin(ScrollTrigger);

  /* resize handler */
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  /* load frames */
  await loadFrames();

  /* hide loader */
  loader.classList.add("hidden");

  /* draw first frame and reveal canvas */
  drawFrame(0);
  requestAnimationFrame(() => canvasWrap.classList.add("ready"));

  /* init scroll */
  initLenis();

  /* animations */
  initHeader();
  initHeroWords();
  initHeroTransition();
  initFrameScrub();
  initSections();
  initDarkOverlay();
  initMarquee();

  /* refresh ScrollTrigger after layout settles */
  setTimeout(() => ScrollTrigger.refresh(), 300);
}

boot();
