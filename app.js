(() => {
  "use strict";

  /* ---------- Disposition : ordre mélangé, comme un vrai calendrier ---------- */
  // 1 grande case (le 24) + 3 cases larges : la grille tombe juste en 3, 5 ou 6 colonnes.
  const DISPOSITION = [
    { n: 7 }, { n: 15 }, { n: 24, taille: "grande" }, { n: 3 }, { n: 11 }, { n: 19 },
    { n: 1 }, { n: 9, taille: "large" }, { n: 22 }, { n: 14 }, { n: 5 }, { n: 18 },
    { n: 2, taille: "large" }, { n: 20 }, { n: 12 }, { n: 8 }, { n: 23 },
    { n: 16, taille: "large" }, { n: 4 }, { n: 10 }, { n: 21 }, { n: 6 }, { n: 13 }, { n: 17 },
  ];
  const THEMES = 5;

  /* ---------- Date ---------- */
  const params = new URLSearchParams(location.search);

  // Mode test : ?date=2026-12-10 (ou #date-2026-12-10) pour simuler une date,
  // ?reset (ou #reset) pour tout refermer
  const hash = location.hash.slice(1);
  const hashDate = (hash.match(/date-(\d{4}-\d{2}-\d{2})/) || [])[1];
  addEventListener("hashchange", () => location.reload());

  function aujourdhui() {
    const forcee = params.get("date") || hashDate;
    if (forcee) {
      const [a, m, j] = forcee.split("-").map(Number);
      return new Date(a, m - 1, j);
    }
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  const AUJ = aujourdhui();
  const dateCase = (n) => new Date(ANNEE, 11, n);
  const estOuvrable = (n) => acces || AUJ >= dateCase(n);
  const joursEntre = (a, b) => Math.round((b - a) / 86400000);
  const estAujourdhui = (n) => AUJ.getTime() === dateCase(n).getTime();

  /* ---------- Sauvegarde des cases ouvertes ---------- */
  const CLE = `calendrier-avent-${ANNEE}`;
  let ouvertes = new Set();
  try {
    if (params.has("reset") || hash.includes("reset")) localStorage.removeItem(CLE);
    ouvertes = new Set(JSON.parse(localStorage.getItem(CLE) || "[]"));
  } catch (e) { /* stockage indisponible : on repart de zéro */ }
  // Les bonus déjà grattés (pour qu'ils restent découverts)
  let grattes = new Set();
  try { grattes = new Set(JSON.parse(localStorage.getItem(`${CLE}-grattes`) || "[]")); } catch (e) {}
  const sauverGrattes = () => {
    try { localStorage.setItem(`${CLE}-grattes`, JSON.stringify([...grattes])); } catch (e) {}
  };

  const sauver = () => {
    try { localStorage.setItem(CLE, JSON.stringify([...ouvertes])); } catch (e) {}
  };

  /* ---------- Accès à toutes les cases (avec code) ---------- */
  const CODE_ACCES = "2026";
  const CLE_ACCES = `${CLE}-acces`;
  let acces = false;
  try { acces = localStorage.getItem(CLE_ACCES) === "oui"; } catch (e) {}

  const boutonAcces = document.getElementById("bouton-acces");
  const fenetreCode = document.getElementById("fenetre-code");
  const champCode = document.getElementById("code");
  const erreurCode = document.getElementById("erreur-code");

  function majBoutonAcces() {
    boutonAcces.textContent = acces
      ? "Toutes les cases sont débloquées · Reverrouiller"
      : "Accès à toutes les cases";
  }
  function enregistrerAcces() {
    try { acces ? localStorage.setItem(CLE_ACCES, "oui") : localStorage.removeItem(CLE_ACCES); } catch (e) {}
    majBoutonAcces();
  }

  boutonAcces.addEventListener("click", () => {
    if (acces) {
      acces = false;
      enregistrerAcces();
      toast("Les cases suivent à nouveau le calendrier");
      return;
    }
    champCode.value = "";
    erreurCode.hidden = true;
    fenetreCode.showModal();
    champCode.focus();
  });
  document.getElementById("form-code").addEventListener("submit", (e) => {
    e.preventDefault();
    if (champCode.value.trim() === CODE_ACCES) {
      acces = true;
      enregistrerAcces();
      fenetreCode.close();
      toast("Toutes les cases sont débloquées");
    } else {
      erreurCode.hidden = false;
      champCode.classList.remove("secoue");
      void champCode.offsetWidth;
      champCode.classList.add("secoue");
      champCode.select();
    }
  });
  document.getElementById("fermer-code").addEventListener("click", () => fenetreCode.close());
  fenetreCode.addEventListener("click", (e) => { if (e.target === fenetreCode) fenetreCode.close(); });
  majBoutonAcces();

  /* ---------- Construction de la grille ---------- */
  const grille = document.getElementById("grille");
  const contenu = (n) => CASES[n] || { titre: `Case n°${n}`, texte: "" };

  DISPOSITION.forEach(({ n, taille }, i) => {
    const b = document.createElement("button");
    b.className = `case t${(n * 7 + i) % THEMES}` + (taille ? ` taille-${taille}` : "");
    b.dataset.jour = n;
    b.setAttribute("aria-label", `Case du ${n} décembre`);
    b.innerHTML = `
      <span class="interieur">${n}</span>
      <span class="porte">
        <span class="recto"><span class="numero">${n}</span></span>
        <span class="verso"></span>
      </span>`;
    if (ouvertes.has(n)) b.classList.add("ouverte");
    if (estAujourdhui(n)) b.classList.add("aujourdhui");
    b.addEventListener("click", () => cliquer(b, n));
    grille.appendChild(b);
  });

  /* ---------- Interaction ---------- */
  function cliquer(el, n) {
    if (ouvertes.has(n)) return afficher(n);

    if (!estOuvrable(n)) {
      el.classList.remove("secoue");
      void el.offsetWidth; // relance l'animation
      el.classList.add("secoue");
      const j = joursEntre(AUJ, dateCase(n));
      toast(j === 1
        ? `Tu es une petite curieuse ! Patience… cette case s'ouvre demain !`
        : `Tu es une petite curieuse ! Patience… cette case s'ouvre le ${n} décembre (dans ${j} jours)`);
      return;
    }

    ouvertes.add(n);
    sauver();
    el.classList.add("ouverte");
    etincelles(el);
    majProgression();
    majCompteARebours();
    if (n === 24 && typeof animationNoel === "function") {
      setTimeout(() => animationNoel(() => afficher(n)), 600); // grande animation de Noël
    } else {
      setTimeout(() => afficher(n), 750);
    }
  }

  // Protège le texte (pour qu'il ne soit pas lu comme du code HTML),
  // puis affiche les numéros de verset en petit : "21 Au même moment" → ²¹ Au même moment
  function mettreEnForme(texte) {
    const sur = texte.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return sur.replace(/(^|\s)(\d{1,3})(?=\s)/gm, '$1<sup class="verset">$2</sup>');
  }

  const fenetre = document.getElementById("fenetre");
  function afficher(n) {
    const c = contenu(n);
    document.getElementById("carte-date").textContent = `Évangile du ${n === 1 ? "1er" : n} décembre`;
    document.getElementById("carte-titre").textContent = c.titre || "";
    document.getElementById("carte-texte").innerHTML = mettreEnForme(c.texte || "");
    document.querySelector("#fenetre .carte").scrollTop = 0; // on repart du haut du texte

    const img = document.getElementById("carte-image");
    img.hidden = !c.image;
    if (c.image) img.src = c.image;

    const lien = document.getElementById("carte-lien");
    lien.hidden = !c.lien;
    if (c.lien) { lien.href = c.lien.url; lien.textContent = c.lien.texte || "Découvrir"; }

    fenetre.showModal();
    preparerBonus(n, c.bonus);
  }

  /* ---------- Bonus du jour à gratter ---------- */
  const zoneBonus = document.getElementById("bonus");
  const raccourciBonus = document.getElementById("bonus-raccourci");
  const canvasGrattage = document.getElementById("grattage");
  const aideBonus = document.getElementById("bonus-aide");
  const ctxG = canvasGrattage.getContext("2d");
  let jourBonus = null;   // le jour dont on affiche le bonus
  let enTrain = false;    // le doigt est-il posé sur le ticket ?
  let dernier = null;     // dernière position du doigt
  let couverturePrete = false; // la couche dorée est-elle dessinée ? (sinon on ne gratte pas)

  raccourciBonus.addEventListener("click", () => zoneBonus.scrollIntoView({ behavior: "smooth", block: "center" }));

  function preparerBonus(n, bonus) {
    jourBonus = n;
    zoneBonus.hidden = !bonus;
    raccourciBonus.hidden = !bonus;
    if (!bonus) return;
    document.getElementById("bonus-titre").textContent = bonus.titre || "Bonus du jour";
    const texte = document.getElementById("bonus-texte");
    texte.textContent = bonus.texte || "";
    texte.hidden = !bonus.texte;

    // Bonus photo : on charge l'image, cachée tant que la couche dorée n'est pas dessinée
    const image = document.getElementById("bonus-image");
    image.hidden = !bonus.image;
    let imagePrete = Promise.resolve();
    if (bonus.image) {
      image.style.visibility = "hidden";
      image.src = bonus.image;
      imagePrete = image.decode ? image.decode().catch(() => {}) : new Promise((ok) => { image.onload = ok; });
    }
    const montrerImage = () => { image.style.visibility = "visible"; };

    if (grattes.has(n)) { montrerImage(); return devoiler(false); } // déjà gratté : on montre directement
    couverturePrete = false;
    canvasGrattage.hidden = false;
    canvasGrattage.classList.remove("disparait");
    aideBonus.textContent = "Gratte avec ton doigt";
    // On attend la photo (pour connaître sa taille) et la police (pour écrire « Gratte-moi »)
    const policePrete = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.all([imagePrete, policePrete]).then(() => {
      if (jourBonus !== n) return; // entre-temps, on a ouvert une autre case
      dessinerCouverture();
      couverturePrete = true;
      montrerImage();
    });
  }

  // Dessine la couche dorée qui cache le bonus
  function dessinerCouverture() {
    const r = canvasGrattage.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvasGrattage.width = r.width * dpr;
    canvasGrattage.height = r.height * dpr;
    ctxG.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctxG.globalCompositeOperation = "source-over";
    const degrade = ctxG.createLinearGradient(0, 0, r.width, r.height);
    degrade.addColorStop(0, "#f1d27a");
    degrade.addColorStop(0.5, "#d8a841");
    degrade.addColorStop(1, "#b8862a");
    ctxG.fillStyle = degrade;
    ctxG.fillRect(0, 0, r.width, r.height);
    // petites paillettes
    ctxG.fillStyle = "rgba(255,255,255,.35)";
    for (let i = 0; i < 70; i++) {
      ctxG.beginPath();
      ctxG.arc(Math.random() * r.width, Math.random() * r.height, Math.random() * 1.6 + 0.4, 0, Math.PI * 2);
      ctxG.fill();
    }
    ctxG.fillStyle = "#5c0c13";
    ctxG.font = '800 22px "Fraunces", Georgia, serif';
    ctxG.textAlign = "center";
    ctxG.textBaseline = "middle";
    ctxG.fillText("Gratte-moi !", r.width / 2, r.height / 2);
  }

  // Efface un trait de la couche dorée sous le doigt
  function gratter(x, y) {
    ctxG.globalCompositeOperation = "destination-out";
    ctxG.lineWidth = 44;
    ctxG.lineCap = "round";
    ctxG.lineJoin = "round";
    ctxG.beginPath();
    ctxG.moveTo(dernier ? dernier.x : x, dernier ? dernier.y : y);
    ctxG.lineTo(x, y);
    ctxG.stroke();
    dernier = { x, y };
  }

  // Calcule la part déjà grattée (on vérifie un pixel sur 12 pour aller vite)
  function partGrattee() {
    const { width, height } = canvasGrattage;
    const pixels = ctxG.getImageData(0, 0, width, height).data;
    let vides = 0, total = 0;
    for (let i = 3; i < pixels.length; i += 4 * 12) { total++; if (pixels[i] === 0) vides++; }
    return vides / total;
  }

  function position(e) {
    const r = canvasGrattage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  canvasGrattage.addEventListener("pointerdown", (e) => {
    if (!couverturePrete) return; // la photo charge encore : on attend
    enTrain = true;
    dernier = null;
    canvasGrattage.setPointerCapture(e.pointerId);
    const p = position(e);
    gratter(p.x, p.y);
  });
  canvasGrattage.addEventListener("pointermove", (e) => {
    if (!enTrain) return;
    const p = position(e);
    gratter(p.x, p.y);
  });
  const leverDoigt = () => {
    if (!enTrain) return;
    enTrain = false;
    dernier = null;
    if (partGrattee() > 0.45) devoiler(true); // assez gratté : on découvre tout
  };
  canvasGrattage.addEventListener("pointerup", leverDoigt);
  canvasGrattage.addEventListener("pointercancel", leverDoigt);

  function devoiler(anime) {
    aideBonus.textContent = "";
    if (jourBonus !== null && !grattes.has(jourBonus)) { grattes.add(jourBonus); sauverGrattes(); }
    if (!anime) { canvasGrattage.hidden = true; return; }
    canvasGrattage.classList.add("disparait"); // la couche restante s'efface en fondu
    setTimeout(() => { canvasGrattage.hidden = true; }, 500);
  }
  document.getElementById("fermer").addEventListener("click", () => fenetre.close());
  fenetre.addEventListener("click", (e) => { if (e.target === fenetre) fenetre.close(); });

  let minuteur;
  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("visible");
    clearTimeout(minuteur);
    minuteur = setTimeout(() => t.classList.remove("visible"), 2600);
  }

  function etincelles(el) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 14; i++) {
      const s = document.createElement("span");
      const a = (Math.PI * 2 * i) / 14;
      const d = 40 + Math.random() * 50;
      s.className = "etincelle";
      s.style.left = r.left + r.width / 2 + "px";
      s.style.top = r.top + r.height / 2 + "px";
      s.style.setProperty("--dx", Math.cos(a) * d + "px");
      s.style.setProperty("--dy", Math.sin(a) * d + "px");
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 850);
    }
  }

  /* ---------- Refermer toutes les cases ---------- */
  const fenetreRefermer = document.getElementById("fenetre-refermer");
  document.getElementById("bouton-refermer").addEventListener("click", () => {
    if (ouvertes.size === 0) return toast("Toutes les cases sont déjà fermées");
    fenetreRefermer.showModal(); // on demande confirmation avant de tout refermer
  });
  document.getElementById("annuler-refermer").addEventListener("click", () => fenetreRefermer.close());
  fenetreRefermer.addEventListener("click", (e) => { if (e.target === fenetreRefermer) fenetreRefermer.close(); });
  document.getElementById("confirmer-refermer").addEventListener("click", () => {
    ouvertes.clear();  // on oublie la liste des cases ouvertes...
    sauver();          // ...aussi dans la mémoire du téléphone
    grattes.clear();   // et les bonus redeviennent à gratter
    sauverGrattes();
    document.querySelectorAll(".case.ouverte").forEach((c) => c.classList.remove("ouverte")); // les portes se referment
    majProgression();
    majCompteARebours();
    fenetreRefermer.close();
    toast("Toutes les cases sont refermées");
  });

  /* ---------- Textes d'état ---------- */
  document.getElementById("annee").textContent = ANNEE;

  function majCompteARebours() {
    const el = document.getElementById("compte-a-rebours");
    const debut = dateCase(1);
    const noel = dateCase(25);
    if (AUJ < debut) {
      const j = joursEntre(AUJ, debut);
      el.textContent = j === 1 ? "Le calendrier s'ouvre demain !" : `Le calendrier s'ouvre dans ${j} jours`;
    } else if (AUJ >= noel) {
      el.textContent = "Joyeux Noël !";
    } else {
      const jour = AUJ.getDate();
      const reste = joursEntre(AUJ, noel);
      const prefixe = ouvertes.has(jour) ? "" : "Ta case du jour t'attend · ";
      el.textContent = jour === 24
        ? `${prefixe}C'est le réveillon !`
        : `${prefixe}Plus que ${reste} dodos avant Noël`;
    }
  }

  function majProgression() {
    const nb = ouvertes.size;
    document.getElementById("barre").style.width = (nb / 24) * 100 + "%";
    document.getElementById("progression-texte").textContent = `${nb} / 24 cases ouvertes`;
  }

  majCompteARebours();
  majProgression();

  /* ---------- Neige ---------- */
  const canvas = document.getElementById("neige");
  const ctx = canvas.getContext("2d");
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let flocons = [];
    const taille = () => {
      canvas.width = innerWidth * devicePixelRatio;
      canvas.height = innerHeight * devicePixelRatio;
      const nb = Math.min(120, Math.round(innerWidth / 10));
      flocons = Array.from({ length: nb }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: (Math.random() * 2 + 0.6) * devicePixelRatio,
        v: (Math.random() * 0.6 + 0.3) * devicePixelRatio,
        o: Math.random() * Math.PI * 2,
      }));
    };
    taille();
    addEventListener("resize", taille);
    (function anime() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(255,255,255,.8)";
      for (const f of flocons) {
        f.y += f.v;
        f.o += 0.01;
        f.x += Math.sin(f.o) * 0.4;
        if (f.y > canvas.height) { f.y = -5; f.x = Math.random() * canvas.width; }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(anime);
    })();
  }
})();
