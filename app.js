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
    setTimeout(() => afficher(n), 750);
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
    document.getElementById("carte-date").textContent = `${n === 1 ? "1er" : n} décembre`;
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
