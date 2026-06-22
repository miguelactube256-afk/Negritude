(() => {
  const root = document.documentElement;
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d", { alpha: true });
  const sections = [...document.querySelectorAll(".chapter")];
  const links = [...document.querySelectorAll(".topbar nav a")];
  const stepNumber = document.getElementById("stepNumber");
  const stepName = document.getElementById("stepName");
  const progressBar = document.getElementById("progressBar");
  const presentBtn = document.getElementById("presentBtn");

  let dpr = 1;
  let progress = 0;
  let activeIndex = 0;
  const particles = [];

  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const lerp = (a, b, t) => a + (b - a) * t;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
    updateScroll();
  }

  function seed() {
    particles.length = 0;
    const count = Math.floor(clamp(window.innerWidth / 4.5, 160, 310));

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        baseX: Math.random() * window.innerWidth,
        baseY: Math.random() * window.innerHeight,
        r: .45 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        z: Math.random(),
        vx: -.1 + Math.random() * .2,
        vy: -.08 + Math.random() * .16
      });
    }
  }

  function updateScroll() {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    progress = window.scrollY / max;
    root.style.setProperty("--progress", progress.toFixed(5));
    progressBar.style.width = `${progress * 100}%`;

    const center = window.scrollY + window.innerHeight * .5;
    let best = 0;
    let bestDistance = Infinity;

    sections.forEach((section, index) => {
      const sectionCenter = section.offsetTop + section.offsetHeight * .5;
      const distance = Math.abs(center - sectionCenter);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    });

    activeIndex = best;
    const active = sections[activeIndex];
    stepNumber.textContent = active?.dataset.step || "00";
    stepName.textContent = active?.dataset.name || "Abertura";

    links.forEach(link => {
      link.classList.toggle("active", link.getAttribute("href") === `#${active.id}`);
    });
  }

  function targetForParticle(p, index, time) {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const scene = activeIndex;

    if (scene === 0) {
      const a = p.phase + time * .00025 + progress * 7;
      const rad = 120 + p.z * 460;
      return [
        cx + Math.cos(a) * rad * (window.innerWidth / 1200),
        cy + Math.sin(a) * rad * .46
      ];
    }

    if (scene === 1) {
      const a = (index % 46) / 46 * Math.PI * 2 + time * .00018;
      return [
        cx + Math.cos(a) * (130 + p.z * 360),
        cy + Math.sin(a * 1.2) * (60 + p.z * 180)
      ];
    }

    if (scene === 2) {
      return [
        p.baseX + Math.sin(time * .00045 + p.phase) * 54,
        p.baseY + Math.cos(time * .00036 + p.phase) * 34
      ];
    }

    if (scene === 3) {
      const col = (index % 11) - 5;
      return [
        cx + col * 82 + Math.sin(time * .001 + index) * 50,
        cy + (p.z - .5) * window.innerHeight * .62
      ];
    }

    if (scene === 4) {
      const a = (index % 68) / 68 * Math.PI * 2 + time * .00016;
      return [
        cx + Math.cos(a) * window.innerWidth * .3,
        cy + Math.sin(a) * window.innerHeight * .22
      ];
    }

    return [
      cx + Math.sin(index * .23 + time * .001) * window.innerWidth * .32,
      cy + Math.cos(index * .19 + time * .001) * window.innerHeight * .22
    ];
  }

  function drawGlow(x, y, radius, alpha, color = "239, 215, 154") {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, `rgba(255,255,255,${alpha * .7})`);
    glow.addColorStop(.3, `rgba(${color},${alpha})`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  }

  function draw(time) {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.fillStyle = "#040404";
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

    drawGlow(window.innerWidth * .5, window.innerHeight * .45, window.innerWidth * .72, .06);
    drawGlow(window.innerWidth * (.28 + activeIndex * .08), window.innerHeight * .52, window.innerWidth * .54, .055 + activeIndex * .007, activeIndex % 2 ? "255,255,255" : "200,145,86");

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (let k = 0; k < 5; k++) {
      const y = window.innerHeight * (.18 + k * .17) + Math.sin(time * .00018 + k) * 40;
      ctx.beginPath();
      for (let x = -80; x <= window.innerWidth + 80; x += 56) {
        const yy = y + Math.sin(x * .006 + time * .00055 + k + activeIndex) * (28 + activeIndex * 4);
        if (x === -80) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.strokeStyle = "rgba(255,255,255,.026)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    particles.forEach((p, index) => {
      const [tx, ty] = targetForParticle(p, index, time);
      p.x = lerp(p.x, tx, .018) + p.vx;
      p.y = lerp(p.y, ty, .018) + p.vy;

      const pulse = .55 + Math.sin(time * .002 + p.phase) * .32;
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,244,220,${(.1 + p.z * .45) * pulse})`;
      ctx.arc(p.x, p.y, p.r * (.45 + p.z), 0, Math.PI * 2);
      ctx.fill();
    });

    const maxDistance = activeIndex === 4 ? 148 : 104;
    for (let i = 0; i < particles.length; i += 2) {
      for (let j = i + 1; j < particles.length; j += 12) {
        const a = particles[i];
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < maxDistance) {
          ctx.strokeStyle = `rgba(239,215,154,${(1 - distance / maxDistance) * .09})`;
          ctx.lineWidth = .75;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
    requestAnimationFrame(draw);
  }

  window.addEventListener("pointermove", event => {
    root.style.setProperty("--mx", `${event.clientX}px`);
    root.style.setProperty("--my", `${event.clientY}px`);
  }, { passive: true });

  document.querySelectorAll(".tilt").forEach(element => {
    element.addEventListener("pointermove", event => {
      const rect = element.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - .5;
      const py = (event.clientY - rect.top) / rect.height - .5;
      element.style.transform = `rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 9).toFixed(2)}deg)`;
    });

    element.addEventListener("pointerleave", () => {
      element.style.transform = "";
    });
  });

  presentBtn?.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (_) {
      // Fullscreen can be blocked by the browser; the page still works normally.
    }
  });

  let ticking = false;
  window.addEventListener("scroll", () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        updateScroll();
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });

  window.addEventListener("resize", resize, { passive: true });
  resize();
  requestAnimationFrame(draw);
})();
