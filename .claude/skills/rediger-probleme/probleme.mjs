// Outils de la skill « rediger-probleme » : lots à rédiger, contrôle, intégration dans data/tickets.json.
//   node probleme.mjs lots <dossier> [mon|domifa] [--tous]
//   node probleme.mjs verifier <fichier.json>…
//   node probleme.mjs integrer <fichier.json>…
import fs from "node:fs";
import path from "node:path";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const TICKETS = path.join(ROOT, "data/tickets.json");
const lire = f => JSON.parse(fs.readFileSync(f, "utf8"));
const [cmd, ...args] = process.argv.slice(2);

const INTERDITS = [
  [/\b[\w-]+\.(html|ts|scss|css|mjs|json)\b/, "nom de fichier"],
  [/packages\/|src\/app/, "chemin de fichier"],
  [/\bl\.\s?\d+/, "numéro de ligne"],
  [/\b(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}\b/, "identifiant de commit"],
  [/\bv\d+\.\d+(\.\d+)?\b/, "numéro de version"],
  [/\b(app|dsfr|ngx|fr)-[a-z][a-z-]+/, "nom de composant ou de classe"],
  [/\b[DMU]-\d{2,}\b/, "identifiant de remarque"],
  [/\b\d+\s+(des|sur)\s+\d+\b/, "décompte"],
  [/\bM\d\b/, "code interne de mécanisme"],
  [/\b(corrigée?s?|partielle?s?|reste à faire|depuis la version|déjà fait)\b/i, "état d'avancement"],
  [/\*ngIf|\[\w+\]=|\(click\)|ngModel/, "syntaxe de code"],
];
const AVIS = /\b(conformes?|hors périmètre|recommandation|à relativiser|hors portail|non applicable)\b/i;

function controle(id, p, t) {
  const e = [];
  if (!p || typeof p.bref !== "string" || !Array.isArray(p.points)) return ["format attendu : { bref, points[] }"];
  const bref = p.bref.trim();
  if (!bref) e.push("bref vide");
  if (bref.length > 200) e.push(`bref : ${bref.length} caractères (200 au plus)`);
  if ((bref.match(/[.!?](\s|$)/g) || []).length > 1) e.push("bref : une seule phrase");
  if (p.points.length < 1 || p.points.length > 5) e.push(`points : ${p.points.length} (1 à 5)`);
  p.points.forEach((x, i) => {
    if (typeof x !== "string" || !x.trim()) return e.push(`point ${i + 1} vide`);
    if (x.length > 170) e.push(`point ${i + 1} : ${x.length} caractères (170 au plus)`);
    if (!/^[^:]{2,70} : \S/.test(x)) e.push(`point ${i + 1} : doit commencer par l'endroit, suivi de « : »`);
  });
  const tout = [bref, ...p.points].join("\n");
  for (const [re, nom] of INTERDITS) { const m = tout.match(re); if (m) e.push(`${nom} : « ${m[0]} »`); }
  if ((tout.match(/<[a-z][^>]*>|\b(aria-[a-z]+|role="[a-z]+"|alt|tabindex|lang|title)\b/g) || []).length > 4) e.push("trop de termes techniques (attributs, balises)");
  if (t) {
    const m = tout.match(AVIS);
    if (m && t.constatsAudit?.length && /^NC/.test(Object.values(t.audits || {})[0] || "")) e.push(`l'audit juge ce critère non conforme : pas d'avis « ${m[0]} » dans ce bloc`);
    if (!t.constatsAudit?.length && !t.araEnAttente && !/^Repéré à la lecture du code/.test(bref)) e.push("ticket hors audit : bref doit commencer par « Repéré à la lecture du code : »");
  }
  return e;
}

if (cmd === "lots") {
  const [dir, ...reste] = args, espace = reste.find(a => a === "mon" || a === "domifa"), tous = reste.includes("--tous");
  const d = lire(path.join(ROOT, "public/data.json"));
  const strip = h => (h || "").replace(/<[^>]+>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  const items = Object.fromEntries(d.items.map(i => [i.id, i]));
  const L = lire(TICKETS).tickets.filter(t => t.verdict !== "rien" || (d.audits[t.espace === "mon" ? "M" : "D"]?.global?.[t.critere] === "NC"))
    .filter(t => (!espace || t.espace === espace) && (tous || !t.probleme))
    .map(t => {
      const src = t.espace === "mon" ? "M" : "D", vus = new Set();
      const remarques = (t.constatsAudit || []).map(id => items[id]).filter(i => i && !i.renvoi).map(i => ({ page: d.audits[i.src]?.sampleNames?.[i.page] || i.page, texte: (strip(i.html) || i.text || "").slice(0, 600) }))
        .filter(r => { const k = r.texte.slice(0, 120); if (vus.has(k)) return false; vus.add(k); return true; });
      return { id: t.id, espace: t.espace, critere: t.critere, critereTitre: d.criteria.find(c => c.id === t.critere)?.title, titre: t.titre,
        auditJuge: d.audits[src]?.global?.[t.critere] || "non évalué", horsAudit: !(t.constatsAudit || []).length,
        remarquesAudit: remarques.slice(0, 25), remarquesNonMontrees: Math.max(0, remarques.length - 25),
        resumeTechnique: t.resume, constats: (t.constatsCode || []).map(c => `${c.route} : ${c.constat}`).slice(0, 20), verifications: (t.tests || []).map(x => `${x.ecran} : ${x.attendu}`).slice(0, 8) };
    });
  fs.mkdirSync(dir, { recursive: true });
  const taille = 20, n = Math.ceil(L.length / taille) || 0;
  for (let i = 0; i < n; i++) fs.writeFileSync(path.join(dir, `lot-${String(i + 1).padStart(2, "0")}.json`), JSON.stringify(L.slice(i * taille, (i + 1) * taille), null, 1));
  console.log(`${L.length} tickets, ${n} lot(s) dans ${dir}`);
} else if (cmd === "verifier" || cmd === "integrer") {
  const T = lire(TICKETS), par = Object.fromEntries(T.tickets.map(t => [t.id, t]));
  let ko = 0, n = 0;
  for (const f of args) for (const [id, p] of Object.entries(lire(f))) {
    n++;
    const e = par[id] ? controle(id, p, par[id]) : ["ticket inconnu"];
    if (e.length) { ko++; console.log(`${id}\n  - ${e.join("\n  - ")}`); }
    else if (cmd === "integrer") par[id].probleme = { bref: p.bref.trim(), points: p.points.map(x => x.trim()) };
  }
  console.log(`${n} blocs, ${ko} en erreur`);
  if (ko) process.exit(1);
  if (cmd === "integrer") { fs.writeFileSync(TICKETS, JSON.stringify(T, null, 1) + "\n"); console.log("data/tickets.json mis à jour"); }
} else { console.error("Usage : probleme.mjs lots <dossier> [mon|domifa] [--tous] | verifier <fichier>… | integrer <fichier>…"); process.exit(2); }
