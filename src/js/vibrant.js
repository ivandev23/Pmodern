// ── VIBRANT: efectos del rediseño ──
// Barra de progreso, brillo que sigue al cursor, parallax del hero, texto rotativo,
// tarjetas con inclinación 3D y reflejo, y botones magnéticos.
// Todo se desactiva con "reducir movimiento" y en pantallas táctiles cuando no aplica.
(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const lerp = (a, b, t) => a + (b - a) * t;

  // ── Barra de progreso de lectura ──
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  let maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  let progressPending = false;
  const paintProgress = () => {
    progressPending = false;
    bar.style.setProperty("--progress", maxScroll > 0 ? Math.min(1, window.scrollY / maxScroll).toFixed(4) : 0);
  };
  const updateProgress = () => {
    if (progressPending) return;
    progressPending = true;
    requestAnimationFrame(paintProgress);
  };
  const refreshScrollMetrics = () => {
    maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    updateProgress();
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", refreshScrollMetrics, { passive: true });
  window.addEventListener("load", refreshScrollMetrics, { passive: true });
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(refreshScrollMetrics).observe(document.body);
  }
  paintProgress();

  // ── Texto rotativo del hero (efecto máquina de escribir) ──
  const word = document.querySelector(".rotator-word");
  if (word) {
    const words = ["C# / .NET", "ASP.NET Core", "React", "Node.js", "TypeScript", "Python", "Docker"];
    if (reduced) {
      word.textContent = words.join(" · ");
      document.querySelector(".rotator-caret")?.remove();
    } else {
      let i = 0;
      let len = 0;
      let deleting = false;
      const step = () => {
        const target = words[i];
        len += deleting ? -1 : 1;
        word.textContent = target.slice(0, len);
        let delay = deleting ? 40 : 85;
        if (!deleting && len === target.length) {
          deleting = true;
          delay = 1600;
        } else if (deleting && len === 0) {
          deleting = false;
          i = (i + 1) % words.length;
          delay = 300;
        }
        setTimeout(step, delay);
      };
      word.textContent = "";
      setTimeout(step, 900);
    }
  }

  if (reduced || !finePointer) return;

  // ── Brillo que sigue al cursor + parallax del hero (solo puntero fino) ──
  const hero = document.getElementById("inicio");
  const orbit = document.querySelector(".hero-orbit");
  const glow = document.createElement("div");
  glow.className = "cursor-glow";
  glow.setAttribute("aria-hidden", "true");
  document.body.appendChild(glow);

  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let gx = mx;
  let gy = my;
  let heroX = 0;
  let heroY = 0;
  let tHeroX = 0;
  let tHeroY = 0;
  let rafId = 0;

  function tickLoop() {
    gx = lerp(gx, mx, 0.12);
    gy = lerp(gy, my, 0.12);
    glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
    heroX = lerp(heroX, tHeroX, 0.06);
    heroY = lerp(heroY, tHeroY, 0.06);
    if (hero) {
      hero.style.setProperty("--hx", `${(-heroX * 24).toFixed(2)}px`);
      hero.style.setProperty("--hy", `${(-heroY * 18).toFixed(2)}px`);
    }
    if (orbit) {
      orbit.style.setProperty("--ry", `${(heroX * 10).toFixed(2)}deg`);
      orbit.style.setProperty("--rx", `${(-heroY * 8).toFixed(2)}deg`);
    }
    const settled =
      Math.abs(gx - mx) < 0.05 &&
      Math.abs(gy - my) < 0.05 &&
      Math.abs(heroX - tHeroX) < 0.001 &&
      Math.abs(heroY - tHeroY) < 0.001;
    if (settled) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(tickLoop);
  }

  function wakeLoop() {
    if (!rafId) rafId = requestAnimationFrame(tickLoop);
  }

  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      mx = e.clientX;
      my = e.clientY;
      glow.classList.add("on");
      if (hero) {
        const r = hero.getBoundingClientRect();
        if (my >= r.top && my <= r.bottom) {
          tHeroX = (mx / window.innerWidth - 0.5) * 2;
          tHeroY = ((my - r.top) / r.height - 0.5) * 2;
          hero.style.setProperty("--sx", `${((mx - r.left) / r.width) * 100}%`);
          hero.style.setProperty("--sy", `${((my - r.top) / r.height) * 100}%`);
        }
      }
      wakeLoop();
    },
    { passive: true },
  );
  document.addEventListener("mouseleave", () => glow.classList.remove("on"));

  // ── Tarjetas con inclinación 3D y reflejo ──
  const tiltTargets = document.querySelectorAll(".project-card, .service-card, .plan-card, .stat, .profile-card");
  tiltTargets.forEach((el) => {
    el.setAttribute("data-tilt", "");
    const shine = document.createElement("span");
    shine.className = "shine";
    shine.setAttribute("aria-hidden", "true");
    el.appendChild(shine);
    const max = el.classList.contains("stat") ? 10 : el.classList.contains("plan-card") ? 4 : 6;
    let leaveTimer;

    el.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty("--mx", `${px * 100}%`);
      el.style.setProperty("--my", `${py * 100}%`);
      clearTimeout(leaveTimer);
      el.style.transition = "transform 0.12s ease-out, box-shadow 0.3s";
      el.style.transform = `perspective(900px) rotateX(${((0.5 - py) * max).toFixed(2)}deg) rotateY(${((px - 0.5) * max).toFixed(2)}deg) translateY(-6px)`;
    });
    el.addEventListener("pointerleave", () => {
      el.style.transition = "transform 0.7s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.3s";
      el.style.transform = "";
      leaveTimer = setTimeout(() => (el.style.transition = ""), 700);
    });
  });

  // ── Botones magnéticos ──
  document.querySelectorAll(".hero-btns .btn, .contact-btns .btn, .sp-actions .btn").forEach((b) => {
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2);
      const y = e.clientY - (r.top + r.height / 2);
      b.style.transform = `translate(${x * 0.22}px, ${y * 0.32}px)`;
    });
    b.addEventListener("pointerleave", () => {
      b.style.transform = "";
    });
  });
})();
