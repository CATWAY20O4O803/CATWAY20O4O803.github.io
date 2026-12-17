/* CATWAY portfolio — JS effects: seasonal falling background + 3D card tilt.
   Written to be readable: each block explains what it does. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return; // respect users who prefer less motion

  /* ---------- 1. Seasonal falling background ----------
     Spring: sakura petals / Summer: chrysanthemums /
     Autumn: maple leaves / Winter: snow.
     Season follows the visitor's month; add ?season=spring|summer|autumn|winter
     to the URL to preview another season. */
  var canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;inset:0;z-index:-1;pointer-events:none";
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");

  var month = new Date().getMonth() + 1; // 1..12
  var season = month >= 3 && month <= 5 ? "spring"
    : month >= 6 && month <= 8 ? "summer"
    : month >= 9 && month <= 11 ? "autumn" : "winter";
  var forced = new URLSearchParams(location.search).get("season");
  if (["spring", "summer", "autumn", "winter"].indexOf(forced) >= 0) season = forced;

  var W = 0, H = 0, flakes = [];

  function makeFlake(top) {
    return {
      x: Math.random() * W,
      y: top ? -30 - Math.random() * H * 0.4 : Math.random() * H,
      size: 7 + Math.random() * 10,
      fall: 0.45 + Math.random() * 0.85,          // falling speed
      sway: Math.random() * Math.PI * 2,           // sway phase
      swaySpeed: 0.008 + Math.random() * 0.014,
      swayAmp: 18 + Math.random() * 30,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.02,
      alpha: 0.55 + Math.random() * 0.4
    };
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = Math.min(60, Math.floor(W / 22)); // density by width, capped
    flakes = [];
    for (var i = 0; i < count; i++) flakes.push(makeFlake(false));
  }

  /* --- shape painters, drawn around (0,0) with radius s --- */
  function sakura(s) { // pink petal with a notched tip
    ctx.fillStyle = "#f7b7c8";
    ctx.beginPath();
    ctx.moveTo(0, s);
    ctx.bezierCurveTo(-s, s * 0.2, -s * 0.7, -s, 0, -s * 0.55);
    ctx.bezierCurveTo(s * 0.7, -s, s, s * 0.2, 0, s);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.beginPath(); ctx.arc(0, s * 0.25, s * 0.28, 0, Math.PI * 2); ctx.fill();
  }
  function chrysanthemum(s) { // yellow flower: ring of petals + center
    ctx.fillStyle = "#f6c945";
    for (var i = 0; i < 10; i++) {
      var a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * s * 0.62, Math.sin(a) * s * 0.62,
        s * 0.42, s * 0.2, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#d98a1f";
    ctx.beginPath(); ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2); ctx.fill();
  }
  function maple(s) { // orange-red maple leaf (stylized star leaf)
    ctx.fillStyle = "#e2601c";
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      var r = i % 2 === 0 ? s : s * 0.45;
      var x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#b34a12"; ctx.lineWidth = Math.max(1, s * 0.09);
    ctx.beginPath(); ctx.moveTo(0, s * 0.3); ctx.lineTo(0, s * 1.15); ctx.stroke();
  }
  function snow(s) { // soft white flake with sparkle arms
    ctx.fillStyle = "rgba(255,255,255,.95)";
    ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(190,220,240,.9)";
    ctx.lineWidth = Math.max(1, s * 0.1);
    for (var i = 0; i < 3; i++) {
      var a = (i / 3) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -s, Math.sin(a) * -s);
      ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
      ctx.stroke();
    }
  }
  var painters = { spring: sakura, summer: chrysanthemum, autumn: maple, winter: snow };
  var paint = painters[season];

  function step() {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.fall;
      f.sway += f.swaySpeed;
      f.angle += f.spin;
      if (f.y > H + 40) flakes[i] = f = makeFlake(true); // recycle at top
      var x = f.x + Math.sin(f.sway) * f.swayAmp;
      ctx.save();
      ctx.translate(x, f.y);
      ctx.rotate(f.angle);
      ctx.globalAlpha = f.alpha;
      paint(f.size);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(step);
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(step);

  /* ---------- 2. 3D tilt cards ----------
     The card rotates toward the cursor; a glare highlight follows it.
     Uses event delegation so dynamically rendered project cards work too. */
  var TILT = ".card,.panel,.stat,.photo-card,.chart-card,.idcard";
  var current = null;

  document.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return; // tilt is a mouse-only toy
    var el = e.target.closest ? e.target.closest(TILT) : null;
    if (current && current !== el) reset(current);
    current = el;
    if (!el) return;
    var r = el.getBoundingClientRect();
    var px = (e.clientX - r.left) / r.width;   // 0..1 across the card
    var py = (e.clientY - r.top) / r.height;   // 0..1 down the card
    var rx = (0.5 - py) * 9;                   // tilt up/down, max ~4.5deg
    var ry = (px - 0.5) * 11;                  // tilt left/right, max ~5.5deg
    el.classList.add("tilt");
    el.style.transform =
      "perspective(800px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" +
      ry.toFixed(2) + "deg) translateY(-5px)";
    el.style.setProperty("--mx", (px * 100) + "%");
    el.style.setProperty("--my", (py * 100) + "%");
  }, { passive: true });

  function reset(el) {
    el.style.transform = "";
    el.classList.remove("tilt");
  }
  document.addEventListener("pointerleave", function () {
    if (current) { reset(current); current = null; }
  }, true);
})();
