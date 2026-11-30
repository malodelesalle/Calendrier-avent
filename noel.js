/* =========================================================
   Animation spéciale du 24 décembre
   Étoile dorée, « Joyeux Noël » lettre par lettre, feu d'artifice.
   On touche l'écran pour continuer, puis l'évangile s'affiche.
   ========================================================= */
function animationNoel(quandFini) {
  const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Étoile à 5 branches calculée (centre 50,52 ; branches longues 46, creux 19)
  const points = [];
  for (let k = 0; k < 10; k++) {
    const r = k % 2 ? 19 : 46;
    const a = (-90 + k * 36) * Math.PI / 180;
    points.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(52 + r * Math.sin(a)).toFixed(1)}`);
  }
  const lettres = "Joyeux Noël".split("")
    .map((c, i) => `<span style="--i:${i}">${c === " " ? "&nbsp;" : c}</span>`).join("");

  const voile = document.createElement("div");
  voile.className = "noel";
  voile.setAttribute("role", "dialog");
  voile.setAttribute("aria-label", "Joyeux Noël");
  voile.innerHTML = `
    <canvas class="noel-feux" aria-hidden="true"></canvas>
    <div class="noel-centre">
      <div class="noel-rayons" aria-hidden="true"></div>
      <svg class="noel-etoile" viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <linearGradient id="noel-or" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#fff6cf"/>
            <stop offset=".5" stop-color="#f3d886"/>
            <stop offset="1" stop-color="#c8962e"/>
          </linearGradient>
        </defs>
        <polygon points="${points.join(" ")}" fill="url(#noel-or)"/>
      </svg>
      <h2 class="noel-titre">${lettres}</h2>
      <p class="noel-sous-titre">La dernière case est ouverte. Bon réveillon !</p>
      <p class="noel-aide">Touche l'écran pour continuer</p>
    </div>`;
  document.body.appendChild(voile);

  /* ---------- Feu d'artifice ---------- */
  const cv = voile.querySelector(".noel-feux");
  const ctx = cv.getContext("2d");
  const couleurs = ["#f3d886", "#ffffff", "#e2453c", "#d8a841", "#8fd99a", "#ffd9a0"];
  let L, H, raf = 0, fini = false;
  let fusees = [], eclats = [], paillettes = [];

  function taille() {
    const d = window.devicePixelRatio || 1;
    L = innerWidth; H = innerHeight;
    cv.width = L * d; cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }

  function lancer() {
    const echelle = H / 800;
    fusees.push({
      x: L * (0.15 + Math.random() * 0.7),
      y: H + 10,
      vy: -(8 + Math.random() * 3) * echelle,
      cible: H * (0.12 + Math.random() * 0.33),
      couleur: couleurs[Math.floor(Math.random() * couleurs.length)],
    });
  }

  function exploser(f) {
    const nb = 60 + Math.floor(Math.random() * 30);
    const force = Math.min(L, H) / 160;
    for (let i = 0; i < nb; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.4 + Math.random() * 0.6) * force;
      eclats.push({
        x: f.x, y: f.y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        vie: 1, usure: 0.010 + Math.random() * 0.012,
        couleur: Math.random() < 0.25 ? "#ffffff" : f.couleur,
      });
    }
  }

  for (let i = 0; i < 50; i++) {
    paillettes.push({ x: Math.random(), y: Math.random(), v: 0.0006 + Math.random() * 0.0012, t: Math.random() * 6, r: 0.6 + Math.random() * 1.4 });
  }

  let prochain = 900, debut = performance.now();
  function anime(t) {
    if (fini) return;
    const ecoule = t - debut;
    if (ecoule > prochain) {
      lancer();
      if (Math.random() < 0.35) lancer();
      prochain = ecoule + 450 + Math.random() * 650;
    }

    // Efface doucement l'image précédente pour laisser des traînées lumineuses
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,.2)";
    ctx.fillRect(0, 0, L, H);
    ctx.globalCompositeOperation = "lighter";

    fusees = fusees.filter((f) => {
      f.y += f.vy;
      ctx.fillStyle = "#fff3c8";
      ctx.beginPath(); ctx.arc(f.x, f.y, 2, 0, Math.PI * 2); ctx.fill();
      if (f.y <= f.cible) { exploser(f); return false; }
      return true;
    });

    eclats = eclats.filter((e) => {
      e.vx *= 0.975; e.vy = e.vy * 0.975 + 0.045;
      e.x += e.vx; e.y += e.vy;
      e.vie -= e.usure;
      if (e.vie <= 0) return false;
      ctx.globalAlpha = e.vie;
      ctx.fillStyle = e.couleur;
      ctx.beginPath(); ctx.arc(e.x, e.y, 1.8, 0, Math.PI * 2); ctx.fill();
      return true;
    });

    // Pluie de paillettes dorées qui scintillent
    paillettes.forEach((p) => {
      p.y += p.v; p.t += 0.08;
      if (p.y > 1.02) { p.y = -0.02; p.x = Math.random(); }
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(p.t);
      ctx.fillStyle = "#f3d886";
      ctx.beginPath(); ctx.arc(p.x * L, p.y * H, p.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;

    raf = requestAnimationFrame(anime);
  }

  if (!calme) {
    taille();
    addEventListener("resize", taille);
    raf = requestAnimationFrame(anime);
  }

  /* ---------- Fermeture ---------- */
  const ouvertA = performance.now();
  voile.addEventListener("click", () => {
    if (fini || performance.now() - ouvertA < 1500) return; // évite de fermer par un toucher accidentel
    fini = true;
    cancelAnimationFrame(raf);
    removeEventListener("resize", taille);
    voile.classList.add("sortie");
    setTimeout(() => { voile.remove(); quandFini && quandFini(); }, 550);
  });
}
