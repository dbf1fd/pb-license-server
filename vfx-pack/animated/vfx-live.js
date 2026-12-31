(function (global) {
  const EFFECTS = ['particles', 'spark', 'aurora', 'scan', 'lightning', 'plasma', 'bokeh', 'constellation'];

  function mount(target, name, opts) {
    const host = typeof target === 'string' ? document.querySelector(target) : target;
    if (!host) return null;
    const canvas = document.createElement('canvas');
    canvas.className = 'vfx-live-canvas';
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen;';
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const state = { name: name || 'particles', running: true, t: 0, parts: [], bolts: [] };
    const conf = Object.assign({ density: 1, color: '#c084fc' }, opts || {});

    function resize() {
      const r = host.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(r.width * dpr));
      canvas.height = Math.max(1, Math.floor(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed(r.width, r.height);
    }

    function seed(w, h) {
      const n = Math.round((state.name === 'spark' ? 140 : 70) * conf.density);
      state.parts = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.6,
        vy: -0.2 - Math.random() * 0.7,
        r: state.name === 'bokeh' ? 10 + Math.random() * 28 : 0.8 + Math.random() * 2.2,
        a: 0.25 + Math.random() * 0.7,
      }));
    }

    function drawParticles(w, h, spark) {
      ctx.clearRect(0, 0, w, h);
      for (const p of state.parts) {
        p.x += p.vx; p.y += p.vy;
        if (p.y < -10) p.y = h + 10;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * (spark ? 6 : 4));
        g.addColorStop(0, 'rgba(255,255,255,' + p.a + ')');
        g.addColorStop(0.35, conf.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (spark ? 6 : 4), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawBokeh(w, h) {
      ctx.clearRect(0, 0, w, h);
      for (const p of state.parts) {
        p.x += p.vx * 0.4; p.y += p.vy * 0.3;
        if (p.x < -40) p.x = w + 40;
        if (p.x > w + 40) p.x = -40;
        if (p.y < -40) p.y = h + 40;
        if (p.y > h + 40) p.y = -40;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, 'rgba(232,180,255,0.35)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawAurora(w, h) {
      ctx.clearRect(0, 0, w, h);
      for (let band = 0; band < 3; band++) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const y = 80 + band * 50 + Math.sin(x * 0.01 + state.t * 0.02 + band) * 24;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = band === 1 ? 'rgba(192,80,255,0.28)' : 'rgba(140,70,255,0.22)';
        ctx.lineWidth = 46;
        ctx.stroke();
      }
    }

    function drawScan(w, h) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(167,139,250,0.08)';
      for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
      const y = (state.t * 2.2) % (h + 40) - 20;
      const g = ctx.createLinearGradient(0, y - 24, 0, y + 24);
      g.addColorStop(0, 'rgba(192,132,252,0)');
      g.addColorStop(0.5, 'rgba(233,213,255,0.35)');
      g.addColorStop(1, 'rgba(192,132,252,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y - 24, w, 48);
    }

    function drawLightning(w, h) {
      ctx.clearRect(0, 0, w, h);
      if (Math.random() < 0.08) {
        const pts = [];
        let x = w * (0.2 + Math.random() * 0.6), y = 0;
        pts.push([x, y]);
        while (y < h) {
          x += (Math.random() - 0.5) * 50;
          y += 18 + Math.random() * 22;
          pts.push([x, y]);
        }
        state.bolts.push({ pts, life: 8 });
      }
      for (const b of state.bolts) {
        ctx.beginPath();
        b.pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
        ctx.strokeStyle = 'rgba(196,132,255,' + (b.life / 8) + ')';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#e9d5ff';
        ctx.shadowBlur = 16;
        ctx.stroke();
        ctx.shadowBlur = 0;
        b.life--;
      }
      state.bolts = state.bolts.filter((b) => b.life > 0);
    }

    function drawPlasma(w, h) {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) {
        const x = w * (0.5 + 0.35 * Math.sin(state.t * 0.01 + i));
        const y = h * (0.5 + 0.3 * Math.cos(state.t * 0.013 + i * 0.7));
        const g = ctx.createRadialGradient(x, y, 10, x, y, 180);
        g.addColorStop(0, 'rgba(168,85,247,0.22)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
    }

    function drawConstellation(w, h) {
      drawParticles(w, h, false);
      ctx.strokeStyle = 'rgba(221,214,254,0.18)';
      ctx.lineWidth = 1;
      for (let i = 0; i < state.parts.length; i++) {
        for (let j = i + 1; j < state.parts.length; j++) {
          const a = state.parts[i], b = state.parts[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 90) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
    }

    function frame() {
      if (!state.running) return;
      const w = host.clientWidth, h = host.clientHeight;
      state.t++;
      if (state.name === 'particles') drawParticles(w, h, false);
      else if (state.name === 'spark') drawParticles(w, h, true);
      else if (state.name === 'bokeh') drawBokeh(w, h);
      else if (state.name === 'aurora') drawAurora(w, h);
      else if (state.name === 'scan') drawScan(w, h);
      else if (state.name === 'lightning') drawLightning(w, h);
      else if (state.name === 'plasma') drawPlasma(w, h);
      else drawConstellation(w, h);
      requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(frame);
    return {
      stop() { state.running = false; canvas.remove(); window.removeEventListener('resize', resize); },
      canvas,
    };
  }

  function auto() {
    document.querySelectorAll('[data-vfx]').forEach((el) => mount(el, el.getAttribute('data-vfx')));
  }

  global.YoruVfx = { mount, auto, EFFECTS };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto);
  else auto();
})(window);
