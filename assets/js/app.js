/* assets/js/app.js */

let DATA = null;
let typingRunId = 0;

function $(sel) {
  return document.querySelector(sel);
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function capitalize(str) {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function isVowelStart(word) {
  if (!word) return false;
  return /^[aeiouhàâäéèêëîïôöùûüœ]/i.test(word.trim());
}

function articleFor(genre, elision) {
  if (elision) return "l’";
  return genre === "f" ? "une" : "un";
}

function setGenerating(isGenerating) {
  const btn = $("#generate");
  if (!btn) return;

  btn.disabled = isGenerating;
  btn.setAttribute("aria-busy", isGenerating ? "true" : "false");
}

function setButtonReady() {
  const btn = $("#generate");
  if (!btn) return;

  btn.disabled = false;
  btn.setAttribute("aria-busy", "false");

  const label = btn.querySelector(".btn-label");
  if (label) label.textContent = "Générer une nouvelle idée";
}

function setButtonLoadingLabel(text) {
  const btn = $("#generate");
  if (!btn) return;

  const label = btn.querySelector(".btn-label");
  if (label) label.textContent = text;
}

function pickFromCats(cats) {
  const cat = pick(cats);
  const list = DATA?.objets?.[cat];
  if (!Array.isArray(list) || list.length === 0) return "un truc bizarre";
  return pick(list);
}

function buildSubjectIndependent() {
  // words.json:
  // sujetsNoms: [{name, genre, elision?}]
  // adjectifs: [{m, f}] (ou au minimum {m} / {f})
  const nom = pick(DATA.sujetsNoms);
  const adj = pick(DATA.adjectifs);

  const elision = Boolean(nom.elision) || isVowelStart(nom.name);
  const art = articleFor(nom.genre, elision);

  const nomAvecArticle = (art === "l’") ? `l’${nom.name}` : `${art} ${nom.name}`;

  const adjAccorde =
    nom.genre === "f"
      ? (adj.f ?? adj.m ?? "")
      : (adj.m ?? adj.f ?? "");

  return capitalize(`${nomAvecArticle} ${adjAccorde}`.trim());
}

function buildIdea() {
  const sujet = buildSubjectIndependent();
  const lieu = pick(DATA.lieux);
  const action = pick(DATA.actions);
  const objet = pickFromCats(action.cats);
  const style = pick(DATA.styles);

  // Phrase uniforme, pas de retour à la ligne
  return `${sujet} ${lieu} ${action.verb} ${objet}, dans un style ${style}.`;
}

function typeWrite(el, text, speedMs = 14) {
  typingRunId += 1;
  const runId = typingRunId;

  setGenerating(true);
  el.textContent = "";

  let i = 0;

  const tick = () => {
    if (runId !== typingRunId) return; // sécurité si on relance (même si bouton désactivé)

    el.textContent = text.slice(0, i);
    i += 1;

    if (i <= text.length) {
      setTimeout(tick, speedMs);
    } else {
      setGenerating(false);
    }
  };

  tick();
}

function generateIdea() {
  const el = $("#idea");
  if (!el || !DATA) return;

  const idea = buildIdea();
  typeWrite(el, idea);
}

async function loadWords() {
  const res = await fetch("./data/words.json", { cache: "no-store" });
  if (!res.ok) throw new Error(`Impossible de charger ./data/words.json (HTTP ${res.status})`);
  const json = await res.json();

  // Validation minimale pour éviter des erreurs silencieuses
  const requiredArrays = ["sujetsNoms", "adjectifs", "lieux", "actions", "styles"];
  for (const k of requiredArrays) {
    if (!Array.isArray(json[k]) || json[k].length === 0) {
      throw new Error(`words.json invalide: "${k}" manquant ou vide`);
    }
  }
  if (!json.objets || typeof json.objets !== "object") {
    throw new Error(`words.json invalide: "objets" manquant`);
  }

  return json;
}

(async function init() {
  const ideaEl = $("#idea");

  try {
    setGenerating(true);
    setButtonLoadingLabel("Chargement…");

    DATA = await loadWords();

    setButtonReady();
    $("#generate").addEventListener("click", generateIdea);

    generateIdea();
  } catch (err) {
    console.error(err);

    if (ideaEl) {
      ideaEl.textContent = "Erreur : impossible de charger data/words.json.";
    }

    const btn = $("#generate");
    if (btn) {
      btn.disabled = true;
      btn.setAttribute("aria-busy", "false");
      setButtonLoadingLabel("Erreur de chargement");
    }
  }
})();
