(function () {
  const IDS = ['essays', 'builds', 'contact'];
  const RAMP = ' .:-=+*#%@';
  const RING_GLYPHS = '-=+*';
  const DURATION = 880;
  const TRAVEL = 700;
  const STAGGER = 180;
  const PAIR = 0;
  const FADE = 1;
  const SPAWN = 2;

  const LIGHT = (() => {
    const v = [-0.55, -0.5, 0.67];
    const m = Math.hypot(v[0], v[1], v[2]);
    return v.map((c) => c / m);
  })();

  const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const palette = (s) => s.split(' ').map(hex);

  const PALETTE = {
    essays: palette('#6e3b2e #a65a3a #d99a5b #e8c9a0 #f2d3a2'),
    builds: palette('#23403f #4f7d78 #8fb8ad #cfe3d6'),
    ring: palette('#7d725f #b9a98c #e6dcc8'),
    contact: palette('#3d4a7a #7d8fc4 #b9c6e8 #eef3ff')
  };

  const STORM = hex('#c2563a');

  const WORD_COLOUR = {
    essays: hex('#f2d3a2'),
    builds: hex('#cfe3d6'),
    contact: hex('#eef3ff')
  };

  const SHADOW_STOPS = [[0, 0.55], [0.6, 0.35], [1, 0]];

  const WORD_LINES = {
    essays: ['research &', 'essays'],
    builds: ['builds'],
    contact: ['contact']
  };

  const PLACE = {
    essays: { desktop: { x: 0.26, y: 0.47, d: 340 }, mobile: { x: 0.36, y: 0.31, d: 184 } },
    builds: { desktop: { x: 0.69, y: 0.66, d: 196 }, mobile: { x: 0.64, y: 0.56, d: 116 } },
    contact: { desktop: { x: 0.85, y: 0.2, d: 150 }, mobile: { x: 0.33, y: 0.8, d: 96 } }
  };

  const TILT = (8 * Math.PI) / 180;
  const TILT_COS = Math.cos(TILT);
  const TILT_SIN = Math.sin(TILT);
  const RING_ANGLE = (-14 * Math.PI) / 180;
  const RING_COS = Math.cos(RING_ANGLE);
  const RING_SIN = Math.sin(RING_ANGLE);
  const RING_SQUASH = 0.34;
  const RING_DEPTH = Math.sqrt(1 - RING_SQUASH * RING_SQUASH);
  const STORM_AT = [Math.cos(-0.28) * Math.sin(-0.2), Math.sin(-0.28)];

  const CRATERS = (() => {
    let seed = 2024;
    const next = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    return Array.from({ length: 6 }, () => {
      const a = next() * Math.PI * 2;
      const d = Math.sqrt(next()) * 0.68;
      return { x: Math.cos(a) * d, y: Math.sin(a) * d, r: 0.12 + next() * 0.16 };
    });
  })();

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const scale = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const glyph = (b) => RAMP[clamp(Math.round(Math.max(b, 0.34) * 9), 0, 9)];
  const rgb = (c, a) => {
    const base = `${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])}`;
    return a >= 1 ? `rgb(${base})` : `rgba(${base},${a.toFixed(3)})`;
  };

  const sample = (list, t) => {
    const x = clamp(t, 0, 1) * (list.length - 1);
    const i = Math.min(Math.floor(x), list.length - 2);
    return mix(list[i], list[i + 1], x - i);
  };

  const sphere = (dx, dy) => {
    const r2 = dx * dx + dy * dy;
    if (r2 > 1) return null;
    const z = Math.sqrt(1 - r2);
    const lit = Math.max(0, dx * LIGHT[0] + dy * LIGHT[1] + z * LIGHT[2]);
    return { z, b: Math.max(0.2, 0.06 + 0.94 * lit) };
  };

  const shadeEssays = (dx, dy) => {
    const s = sphere(dx, dy);
    if (!s) return null;
    const xr = dx * TILT_COS + dy * TILT_SIN;
    const yr = -dx * TILT_SIN + dy * TILT_COS;
    const lat = Math.asin(clamp(yr, -1, 1));
    const lon = Math.atan2(xr, s.z);
    const band = 0.5 + 0.5 * Math.sin(lat * 11 + 0.6 * Math.sin(lon * 3));
    let col = sample(PALETTE.essays, Math.max(0.3, lerp(s.b, band, 0.5)));
    const q = Math.pow((xr - STORM_AT[0]) / 0.22, 2) + Math.pow((yr - STORM_AT[1]) / 0.12, 2);
    if (q < 1) col = mix(col, scale(STORM, 0.35 + 0.65 * s.b), clamp((1 - q) * 3, 0, 1));
    return { ch: glyph(s.b), col };
  };

  const shadeWorks = (dx, dy) => {
    const s = sphere(dx, dy);
    const u = dx * RING_COS + dy * RING_SIN;
    const v = -dx * RING_SIN + dy * RING_COS;
    const rho = Math.hypot(u, v / RING_SQUASH);
    const onRing =
      rho >= 1.3 && rho <= 2.2 && (rho < 1.68 || rho > 1.78) && !(s && v < 0);

    if (onRing) {
      let b = 0.62 + 0.25 * Math.sin(rho * 9);
      const depth = (RING_DEPTH * v) / RING_SQUASH;
      const along = dx * LIGHT[0] + dy * LIGHT[1] + depth * LIGHT[2];
      if (along < 0 && dx * dx + dy * dy + depth * depth - along * along < 1) b *= 0.35;
      const col = scale(sample(PALETTE.ring, (rho - 1.3) / 0.9), 0.75 + 0.25 * b);
      return { ch: RING_GLYPHS[clamp(Math.floor(b * 4), 0, 3)], col };
    }

    if (!s) return null;
    const lat = Math.asin(clamp(v, -1, 1));
    const lon = Math.atan2(u, s.z);
    const band = 0.5 + 0.5 * Math.sin(lat * 9 + 0.5 * Math.sin(lon * 2));
    return { ch: glyph(s.b), col: sample(PALETTE.builds, Math.max(0.3, lerp(s.b, band, 1 / 3))) };
  };

  const shadeContact = (dx, dy, rim) => {
    const s = sphere(dx, dy);
    if (!s) return null;
    let b = s.b;
    for (const c of CRATERS) {
      const d = Math.hypot(dx - c.x, dy - c.y);
      if (d < c.r) {
        b *= 0.55;
        break;
      }
      if (d < c.r + rim) {
        b *= 1.15;
        break;
      }
    }
    b = Math.min(b, 1);
    return { ch: glyph(b), col: sample(PALETTE.contact, Math.max(0.3, b)) };
  };

  const SHADERS = { essays: shadeEssays, builds: shadeWorks, contact: shadeContact };

  const canvas = document.getElementById('planets');
  const ctx = canvas.getContext('2d');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const planets = {};
  const measure = document.createElement('canvas').getContext('2d');

  let vw = 0;
  let vh = 0;
  let dpr = 1;
  let mobile = false;
  let cw = 6;
  let ch = 10;
  let fontPx = 10;
  let ready = false;
  let raf = 0;
  let last = 0;
  let resizeTimer = 0;

  IDS.forEach((id) => {
    planets[id] = {
      id,
      link: document.getElementById(`planet-${id}`),
      label: document.querySelector(`.label[data-for="${id}"]`),
      p: 0,
      target: 0,
      waiters: [],
      cells: [],
      box: null,
      wbox: null,
      cache: null,
      particles: null
    };
  });

  const monoFont = () => `${fontPx}px "PT Mono", monospace`;

  const generate = (pl) => {
    const ext = (pl.id === 'builds' ? 2.25 : 1.02) * pl.R;
    const i0 = Math.floor((pl.cx - ext) / cw);
    const i1 = Math.ceil((pl.cx + ext) / cw);
    const j0 = Math.floor((pl.cy - ext) / ch);
    const j1 = Math.ceil((pl.cy + ext) / ch);
    const shade = SHADERS[pl.id];
    const rim = cw / pl.R;
    const cells = [];
    for (let j = j0; j < j1; j++) {
      for (let i = i0; i < i1; i++) {
        const x = (i + 0.5) * cw;
        const y = (j + 0.5) * ch;
        const out = shade((x - pl.cx) / pl.R, (y - pl.cy) / pl.R, rim);
        if (out && out.ch !== ' ') cells.push({ x, y, ch: out.ch, col: out.col });
      }
    }
    pl.cells = cells;
    const sx = (pl.id === 'builds' ? 2.3 : 1.5) * pl.R;
    const sy = (pl.id === 'builds' ? 1.38 : 1.5) * pl.R;
    const x0 = Math.floor(Math.min(i0 * cw, pl.cx - sx));
    const y0 = Math.floor(Math.min(j0 * ch, pl.cy - sy));
    const x1 = Math.ceil(Math.max(i1 * cw, pl.cx + sx));
    const y1 = Math.ceil(Math.max(j1 * ch, pl.cy + sy));
    pl.box = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };

  const shadow = (g, x, y, rx, ry, alpha) => {
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    SHADOW_STOPS.forEach(([at, a]) => grad.addColorStop(at, `rgba(5,6,12,${(a * alpha).toFixed(3)})`));
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };

  const restShadow = (pl, g, ox, oy, alpha) => {
    const builds = pl.id === 'builds';
    const rx = (builds ? 2.3 : 1.5) * pl.R;
    shadow(g, pl.cx - ox, pl.cy - oy, rx, builds ? rx * 0.6 : rx, alpha);
  };

  const renderCache = (pl) => {
    const c = document.createElement('canvas');
    c.width = Math.ceil(pl.box.w * dpr);
    c.height = Math.ceil(pl.box.h * dpr);
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    g.font = monoFont();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    restShadow(pl, g, pl.box.x, pl.box.y, 1);
    for (const cell of pl.cells) {
      g.fillStyle = rgb(cell.col, 1);
      g.fillText(cell.ch, cell.x - pl.box.x, cell.y - pl.box.y);
    }
    pl.cache = c;
  };

  const buildWord = (pl) => {
    const lines = WORD_LINES[pl.id];
    const airy = pl.id === 'contact';
    const weight = airy ? 700 : 800;
    const gap = airy ? 16 : 6;
    const width = mobile ? vw - 48 : Math.min(Math.max(2.2 * pl.d, airy ? 600 : 440), vw - 48);
    measure.font = `${weight} 100px "Inter", sans-serif`;
    const advance = (t) => [...t].map((l) => measure.measureText(l).width + gap);
    const span = (t) => advance(t).reduce((a, b) => a + b, 0) - gap;
    const widest = Math.max(...lines.map(span));
    const size = (width / widest) * 100;
    const lineHeight = size * 0.95;
    const cols = Math.ceil(width / cw) + 2;
    const rows = Math.ceil((lines.length * lineHeight) / ch) + 2;
    const c = document.createElement('canvas');
    c.width = cols * cw;
    c.height = rows * ch;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.font = `${weight} ${size}px "Inter", sans-serif`;
    g.fillStyle = '#fff';
    g.textBaseline = 'middle';
    const top = (c.height - lines.length * lineHeight) / 2;
    g.textAlign = 'left';
    lines.forEach((t, i) => {
      const steps = advance(t);
      let x = (c.width - (steps.reduce((a, b) => a + b, 0) - gap) * (size / 100)) / 2;
      [...t].forEach((l, n) => {
        g.fillText(l, x, top + lineHeight * (i + 0.5));
        x += steps[n] * (size / 100);
      });
    });
    const data = g.getImageData(0, 0, c.width, c.height).data;

    const found = [];
    let minC = Infinity;
    let maxC = -Infinity;
    let minR = Infinity;
    let maxR = -Infinity;
    for (let r = 0; r < rows; r++) {
      for (let q = 0; q < cols; q++) {
        let sum = 0;
        for (let y = 0; y < ch; y++) {
          let k = ((r * ch + y) * c.width + q * cw) * 4 + 3;
          for (let x = 0; x < cw; x++, k += 4) sum += data[k];
        }
        const coverage = sum / (cw * ch * 255);
        if (coverage >= 0.35) {
          found.push({ col: q, row: r, a: coverage >= 0.62 ? 1 : 0.7 });
          minC = Math.min(minC, q);
          maxC = Math.max(maxC, q);
          minR = Math.min(minR, r);
          maxR = Math.max(maxR, r);
        }
      }
    }

    let ox = Math.round((pl.cx - ((minC + maxC + 1) / 2) * cw) / cw);
    let oy = Math.round((pl.cy - ((minR + maxR + 1) / 2) * ch) / ch);
    ox = Math.max(ox, Math.ceil((24 - minC * cw) / cw));
    ox = Math.min(ox, Math.floor((vw - 24 - (maxC + 1) * cw) / cw));
    oy = Math.max(oy, Math.ceil((24 - minR * ch) / ch));
    oy = Math.min(oy, Math.floor((vh - 24 - (maxR + 1) * ch) / ch));

    pl.wbox = {
      x: (ox + minC) * cw,
      y: (oy + minR) * ch,
      w: (maxC - minC + 1) * cw,
      h: (maxR - minR + 1) * ch
    };

    return found.map((f) => ({
      x: (ox + f.col + 0.5) * cw,
      y: (oy + f.row + 0.5) * ch,
      ch: '#',
      a: f.a
    }));
  };

  const byPosition = (a, b) => a.x - b.x || a.y - b.y;

  const buildParticles = (pl) => {
    const src = pl.cells
      .map((c) => ({ hx: c.x, hy: c.y, ch: c.ch, col: c.col }))
      .sort((a, b) => a.hx - b.hx || a.hy - b.hy);
    const tgt = buildWord(pl).sort(byPosition);
    const np = src.length;
    const nw = tgt.length;
    const taken = new Array(nw).fill(false);
    const out = [];

    src.forEach((s, i) => {
      const j = Math.round((i * nw) / np);
      s.delay = STAGGER * (i / np);
      if (j < nw && !taken[j]) {
        taken[j] = true;
        s.kind = PAIR;
        s.tx = tgt[j].x;
        s.ty = tgt[j].y;
        s.wch = tgt[j].ch;
        s.wa = tgt[j].a;
      } else {
        const a = Math.atan2(s.hy - pl.cy, s.hx - pl.cx);
        s.kind = FADE;
        s.tx = s.hx + Math.cos(a) * 24;
        s.ty = s.hy + Math.sin(a) * 24;
        s.wch = s.ch;
        s.wa = 1;
      }
      out.push(s);
    });

    tgt.forEach((t, j) => {
      if (taken[j]) return;
      const base = src[Math.floor(Math.random() * np)];
      out.push({
        hx: base.hx,
        hy: base.hy,
        ch: base.ch,
        col: base.col,
        kind: SPAWN,
        tx: t.x,
        ty: t.y,
        wch: t.ch,
        wa: t.a,
        delay: STAGGER * (j / nw)
      });
    });

    pl.particles = out;
  };

  const drawParticles = (pl) => {
    if (!pl.particles) buildParticles(pl);
    const time = pl.p * DURATION;
    const k = ease(pl.p);
    restShadow(pl, ctx, 0, 0, 1 - k);
    const wb = pl.wbox;
    shadow(ctx, wb.x + wb.w / 2, wb.y + wb.h / 2, 0.65 * wb.w, 0.8 * wb.h, k);
    if (pl.id === 'contact') shadow(ctx, wb.x + wb.w / 2, wb.y + wb.h / 2, 0.6 * wb.w, 0.9 * wb.h, k);
    const wc = WORD_COLOUR[pl.id];
    ctx.font = monoFont();
    for (const q of pl.particles) {
      const t = clamp((time - q.delay) / TRAVEL, 0, 1);
      const e = ease(t);
      const alpha = q.kind === SPAWN ? e * q.wa : q.kind === FADE ? 1 - e : lerp(1, q.wa, e);
      if (alpha <= 0.01) continue;
      const glyphChar = t < 0.5 ? q.ch : q.wch;
      if (glyphChar === ' ') continue;
      const col = q.kind === FADE ? q.col : mix(q.col, wc, e);
      ctx.fillStyle = rgb(col, alpha);
      const px = lerp(q.hx, q.tx, e);
      const py = lerp(q.hy, q.ty, e);
      ctx.fillText(glyphChar, px, py);
      if (t >= 0.5 && q.kind !== FADE) ctx.fillText(glyphChar, px + 0.6, py);
    }
  };

  const draw = () => {
    if (!ready) return;
    ctx.clearRect(0, 0, vw, vh);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const id of IDS) {
      const pl = planets[id];
      if (pl.p === 0) {
        if (pl.cache) ctx.drawImage(pl.cache, pl.box.x, pl.box.y, pl.box.w, pl.box.h);
      } else {
        drawParticles(pl);
      }
    }
  };

  const settle = (pl) => {
    const waiters = pl.waiters;
    pl.waiters = [];
    waiters.forEach((resolve) => resolve(pl.p));
  };

  const tick = (now) => {
    const dt = Math.min(now - last, 50);
    last = now;
    let active = false;
    for (const id of IDS) {
      const pl = planets[id];
      if (pl.p === pl.target) continue;
      const step = dt / DURATION;
      pl.p = pl.target > pl.p ? Math.min(pl.target, pl.p + step) : Math.max(pl.target, pl.p - step);
      if (pl.p === pl.target) settle(pl);
      else active = true;
    }
    draw();
    raf = active ? requestAnimationFrame(tick) : 0;
  };

  const morph = (id, on, instant) => {
    const pl = planets[id];
    if (!pl) return Promise.resolve(0);
    pl.target = on ? 1 : 0;
    if (pl.p === pl.target) return Promise.resolve(pl.p);
    if (instant || reduceMotion.matches) {
      pl.p = pl.target;
      settle(pl);
      draw();
      return Promise.resolve(pl.p);
    }
    return new Promise((resolve) => {
      pl.waiters.push(resolve);
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    });
  };

  const layout = () => {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    mobile = vw <= 600;
    cw = mobile ? 5 : 6;
    ch = mobile ? 8 : 10;
    fontPx = mobile ? 8 : 10;
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const k = Math.min(vw / 1440, vh / 900);
    for (const id of IDS) {
      const pl = planets[id];
      const spec = PLACE[id];
      const m = mobile ? spec.mobile : spec.desktop;
      pl.d = mobile ? m.d : Math.max(spec.mobile.d, m.d * k);
      pl.R = pl.d / 2;
      pl.cx = m.x * vw;
      pl.cy = m.y * vh;
      const hit = Math.max(pl.d, 64);
      pl.link.style.width = `${hit}px`;
      pl.link.style.height = `${hit}px`;
      pl.link.style.left = `${pl.cx - hit / 2}px`;
      pl.link.style.top = `${pl.cy - hit / 2}px`;
      pl.label.style.left = `${pl.cx}px`;
      pl.label.style.top = `${pl.cy + pl.R + 14}px`;
      pl.particles = null;
      if (ready) {
        generate(pl);
        renderCache(pl);
      }
    }
    draw();
  };

  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layout, 150);
  });

  const box = (id) => {
    const pl = planets[id];
    if (!pl.particles) buildParticles(pl);
    return { ...pl.wbox };
  };

  window.Planets = { morph, layout, box };

  layout();

  Promise.allSettled([
    document.fonts.load('10px "PT Mono"'),
    document.fonts.load('800 100px "Inter"')
  ]).then(() => {
    ready = true;
    layout();
  });
})();
