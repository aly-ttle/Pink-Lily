(function () {
  "use strict";
  var stage = document.getElementById("stage");
  var fx = document.getElementById("fx"),
    fctx = fx.getContext("2d");
  var bg = document.getElementById("bg"),
    bgx = bg.getContext("2d");
  var fg = document.getElementById("fg"),
    fgx = fg.getContext("2d");
  var W,
    H,
    dpr,
    L,
    G = [],
    items,
    T,
    last,
    raf,
    rnd,
    swayOn,
    ST = 0,
    parts = [],
    petals = [],
    twinks = [],
    bursts = [],
    shoot = null,
    nextShoot = 6,
    flies = [],
    bfT = 0;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function seeded(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Layout + layers are made only on load / resize. Growing only clears and repaints these layers (no allocation).
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    W = stage.clientWidth;
    H = stage.clientHeight;
    fx.width = W;
    fx.height = H;

    var u = Math.min(W, H * 0.95);
    L = {
      u: u,
      R: u * 0.21,
      cx: W / 2,
      cy: H * 0.5,
      bx: W / 2 + u * 0.02,
      by: H + 10,
      F: [
        [-0.2, -0.2, 1, -0.25],
        [0.2, -0.06, 0.95, 0.45],
        [-0.13, 0.2, 0.9, 1.1],
      ],
    };

    // group 0 = bud, groups 1-3 = the three lilies; DOM order is stacking order
    var defs = [{ x: L.cx + u * 0.3, y: L.cy + u * 0.26, rad: L.R * 0.8 }];
    L.F.forEach(function (f) {
      defs.push({ x: L.cx + f[0] * u, y: L.cy + f[1] * u, rad: L.R * 1.1 });
    });
    var sw = [
      [0.55, 0],
      [0.7, 1.7],
      [0.62, 3.1],
      [0.8, 4.6],
    ];

    drawBg();
    drawFg();

    stage.innerHTML = "";
    G = [];
    defs.forEach(function (d, i) {
      var x0 = Math.max(-30, Math.min(d.x, L.bx) - u * 0.32),
        x1 = Math.min(W + 30, Math.max(d.x, L.bx) + u * 0.32),
        y0 = Math.max(-30, d.y - d.rad * 1.6),
        y1 = H + 30,
        c = document.createElement("canvas");
      c.width = Math.ceil((x1 - x0) * dpr);
      c.height = Math.ceil((y1 - y0) * dpr);
      c.style.left = x0 + "px";
      c.style.top = y0 + "px";
      c.style.width = x1 - x0 + "px";
      c.style.height = y1 - y0 + "px";
      c.style.transformOrigin = L.bx - x0 + "px " + (L.by - y0) + "px"; // all stems are planted at the same spot
      var g = c.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
      stage.appendChild(c);
      G.push({
        cv: c,
        ctx: g,
        x0: x0,
        y0: y0,
        w: x1 - x0,
        h: y1 - y0,
        f: sw[i][0],
        ph: sw[i][1],
      });
    });
  }

  // ---- scenery: night sky behind, grass in front -------------------------
  function drawBg() {
    bg.width = W * dpr;
    bg.height = H * dpr;
    var c = bgx,
      r = seeded(99),
      i;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0a0416");
    g.addColorStop(0.6, "#1a0828");
    g.addColorStop(1, "#10051a");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    var hy = L.cy + L.u * 0.05,
      h = c.createRadialGradient(L.cx, hy, 0, L.cx, hy, L.u * 0.75); // pink haze behind the bouquet
    h.addColorStop(0, "rgba(255,70,150,.20)");
    h.addColorStop(0.5, "rgba(190,40,120,.07)");
    h.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = h;
    c.fillRect(0, 0, W, H);

    for (i = 0; i < 150; i++) {
      // stars
      var x = r() * W,
        y = r() * H * 0.8,
        a = 0.25 + r() * 0.65;
      c.fillStyle = "rgba(255,240,250," + a + ")";
      c.beginPath();
      c.arc(x, y, 0.3 + r() * r() * 1.2, 0, 7);
      c.fill();
      if (i % 25 === 0) {
        // a few sparkle crosses
        c.strokeStyle = "rgba(255,240,250," + a * 0.7 + ")";
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(x - 4, y);
        c.lineTo(x + 4, y);
        c.moveTo(x, y - 4);
        c.lineTo(x, y + 4);
        c.stroke();
      }
    }

    var m = Math.min(W, H) * 0.07,
      mc = document.createElement("canvas"),
      mg = mc.getContext("2d"); // crescent moon
    mc.width = mc.height = Math.ceil(m * 4);
    mg.fillStyle = "#fff1d0";
    mg.beginPath();
    mg.arc(m * 2, m * 2, m, 0, 7);
    mg.fill();
    mg.globalCompositeOperation = "destination-out";
    mg.beginPath();
    mg.arc(m * 2 + m * 0.45, m * 2 - m * 0.2, m * 0.9, 0, 7);
    mg.fill();
    c.shadowColor = "rgba(255,230,180,.6)";
    c.shadowBlur = m * 0.8;
    c.drawImage(mc, W - m * 4.2, Math.max(m * 3.2, H * 0.16) - m * 2);
    c.shadowBlur = 0;
  }

  function drawFg() {
    fg.width = W * dpr;
    fg.height = H * dpr;
    var c = fgx,
      r = seeded(5);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    [
      ["#12081c", W / 7, 18, 55],
      ["#07030b", W / 5, 10, 38],
    ].forEach(function (row) {
      // back row, then front row
      c.fillStyle = row[0];
      for (var i = 0; i < row[1]; i++) {
        var x = r() * W,
          h = row[2] + r() * (row[3] - row[2]),
          lean = (r() - 0.5) * h * 0.6,
          w = 2 + r() * 2.5;
        c.beginPath();
        c.moveTo(x - w, H + 4);
        c.quadraticCurveTo(
          x - w * 0.4 + lean * 0.3,
          H - h * 0.6,
          x + lean,
          H - h,
        );
        c.quadraticCurveTo(x + w * 0.4 + lean * 0.3, H - h * 0.6, x + w, H + 4);
        c.fill();
      }
    });
  }

  // ---- geometry ---------------------------------------------------------
  function quad(x0, y0, x1, y1, x2, y2, n) {
    var P = [];
    for (var i = 0; i < n; i++) {
      var t = i / (n - 1),
        m = 1 - t;
      P.push({
        x: m * m * x0 + 2 * m * t * x1 + t * t * x2,
        y: m * m * y0 + 2 * m * t * y1 + t * t * y2,
        a: Math.atan2(
          2 * m * (y1 - y0) + 2 * t * (y2 - y1),
          2 * m * (x1 - x0) + 2 * t * (x2 - x1),
        ),
      });
    }
    return P;
  }
  function arc(x, y, a, L, curl, n) {
    var P = [],
      st = L / (n - 1);
    for (var i = 0; i < n; i++) {
      var t = i / (n - 1),
        ang = a + curl * t * t;
      P.push({ x: x, y: y, a: ang });
      x += Math.cos(ang) * st;
      y += Math.sin(ang) * st;
    }
    return P;
  }

  // ---- colours ----------------------------------------------------------
  function petalCol(t, s) {
    var a = Math.abs(s),
      j = (rnd() - 0.5) * 10;
    if (t < 0.16) return "hsl(78,55%," + (36 + a * 10 + j * 0.5) + "%)";
    if (a < 0.07) return "hsl(338,85%," + (20 + j * 0.4) + "%)";
    return (
      "hsl(" +
      (336 + a * 6) +
      "," +
      (82 - a * 18) +
      "%," +
      (27 + 30 * a * a + 10 * t + j) +
      "%)"
    );
  }
  function leafCol(t, s) {
    var a = Math.abs(s),
      j = (rnd() - 0.5) * 8;
    if (a < 0.06) return "hsl(95,45%,48%)";
    return "hsl(" + (105 + t * 12) + ",45%," + (16 + 20 * a * a + j) + "%)";
  }
  function stemCol() {
    return "hsl(" + (100 + rnd() * 20) + ",40%," + (22 + rnd() * 14) + "%)";
  }
  function budCol(t) {
    return (
      "hsl(" +
      (90 - t * 70) +
      "," +
      (45 + t * 20) +
      "%," +
      (40 + 14 * t + (rnd() - 0.5) * 8) +
      "%)"
    );
  }

  // ---- ribbons: a curve with a width, painted with tiny brush strokes ----
  function ribbon(o) {
    o.n = o.pts.length;
    items.push(o);
    return o;
  }

  function pointOn(r, t, s) {
    var f = t * (r.n - 1),
      i = Math.min(r.n - 2, f | 0),
      k = f - i,
      A = r.pts[i],
      B = r.pts[i + 1];
    var x = A.x + (B.x - A.x) * k,
      y = A.y + (B.y - A.y) * k,
      w = r.w(t) * s;
    return { x: x - Math.sin(A.a) * w, y: y + Math.cos(A.a) * w, a: A.a };
  }

  function paint(r, p, k) {
    var ctx = G[r.g].ctx,
      i,
      t,
      s,
      q,
      c = r.cnt * k;
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = r.lw;
    for (i = 0; i < c; i++) {
      t = rnd() * p;
      s = rnd() * 2 - 1;
      q = pointOn(r, t, s);
      ctx.strokeStyle = r.col(t, s);
      ctx.beginPath();
      ctx.moveTo(q.x, q.y);
      ctx.lineTo(q.x + Math.cos(q.a) * r.sl, q.y + Math.sin(q.a) * r.sl);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (r.hair) {
      ctx.lineWidth = 0.7;
      for (i = 0; i < c * 0.12; i++) {
        t = rnd() * p;
        s = rnd() < 0.5 ? -1 : 1;
        q = pointOn(r, t, s * (0.96 + rnd() * 0.06));
        var len = 3 + rnd() * 7;
        ctx.strokeStyle =
          "rgba(" +
          ((205 + rnd() * 40) | 0) +
          "," +
          ((195 + rnd() * 30) | 0) +
          ",255," +
          (0.3 + rnd() * 0.4) +
          ")";
        ctx.beginPath();
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(
          q.x + (-Math.sin(q.a) * s + Math.cos(q.a) * 0.5) * len,
          q.y + (Math.cos(q.a) * s + Math.sin(q.a) * 0.5) * len,
        );
        ctx.stroke();
      }
    }
    if (r.speck) {
      for (i = 0; i < c * 0.05; i++) {
        t = 0.1 + rnd() * 0.5;
        if (t > p) continue;
        q = pointOn(r, t, (rnd() * 2 - 1) * 0.8);
        ctx.fillStyle = "rgba(45,0,25," + (0.5 + rnd() * 0.4) + ")";
        ctx.beginPath();
        ctx.arc(q.x, q.y, 0.7 + rnd() * 1.4, 0, 7);
        ctx.fill();
      }
    }
  }

  // ---- build the scene --------------------------------------------------
  function build(seed) {
    rnd = seeded(seed);
    items = [];
    T = 0;
    var u = L.u,
      R = L.R,
      cx = L.cx,
      cy = L.cy,
      bx = L.bx,
      by = L.by,
      F = L.F,
      stems = [];

    F.forEach(function (f, k) {
      var x = cx + f[0] * u,
        y = cy + f[1] * u;
      var st = quad(
        bx,
        by,
        bx + (rnd() - 0.5) * u * 0.4,
        (y + by) / 2,
        x,
        y,
        40,
      );
      stems.push(st);
      ribbon({
        g: k + 1,
        pts: st,
        w: function () {
          return 2.2;
        },
        col: stemCol,
        lw: 2.2,
        sl: 8,
        cnt: 14,
        t0: 0.1 + k * 0.25,
        dur: 1.8 + k * 0.3,
      });
    });

    [
      [0, 0.35, -1],
      [1, 0.3, 1],
      [2, 0.5, -1],
      [1, 0.55, -1],
    ].forEach(function (l, k) {
      var st = stems[l[0]],
        p = st[Math.floor(l[1] * 39)],
        a = p.a + l[2] * (0.7 + rnd() * 0.3);
      var Ln = u * (0.2 + rnd() * 0.08);
      ribbon({
        g: l[0] + 1,
        pts: arc(p.x, p.y, a, Ln, -l[2] * (0.7 + rnd() * 0.5), 30),
        w: function (t) {
          return (
            Ln * 0.1 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.9)
          );
        },
        col: leafCol,
        lw: 1.5,
        sl: 7,
        cnt: 60,
        t0: 1 + k * 0.3,
        dur: 1.6,
      });
    });

    F.forEach(function (f, k) {
      var x = cx + f[0] * u,
        y = cy + f[1] * u,
        s = f[2],
        t0 = 1.4 + k * 0.9,
        i;
      for (i = 0; i < 6; i++) {
        var inner = i % 2,
          a = f[3] + (i * Math.PI) / 3 + (rnd() - 0.5) * 0.25,
          Ln = R * s * (inner ? 0.92 : 1.05) * (0.85 + rnd() * 0.25),
          Wd = Ln * (inner ? 0.36 : 0.27),
          curl = (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.9);
        ribbon({
          g: k + 1,
          pts: arc(x, y, a, Ln, curl, 36),
          w: (function (Wd) {
            return function (t) {
              return (
                Wd *
                Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.8) *
                (1 - 0.15 * t)
              );
            };
          })(Wd),
          col: petalCol,
          lw: 1.7,
          sl: 6,
          cnt: 60,
          t0: t0 + i * 0.08,
          dur: 2,
          hair: true,
          speck: true,
        });
      }
      items.push({
        g: k + 1,
        once: true,
        fx: x,
        fy: y,
        t0: t0 + 2.7,
        fn: function (ctx) {
          // stamens + pistil
          for (var j = 0; j < 7; j++) {
            var pis = j === 6,
              a = f[3] + (j * Math.PI) / 3.4 + 0.3 + rnd() * 0.3,
              Ln = R * s * (pis ? 0.62 : 0.42 + rnd() * 0.12),
              P = arc(x, y, a, Ln, (rnd() - 0.5) * 1.4, 18),
              e = P[17];
            ctx.lineCap = "round";
            ctx.strokeStyle = "hsl(75,50%,58%)";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            P.forEach(function (q, n) {
              n ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
            });
            ctx.stroke();
            ctx.save();
            ctx.translate(e.x, e.y);
            ctx.rotate(e.a + (rnd() - 0.5) * 0.8);
            ctx.fillStyle = pis ? "#c9487f" : "#a8481a";
            ctx.beginPath();
            ctx.ellipse(0, 0, pis ? 3.4 : 6, pis ? 3 : 2.2, 0, 0, 7);
            ctx.fill();
            ctx.fillStyle = "rgba(240,150,60,.6)";
            ctx.fillRect(-3, -1, 5, 1);
            ctx.restore();
          }
        },
      });
    });

    var bst = quad(
      bx,
      by,
      bx + u * 0.3,
      H * 0.8,
      cx + u * 0.3,
      cy + u * 0.26,
      30,
    ); // unopened bud
    ribbon({
      g: 0,
      pts: bst,
      w: function () {
        return 2;
      },
      col: stemCol,
      lw: 2,
      sl: 8,
      cnt: 10,
      t0: 1.2,
      dur: 1.8,
    });
    var be = bst[29],
      BL = u * 0.15;
    ribbon({
      g: 0,
      pts: arc(be.x, be.y, be.a - 0.2, BL, 0.5, 24),
      w: function (t) {
        return BL * 0.2 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.6)), 0.8);
      },
      col: budCol,
      lw: 1.8,
      sl: 7,
      cnt: 50,
      t0: 3.4,
      dur: 1.6,
      hair: true,
    });
  }

  // ---- growth step ------------------------------------------------------
  function step(dt) {
    T += dt;
    var k = Math.min(dt * 60, 1.6),
      any = false; // capped so a slow frame never snowballs
    items.forEach(function (r) {
      if (r.once) {
        if (!r.did && T >= r.t0) {
          r.did = true;
          r.fn(G[r.g].ctx);
          bursts.push({ x: r.fx, y: r.fy, t: 0, o: rnd() * 6 });
        }
        any = any || !r.did;
        return;
      }
      var p = Math.min(1, Math.max(0, (T - r.t0) / r.dur));
      if (p <= 0) {
        any = true;
        return;
      }
      if (T > r.t0 + r.dur + 0.8) return;
      any = true;
      paint(r, p, k);
    });
    return any;
  }

  // ---- pollen (small glow sprites, cheap to draw) -----------------------
  function sprite(rgb) {
    var c = document.createElement("canvas");
    c.width = c.height = 32;
    var g = c.getContext("2d"),
      gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, "rgba(" + rgb + ",1)");
    gr.addColorStop(0.25, "rgba(" + rgb + ",.45)");
    gr.addColorStop(1, "rgba(" + rgb + ",0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 32, 32);
    return c;
  }
  var sprites = [
    sprite("255,120,190"),
    sprite("255,225,140"),
    sprite("255,240,255"),
  ];
  function newPart(init) {
    return {
      x: Math.random() * W,
      y: init ? Math.random() * H : H + 10,
      r: 1 + Math.random() * 2.2,
      v: 8 + Math.random() * 22,
      ph: Math.random() * 6.3,
      s: sprites[Math.random() < 0.5 ? 0 : 1],
    };
  }
  function newPetal(init) {
    return {
      x: Math.random() * W,
      y: init ? Math.random() * H * 0.6 : -20 - Math.random() * H * 0.4,
      sz: 5 + Math.random() * 5,
      v: 22 + Math.random() * 20,
      ph: Math.random() * 6.3,
      rot: Math.random() * 6.3,
      vr: (Math.random() - 0.5) * 2.4,
      l: 40 + Math.random() * 14,
    };
  }
  var wind = 1;
  function drawFx(dt) {
    fctx.clearRect(0, 0, W, H);
    fctx.globalCompositeOperation = "lighter";
    var i, p, s, u;

    for (i = 0; i < twinks.length; i++) {
      // twinkling stars
      p = twinks[i];
      fctx.globalAlpha = 0.12 + 0.55 * (0.5 + 0.5 * Math.sin(ST * p.f + p.ph));
      fctx.drawImage(sprites[2], p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
    }

    if (swayOn) {
      // an occasional shooting star
      nextShoot -= dt;
      if (!shoot && nextShoot <= 0) {
        shoot = {
          x: W * 0.1 + Math.random() * W * 0.6,
          y: Math.random() * H * 0.25,
          vx: 450 + Math.random() * 250,
          vy: 180 + Math.random() * 120,
          life: 0,
        };
        nextShoot = 7 + Math.random() * 7;
      }
      if (shoot) {
        shoot.life += dt;
        shoot.x += shoot.vx * dt;
        shoot.y += shoot.vy * dt;
        var al = 1 - shoot.life / 1.1;
        if (al <= 0) shoot = null;
        else {
          var lg = fctx.createLinearGradient(
            shoot.x - shoot.vx * 0.16,
            shoot.y - shoot.vy * 0.16,
            shoot.x,
            shoot.y,
          );
          lg.addColorStop(0, "rgba(255,255,255,0)");
          lg.addColorStop(1, "rgba(255,240,250," + al + ")");
          fctx.strokeStyle = lg;
          fctx.lineWidth = 1.6;
          fctx.lineCap = "round";
          fctx.globalAlpha = 1;
          fctx.beginPath();
          fctx.moveTo(shoot.x - shoot.vx * 0.16, shoot.y - shoot.vy * 0.16);
          fctx.lineTo(shoot.x, shoot.y);
          fctx.stroke();
        }
      }
    }

    for (i = bursts.length - 1; i >= 0; i--) {
      // each lily blooms with a ring of light and sparks
      var b = bursts[i];
      b.t += dt;
      u = b.t / 1.8;
      if (u >= 1) {
        bursts.splice(i, 1);
        continue;
      }
      var e = 1 - Math.pow(1 - u, 3);
      s = L.R * (1 + 1.2 * u);
      fctx.globalAlpha = (1 - u) * 0.5;
      fctx.drawImage(sprites[0], b.x - s, b.y - s, s * 2, s * 2);
      fctx.globalAlpha = 1;
      fctx.strokeStyle = "rgba(255,150,210," + (1 - u) * 0.55 + ")";
      fctx.lineWidth = 3 * (1 - u) + 0.5;
      fctx.beginPath();
      fctx.arc(b.x, b.y, L.R * (0.3 + 1.7 * e), 0, 7);
      fctx.stroke();
      for (var j = 0; j < 14; j++) {
        var ang = (j * Math.PI) / 7 + b.o,
          d = L.R * (0.4 + 1.8 * e) * (0.7 + 0.15 * (j % 3)),
          z = 10 * (1 - u) + 2;
        fctx.globalAlpha = 1 - u;
        fctx.drawImage(
          sprites[1],
          b.x + Math.cos(ang) * d - z,
          b.y + Math.sin(ang) * d - z,
          z * 2,
          z * 2,
        );
      }
    }

    for (i = 0; i < parts.length; i++) {
      // pollen
      p = parts[i];
      p.y -= p.v * dt;
      p.x += (Math.sin(ST * 0.8 + p.ph) * 10 + wind * 14) * dt;
      if (p.y < -10 || p.x > W + 20) p = parts[i] = newPart(false);
      fctx.globalAlpha = 0.35 + 0.35 * Math.sin(ST * 2 + p.ph);
      s = p.r * 5;
      fctx.drawImage(p.s, p.x - s, p.y - s, s * 2, s * 2);
    }
    fctx.globalAlpha = 1;
    fctx.globalCompositeOperation = "source-over";

    if (swayOn)
      for (i = 0; i < petals.length; i++) {
        // loose petals drift down on the wind
        p = petals[i];
        p.y += p.v * dt;
        p.x += (Math.sin(ST * 1.1 + p.ph) * 22 + wind * 20) * dt;
        p.rot += p.vr * dt;
        if (p.y > H + 20 || p.x > W + 30) p = petals[i] = newPetal(false);
        fctx.save();
        fctx.translate(p.x, p.y);
        fctx.rotate(p.rot);
        fctx.scale(1, 0.55 + 0.45 * Math.sin(ST * 2 + p.ph));
        fctx.fillStyle = "hsla(338,78%," + p.l + "%,.85)";
        fctx.beginPath();
        fctx.ellipse(0, 0, p.sz, p.sz * 0.5, 0, 0, 7);
        fctx.fill();
        fctx.restore();
      }
    drawButterflies(dt);
  }

  // ---- butterflies that flutter around the bouquet once it has grown ------
  function wing(c, s) {
    // right-hand wings; the left side is a mirrored copy
    c.beginPath();
    c.moveTo(0, -s * 0.1);
    c.bezierCurveTo(s * 0.4, -s * 1.1, s * 1.4, -s * 0.9, s * 1.1, -s * 0.1);
    c.bezierCurveTo(s * 0.8, s * 0.1, s * 0.3, s * 0.05, 0, 0);
    c.moveTo(0, 0);
    c.bezierCurveTo(s * 0.9, s * 0.05, s * 1.1, s * 0.8, s * 0.5, s * 0.9);
    c.bezierCurveTo(s * 0.1, s * 0.8, 0, s * 0.4, 0, 0);
  }
  function drawButterflies(dt) {
    if (!swayOn) return;
    bfT += dt;
    var a = Math.min(1, bfT / 2.5);
    flies.forEach(function (b) {
      var t = ST * b.sp + b.ph,
        t2 = ST * b.sp * 1.7 + b.ph * 2;
      var x = b.cx + b.rx * Math.sin(t),
        y = b.cy + b.ry * Math.sin(t2) + Math.sin(ST * 5 + b.ph) * 3;
      var ang = Math.atan2(b.ry * 1.7 * Math.cos(t2), b.rx * Math.cos(t));
      var flap = 0.2 + 0.8 * Math.abs(Math.sin(ST * 12 + b.ph)),
        s = b.s;
      fctx.save();
      fctx.globalAlpha = a;
      fctx.translate(x, y);
      fctx.rotate(ang + Math.PI / 2);
      for (var side = 0; side < 2; side++) {
        fctx.save();
        fctx.scale(side ? -flap : flap, 1);
        wing(fctx, s);
        fctx.fillStyle = "hsla(" + b.h + ",85%,62%,.92)";
        fctx.fill();
        fctx.save();
        fctx.scale(0.55, 0.55);
        wing(fctx, s);
        fctx.fillStyle = "hsla(" + (b.h + 25) + ",95%,82%,.7)";
        fctx.fill();
        fctx.restore();
        wing(fctx, s);
        fctx.strokeStyle = "rgba(30,5,40,.55)";
        fctx.lineWidth = 0.8;
        fctx.stroke();
        fctx.restore();
      }
      fctx.strokeStyle = "#1b0a24";
      fctx.lineWidth = 1.6;
      fctx.lineCap = "round"; // body and antennae
      fctx.beginPath();
      fctx.moveTo(0, -s * 0.45);
      fctx.lineTo(0, s * 0.55);
      fctx.stroke();
      fctx.lineWidth = 0.7;
      fctx.beginPath();
      fctx.moveTo(0, -s * 0.45);
      fctx.quadraticCurveTo(-s * 0.15, -s * 0.8, -s * 0.3, -s * 0.85);
      fctx.moveTo(0, -s * 0.45);
      fctx.quadraticCurveTo(s * 0.15, -s * 0.8, s * 0.3, -s * 0.85);
      fctx.stroke();
      fctx.restore();
    });
    fctx.globalAlpha = 1;
  }

  // ---- main loop --------------------------------------------------------
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    ST += dt;
    if (!swayOn && !step(dt)) swayOn = true;
    // slow gusts: wind swells and fades, and every flower answers it with its own rhythm
    wind = 0.75 + 0.45 * Math.sin(ST * 0.23) + 0.25 * Math.sin(ST * 0.61 + 1);
    if (swayOn)
      G.forEach(function (g) {
        var a =
          (Math.sin(ST * g.f + g.ph) * 0.028 +
            Math.sin(ST * g.f * 2.3 + g.ph * 2) * 0.009) *
          wind;
        g.cv.style.transform =
          "skewX(" +
          (a * 57.3).toFixed(3) +
          "deg) scaleY(" +
          (1 + Math.sin(ST * g.f * 1.4 + g.ph) * 0.003).toFixed(4) +
          ")";
      });
    if (swayOn)
      fg.style.transform =
        "skewX(" + (Math.sin(ST * 0.9) * 0.5 * wind).toFixed(3) + "deg)";
    drawFx(dt);
    raf = requestAnimationFrame(frame);
  }

  function grow(seed) {
    cancelAnimationFrame(raf);
    swayOn = false;
    bursts = [];
    shoot = null;
    nextShoot = 6;
    bfT = 0;
    fg.style.transform = "";
    G.forEach(function (g) {
      g.cv.style.transform = "";
      g.ctx.clearRect(g.x0, g.y0, g.w, g.h);
    });
    build(seed);
    if (reduced) {
      while (step(1 / 30)) {}
      return;
    }
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function init() {
    size();
    parts = [];
    for (var i = 0; i < 40; i++) parts.push(newPart(true));
    petals = [];
    for (i = 0; i < 7; i++) petals.push(newPetal(true));
    var u = L.u,
      bf = [
        [-0.12, -0.08, 0.32, 0.2, 0.33, 280, 0],
        [0.14, 0.02, 0.3, 0.22, 0.28, 45, 2.1],
        [0, 0.12, 0.36, 0.16, 0.24, 200, 4.2],
      ];
    flies = bf.map(function (q) {
      return {
        cx: L.cx + q[0] * u,
        cy: L.cy + q[1] * u,
        rx: Math.min(q[2] * u, W * 0.42),
        ry: q[3] * u,
        sp: q[4],
        h: q[5],
        ph: q[6],
        s: Math.max(14, L.R * 0.15),
      };
    });
    twinks = [];
    for (i = 0; i < 24; i++)
      twinks.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.75,
        s: 3 + Math.random() * 5,
        f: 0.8 + Math.random() * 1.8,
        ph: Math.random() * 6.3,
      });
    grow(seed);
  }

  var seed = (Math.random() * 1e9) | 0; // a different bouquet every visit; use a fixed number for the same one each time
  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(init, 250);
  });
  init();
})();
