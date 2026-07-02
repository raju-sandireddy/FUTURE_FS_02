(function () {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let particles = [];
  let mouse = { x: 0, y: 0 };
  let animationId;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initParticles();
  }

  function initParticles() {
    const count = Math.min(80, Math.floor((canvas.width * canvas.height) / 15000));
    particles = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        z: Math.random() * 1000,
        size: Math.random() * 2 + 0.5,
        speedX: (Math.random() - 0.5) * 0.3,
        speedY: (Math.random() - 0.5) * 0.3,
        speedZ: Math.random() * 0.5 + 0.2,
        hue: Math.random() > 0.5 ? 190 : 280,
      });
    }
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles.sort((a, b) => a.z - b.z);

    for (const p of particles) {
      p.z -= p.speedZ;
      if (p.z <= 0) {
        p.z = 1000;
        p.x = Math.random() * canvas.width;
        p.y = Math.random() * canvas.height;
      }

      const perspective = 500 / (500 + p.z);
      const sx = (p.x - canvas.width / 2) * perspective + canvas.width / 2 + (mouse.x - canvas.width / 2) * perspective * 0.02;
      const sy = (p.y - canvas.height / 2) * perspective + canvas.height / 2 + (mouse.y - canvas.height / 2) * perspective * 0.02;
      const size = p.size * perspective * 2;
      const alpha = Math.min(0.6, perspective * 0.8);

      ctx.beginPath();
      ctx.arc(sx, sy, size, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, 80%, 65%, ${alpha})`;
      ctx.fill();
    }

    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i];
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 120) {
          const pa = 500 / (500 + a.z);
          const pb = 500 / (500 + b.z);
          const ax = (a.x - canvas.width / 2) * pa + canvas.width / 2;
          const ay = (a.y - canvas.height / 2) * pa + canvas.height / 2;
          const bx = (b.x - canvas.width / 2) * pb + canvas.width / 2;
          const by = (b.y - canvas.height / 2) * pb + canvas.height / 2;

          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.strokeStyle = `rgba(0, 212, 255, ${0.06 * (1 - dist / 120)})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }

    animationId = requestAnimationFrame(draw);
  }

  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  window.addEventListener('resize', resize);
  resize();
  draw();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(animationId);
    } else {
      draw();
    }
  });
})();
