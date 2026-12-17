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
    "position:fixed;inset:0;width:100%;height:100%;z-index:15;pointer-events:none";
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
      size: (isSmall ? 5 : 7) + Math.random() * (isSmall ? 7 : 10),
      fall: 0.45 + Math.random() * 0.85,          // falling speed
      sway: Math.random() * Math.PI * 2,           // sway phase
      swaySpeed: 0.008 + Math.random() * 0.014,
      swayAmp: 18 + Math.random() * 30,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.02,
      alpha: 0.55 + Math.random() * 0.4
    };
  }

  // device profile: phones get fewer, smaller flakes and a thinner drift
  var isSmall = window.matchMedia("(max-width: 820px)").matches ||
                window.matchMedia("(pointer: coarse)").matches;

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    // measure the layout viewport (not the visual one) so the canvas
    // always matches the fixed-position box, even with browser zoom
    W = document.documentElement.clientWidth;
    H = document.documentElement.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    isSmall = W <= 820 || window.matchMedia("(pointer: coarse)").matches;
    var count = isSmall ? Math.min(34, Math.floor(W / 14))
                        : Math.min(60, Math.floor(W / 22));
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
  function sakuraFlower(s) { // full 🌸-style blossom: five petals + stamen dots
    for (var i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i / 5) * Math.PI * 2);
      ctx.fillStyle = "#f9c5d5";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-s * 0.55, -s * 0.35, -s * 0.5, -s * 1.05, 0, -s * 0.8);
      ctx.bezierCurveTo(s * 0.5, -s * 1.05, s * 0.55, -s * 0.35, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = "#e2608a";
    ctx.beginPath(); ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff3b0";
    for (var j = 0; j < 5; j++) {
      var a = (j / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * s * 0.34, Math.sin(a) * s * 0.34, s * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function mapleLeaf(s) { // 🍁-style: five serrated lobes, orange-red
    var grad = ctx.createLinearGradient(0, -s, 0, s);
    grad.addColorStop(0, "#f07d1a"); grad.addColorStop(1, "#c93a12");
    ctx.fillStyle = grad;
    ctx.beginPath();
    var lobes = [-1.15, -0.58, 0, 0.58, 1.15]; // lobe directions (radians from up)
    var lens  = [0.72, 0.92, 1.05, 0.92, 0.72];
    for (var i = 0; i < lobes.length; i++) {
      var a = lobes[i] - Math.PI / 2, L = s * lens[i];
      var tipX = Math.cos(a) * L, tipY = Math.sin(a) * L;
      var side = 0.34;
      var lx = Math.cos(a - side) * L * 0.55, ly = Math.sin(a - side) * L * 0.55;
      var rx = Math.cos(a + side) * L * 0.55, ry = Math.sin(a + side) * L * 0.55;
      if (i === 0) ctx.moveTo(lx, ly); else ctx.lineTo(lx, ly);
      ctx.lineTo(tipX, tipY); ctx.lineTo(rx, ry);
      ctx.lineTo(Math.cos(a + 0.29) * s * 0.3, Math.sin(a + 0.29) * s * 0.3);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#8f2d0c"; ctx.lineWidth = Math.max(1, s * 0.09);
    ctx.beginPath(); ctx.moveTo(0, s * 0.25); ctx.lineTo(s * 0.12, s * 1.2); ctx.stroke();
  }
  function snowCrystal(s) { // ❄-style: six branched arms
    ctx.strokeStyle = "rgba(235,246,255,.95)";
    ctx.lineCap = "round";
    for (var i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i / 6) * Math.PI * 2);
      ctx.lineWidth = Math.max(1.2, s * 0.14);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s); ctx.stroke();
      ctx.lineWidth = Math.max(1, s * 0.1);
      [-0.62, -0.38].forEach(function (t) {
        var y = s * t, len = s * (t === -0.62 ? 0.34 : 0.26);
        ctx.beginPath();
        ctx.moveTo(0, y); ctx.lineTo(-len, y - len * 0.8);
        ctx.moveTo(0, y); ctx.lineTo(len, y - len * 0.8);
        ctx.stroke();
      });
      ctx.restore();
    }
  }
  function blueDot(s) { // pale blue snow dot
    ctx.fillStyle = "rgba(165,216,245,.9)";
    ctx.beginPath(); ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.85)";
    ctx.beginPath(); ctx.arc(-s * 0.13, -s * 0.13, s * 0.16, 0, Math.PI * 2); ctx.fill();
  }
  // spring & winter mix two shapes; summer & autumn use one
  var painters = {
    spring: [sakuraFlower, sakura],
    summer: [chrysanthemum],
    autumn: [mapleLeaf],
    winter: [snowCrystal, blueDot]
  };
  var paintSet = painters[season];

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
      paintSet[i % paintSet.length](f.size);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (season === "winter") drawSnowDrift();
    requestAnimationFrame(step);
  }

  function drawSnowDrift() { // accumulated snow piled along the bottom
    var k = isSmall ? 0.55 : 1; // drift scale by device
    var layers = [
      { h: 22 * k, amp: 6 * k, len: 300, color: "rgba(214,233,248,.75)" },
      { h: 14 * k, amp: 5 * k, len: 210, color: "rgba(238,248,255,.88)" },
      { h: 7 * k,  amp: 3.5 * k, len: 140, color: "rgba(255,255,255,.95)" }
    ];
    for (var k = 0; k < layers.length; k++) {
      var L = layers[k];
      ctx.fillStyle = L.color;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (var x = 0; x <= W; x += 14) {
        var y = H - L.h
          + Math.sin((x / L.len) * Math.PI * 2 + k * 1.7) * L.amp
          + Math.sin((x / (L.len * 0.37)) * Math.PI * 2 + k) * L.amp * 0.35;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H);
      ctx.closePath(); ctx.fill();
    }
    // sparkles on the snow surface
    ctx.fillStyle = "rgba(255,255,255,.9)";
    for (var i = 0; i < 26; i++) {
      var sx = (i * 173.3) % W, sy = H - 3 - ((i * 37.7) % 10);
      ctx.beginPath(); ctx.arc(sx, sy, 1.3, 0, Math.PI * 2); ctx.fill();
    }
  }

  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", resize);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);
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
