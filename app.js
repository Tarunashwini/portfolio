(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const mouse = { x: -9999, y: -9999 };

  /* ---------- Custom cursor (mouse users only) ---------- */
  if (finePointer && !reduce) {
    document.body.classList.add('has-cursor');
    const dot = document.querySelector('.cursor-dot');
    const ring = document.querySelector('.cursor-ring');
    const glow = document.querySelector('.cursor-glow');
    let rx = 0, ry = 0, gx = 0, gy = 0;

    addEventListener('mousemove', e => {
      mouse.x = e.clientX; mouse.y = e.clientY;
      dot.style.transform = `translate(${mouse.x}px, ${mouse.y}px)`;
    });
    addEventListener('mousedown', () => document.body.classList.add('cursor-down'));
    addEventListener('mouseup', () => document.body.classList.remove('cursor-down'));
    document.addEventListener('mouseleave', () => document.body.classList.remove('has-cursor'));
    document.addEventListener('mouseenter', () => document.body.classList.add('has-cursor'));
    document.addEventListener('mouseover', e => {
      document.body.classList.toggle('cursor-hover', !!e.target.closest('a, button, .tags li'));
    });

    (function follow() {
      rx += (mouse.x - rx) * 0.18; ry += (mouse.y - ry) * 0.18;
      gx += (mouse.x - gx) * 0.08; gy += (mouse.y - gy) * 0.08;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      glow.style.transform = `translate(${gx}px, ${gy}px)`;
      requestAnimationFrame(follow);
    })();
  } else {
    addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  }

  /* ---------- Card spotlight + gentle tilt ---------- */
  document.querySelectorAll('.card').forEach(card => {
    const tilt = card.classList.contains('tilt') && finePointer && !reduce;
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      card.style.setProperty('--mx', x + 'px');
      card.style.setProperty('--my', y + 'px');
      if (tilt) {
        const rxDeg = ((y / r.height) - 0.5) * -6;
        const ryDeg = ((x / r.width) - 0.5) * 6;
        card.style.transform = `perspective(800px) rotateX(${rxDeg}deg) rotateY(${ryDeg}deg) translateY(-4px)`;
      }
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });

  /* ---------- Rotating word in the intro ---------- */
  const rot = document.getElementById('rotator');
  if (rot && !reduce) {
    const words = ['quickly', 'safely', 'reliably', 'securely'];
    let i = 0;
    setInterval(() => {
      i = (i + 1) % words.length;
      rot.innerHTML = `<span class="grad-text">${words[i]}</span>`;
    }, 2200);
  }

  /* ---------- Scroll reveal ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((el, idx) => {
    el.style.transitionDelay = (el.dataset.delay || 0) + 'ms';
    io.observe(el);
  });

  /* ---------- Count-up numbers ---------- */
  const counters = document.querySelectorAll('[data-count]');
  const cio = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target, end = +el.dataset.count, suffix = el.dataset.suffix || '';
      const t0 = performance.now();
      const step = t => {
        const p = Math.min((t - t0) / 1200, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      reduce ? (el.textContent = end + suffix) : requestAnimationFrame(step);
      cio.unobserve(el);
    });
  }, { threshold: 0.5 });
  counters.forEach(c => cio.observe(c));

  /* ---------- Scroll progress + active nav link ---------- */
  const bar = document.querySelector('.progress');
  const links = [...document.querySelectorAll('.nav a')];
  const sections = links.map(a => document.querySelector(a.getAttribute('href')));
  const onScroll = () => {
    const h = document.documentElement;
    bar.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100 + '%';
    let current = -1;
    sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < 140) current = i; });
    links.forEach((a, i) => a.classList.toggle('active', i === current));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Connected-dots network behind the whole page ---------- */
  const canvas = document.getElementById('network');
  if (!canvas || reduce) return;
  const ctx = canvas.getContext('2d');
  const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b'];
  let w = 0, h, dpr, nodes = [], visible = true;

  function resize() {
    const widthChanged = innerWidth !== w;
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // only re-seed when the width changes (mobile address bars change the height while scrolling)
    if (!widthChanged && nodes.length) return;
    const count = Math.round(Math.min(90, (w * h) / 15000));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 2 + 1.2,
      c: colors[Math.floor(Math.random() * colors.length)]
    }));
  }

  function draw() {
    if (visible) {
      ctx.clearRect(0, 0, w, h);
      const mx = mouse.x, my = mouse.y;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx; a.y += a.vy;
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h) a.vy *= -1;

        // gently attracted to the cursor
        const dxm = mx - a.x, dym = my - a.y, dm = Math.hypot(dxm, dym);
        if (dm < 180) {
          a.x += dxm * 0.004; a.y += dym * 0.004;
          ctx.strokeStyle = hexA(a.c, (1 - dm / 180) * 0.55);
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mx, my); ctx.stroke();
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 120) {
            ctx.strokeStyle = `rgba(99, 102, 241, ${(1 - d / 120) * 0.18})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        ctx.fillStyle = hexA(a.c, 0.7);
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    requestAnimationFrame(draw);
  }

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }

  document.addEventListener('visibilitychange', () => { visible = !document.hidden; });
  addEventListener('resize', resize);
  resize();
  draw();
})();
