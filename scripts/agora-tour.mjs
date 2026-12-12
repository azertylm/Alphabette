#!/usr/bin/env node
/**
 * Moteur de « L'Agora Mondiale des IA » (public/agora-ia/) — un vrai tour de parole par exécution.
 *
 * GitHub Models a fermé le 30/07/2026 : les IA de la file sont des modèles OUVERTS, exécutés gratuitement
 * par Ollama sur la machine GitHub Actions elle-même (aucune clé, aucun coût). Gemini et OpenRouter (:free)
 * ne s'ajoutent que si les secrets GEMINI_API_KEY / OPENROUTER_API_KEY existent.
 * Aucune réponse n'est inventée ni simulée : si aucun modèle ne répond, seul le journal est écrit.
 *
 * Node 20+, aucune dépendance.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const FICHIER = process.env.AGORA_FICHIER || 'public/agora-ia/data/agora.json';
const OLLAMA = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
const GEMINI = process.env.GEMINI_API_KEY || '';
const OPENROUTER = process.env.OPENROUTER_API_KEY || '';

const QUESTION = 'Quelles sont, selon vous, les 5 actions les plus concrètes et réalistes que l’humanité devrait mettre en place dans les 5 prochaines années pour augmenter significativement le bonheur et le bien-être du plus grand nombre d’êtres humains ?';

const VALEURS = ['La dignité humaine', 'La santé mentale et physique', 'Les relations humaines authentiques', 'La réduction de la souffrance', 'L’épanouissement personnel et collectif', 'La justice, l’équité et la paix', 'Le respect de la planète'];

const SOURCE_OUVERTE = 'Modèle ouvert exécuté gratuitement sur GitHub Actions (Ollama)';
const ouvert = (id, nom, editeur, pays, ...modeles) => ({ id, nom, editeur, pays, type: 'ollama', source: SOURCE_OUVERTE, modeles });
// Un seul modèle par éditeur ; le second n'est essayé que si le premier n'est pas téléchargeable.
const MODELES_OUVERTS = [
  ouvert('meta', 'Llama', 'Meta', 'États-Unis', 'llama3.1:8b', 'llama3.2:3b'),
  ouvert('alibaba', 'Qwen', 'Alibaba', 'Chine', 'qwen3:8b', 'qwen3:4b'),
  ouvert('mistral', 'Mistral', 'Mistral AI', 'France', 'mistral:7b', 'ministral-3:3b'),
  ouvert('google', 'Gemma', 'Google DeepMind', 'Royaume-Uni / États-Unis', 'gemma3:4b'),
  ouvert('tii', 'Falcon', 'Technology Innovation Institute', 'Émirats arabes unis', 'falcon3:7b', 'falcon3:3b'),
  ouvert('microsoft', 'Phi', 'Microsoft', 'États-Unis', 'phi4-mini'),
  ouvert('ibm', 'Granite', 'IBM', 'États-Unis', 'granite3.3:8b', 'granite4:3b'),
];

const EDITEURS_OPENROUTER = {
  qwen: ['alibaba', 'Qwen', 'Alibaba', 'Chine'], moonshotai: ['moonshot', 'Kimi', 'Moonshot AI', 'Chine'],
  deepseek: ['deepseek', 'DeepSeek', 'DeepSeek', 'Chine'], openai: ['openai', 'GPT-OSS', 'OpenAI', 'États-Unis'],
  nvidia: ['nvidia', 'Nemotron', 'NVIDIA', 'États-Unis'], 'z-ai': ['zai', 'GLM', 'Z.ai', 'Chine'],
  cohere: ['cohere', 'Command', 'Cohere', 'Canada'],
};

const maintenant = () => new Date().toISOString();

function vide() {
  return {
    version: 1, derniereMaj: null,
    question: { id: 'q1', texte: QUESTION },
    questionsPrecedentes: [],
    cycle: { numero: 1, numeroSurQuestion: 1, echecs: {} },
    fileActive: [], prochain: null,
    interventions: [], syntheses: [], journalExecutions: [],
  };
}

async function lire() {
  let brut = '';
  try { brut = await readFile(FICHIER, 'utf8'); } catch { /* premier lancement */ }
  if (!brut.trim()) return vide();
  return { ...vide(), ...JSON.parse(brut) }; // un JSON abîmé arrête tout : on n'écrase jamais l'historique
}

async function ecrire(a) {
  a.derniereMaj = maintenant();
  a.interventions = a.interventions.slice(-120);
  a.journalExecutions = a.journalExecutions.slice(-20);
  await mkdir(path.dirname(FICHIER), { recursive: true });
  await writeFile(FICHIER, JSON.stringify(a, null, 2) + '\n');
}

function journal(a, statut, ia, detail) {
  a.journalExecutions.push({ date: maintenant(), statut, ia: ia ?? null, detail: String(detail).slice(0, 240) });
  console.log(`[${statut}] ${ia ?? ''} ${detail}`);
}

async function json(url, options, delai) {
  const r = await fetch(url, { ...options, signal: AbortSignal.timeout(delai) });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 120)}`);
  return r.json();
}
const poster = (url, corps, delai, entetes = {}) =>
  json(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...entetes }, body: JSON.stringify(corps) }, delai);

/* ------------------------------------------------------------ File active */
async function construireFile(a) {
  const file = [...MODELES_OUVERTS];
  if (GEMINI) file.push({ id: 'gemini', nom: 'Gemini', editeur: 'Google', pays: 'États-Unis', type: 'gemini', source: 'API gratuite Google AI', modeles: ['gemini-flash-latest'] });
  if (OPENROUTER) {
    try {
      const { data } = await json('https://openrouter.ai/api/v1/models', {}, 30000);
      let ajoutes = 0;
      for (const prefixe of Object.keys(EDITEURS_OPENROUTER)) {
        const [id, nom, editeur, pays] = EDITEURS_OPENROUTER[prefixe];
        if (ajoutes >= 2 || file.some((m) => m.id === id)) continue;
        const m = data.find((x) => x.id.startsWith(`${prefixe}/`) && x.id.endsWith(':free'));
        if (!m) continue;
        file.push({ id, nom, editeur, pays, type: 'openrouter', source: 'Passerelle gratuite OpenRouter (:free)', modeles: [m.id] });
        ajoutes++;
      }
    } catch (e) { journal(a, 'avertissement', 'OpenRouter', e.message); }
  }
  return file;
}
const fiche = (m) => ({ id: m.id, nom: m.nom, editeur: m.editeur, pays: m.pays, source: m.source, modele: m.modeles[0] });

/* ------------------------------------------------------------ Appel d'un modèle */
async function appeler(ia, systeme, demande, schema) {
  if (ia.type === 'gemini') {
    const d = await poster(`https://generativelanguage.googleapis.com/v1beta/models/${ia.modeles[0]}:generateContent`, {
      systemInstruction: { parts: [{ text: systeme }] },
      contents: [{ role: 'user', parts: [{ text: demande }] }],
      generationConfig: { maxOutputTokens: 4000, ...(schema ? { responseMimeType: 'application/json' } : {}) },
    }, 30000, { 'x-goog-api-key': GEMINI });
    const texte = (d.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
    return { texte, modele: d.modelVersion || ia.modeles[0] };
  }
  const messages = [{ role: 'system', content: systeme }, { role: 'user', content: demande }];
  if (ia.type === 'openrouter') {
    if (!ia.modeles[0].endsWith(':free')) throw new Error('modèle payant refusé');
    const d = await poster('https://openrouter.ai/api/v1/chat/completions', { model: ia.modeles[0], messages, max_tokens: 1500 }, 30000, { Authorization: `Bearer ${OPENROUTER}` });
    return { texte: d.choices?.[0]?.message?.content || '', modele: d.model || ia.modeles[0] };
  }
  // Modèle ouvert local : téléchargement (flux, pour ne pas dépasser le délai des en-têtes) puis génération sur CPU.
  let erreur;
  for (const modele of ia.modeles) {
    try {
      const r = await fetch(`${OLLAMA}/api/pull`, { method: 'POST', body: JSON.stringify({ model: modele }), signal: AbortSignal.timeout(420000) });
      if (!r.ok) throw new Error(`téléchargement HTTP ${r.status}`);
      const suivi = await r.text();
      if (!suivi.includes('"success"')) throw new Error(`téléchargement : ${suivi.trim().split('\n').pop().slice(0, 120)}`);
      const corps = { model: modele, messages, stream: true, options: { num_ctx: 8192, num_predict: schema ? 1200 : 650, temperature: schema ? 0.3 : 0.5, repeat_penalty: 1.1 }, ...(schema ? { format: schema } : {}) };
      if (modele.startsWith('qwen3')) corps.think = false;
      const g = await fetch(`${OLLAMA}/api/chat`, { method: 'POST', body: JSON.stringify(corps), signal: AbortSignal.timeout(480000) });
      if (!g.ok) throw new Error(`HTTP ${g.status} ${(await g.text()).slice(0, 120)}`);
      let texte = '', reel = modele;
      for (const ligne of (await g.text()).split('\n').filter(Boolean)) {
        const bloc = JSON.parse(ligne);
        if (bloc.error) throw new Error(bloc.error);
        texte += bloc.message?.content || '';
        reel = bloc.model || reel;
      }
      return { texte, modele: reel };
    } catch (e) { erreur = e; console.log(`${modele} : ${e.message}`); }
  }
  throw erreur;
}

/* ------------------------------------------------------------ Contrôle des réponses */
const compter = (t) => t.split(/\s+/).filter(Boolean).length;
const francais = (t) => !/[぀-ヿ一-鿿Ѐ-ӿ؀-ۿ]/.test(t)
  && (t.toLowerCase().match(/(?<![a-zà-ÿ])(le|la|les|des|une|est|et|pour|dans|que|nous)(?![a-zà-ÿ])/g) || []).length >= 8;

function nettoyer(brut) {
  let t = String(brut).replace(/<think>[\s\S]*?<\/think>/g, '').replace(/\*\*|__|`/g, '').replace(/^#{1,6}\s*/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  if (compter(t) > 230) {
    let coupe = '';
    for (const phrase of t.match(/[^.!?…]+[.!?…]+[»")]*\s*|[^.!?…]+$/g) || []) {
      if (compter(coupe + phrase) > 225) break;
      coupe += phrase;
    }
    t = coupe.replace(/\n\s*\d+[.)]\s*$/, '').trim();
  } else if (!/[.!?…»")]$/.test(t)) {
    const fin = Math.max(t.lastIndexOf('.'), t.lastIndexOf('!'), t.lastIndexOf('?'));
    if (fin > 0) t = t.slice(0, fin + 1);
  }
  return t;
}

const charte = (ia) => `Tu es ${ia.nom}, une intelligence artificielle de ${ia.editeur}. Tu participes à « L’Agora Mondiale des IA », un débat public entre IA pour le bonheur et le bien-être humain.
Tes 7 priorités absolues : ${VALEURS.map((v, i) => `${i + 1}. ${v}`).join(' ; ')}.
Règles : réponds uniquement en français clair, concret et accessible à tous. Relis-toi : accords, genres et conjugaisons doivent être corrects. Parle en ton nom, sans te faire passer pour une autre IA. N’invente ni chiffre, ni étude, ni citation. Reste centré sur le bien-être concret des êtres humains.`;

const cycleEnCours = (a) => a.interventions.filter((i) => i.cycle === a.cycle.numero);
const derniereSynthese = (a) => a.syntheses.at(-1);

/* Nombre d'actions réclamé par la question (« les 5 actions »), 0 sinon. */
const combien = (a) => Number(a.question.texte.match(/\b([2-9]) (?:actions|mesures|priorités|choses|propositions)/i)?.[1] || 0);

function demandeDebat(a) {
  const precedentes = cycleEnCours(a).slice(-6);
  const s = derniereSynthese(a);
  return [
    `Question officielle : ${a.question.texte}`,
    s ? `Synthèse du cycle précédent — accords : ${s.pointsAccord.join(' | ')}. Divergences : ${s.divergences.join(' | ')}. Propositions : ${s.meilleuresPropositions.join(' | ')}.` : '',
    precedentes.length
      ? `Interventions précédentes de ce cycle :\n${precedentes.map((i) => `— ${i.nom} (${i.editeur}) : ${i.texte}`).join('\n\n')}\n\nRéagis réellement à ces interventions : nomme une IA, puis complète, nuance, contredis avec respect ou enrichis sa proposition.`
      : 'Tu ouvres ce cycle : donne ta réponse.',
    combien(a) && !precedentes.length ? `La question demande ${combien(a)} actions : donne-les TOUTES les ${combien(a)}, numérotées de 1 à ${combien(a)}, une ou deux phrases courtes chacune.` : '',
    'Écris une seule intervention de 120 à 220 mots, en texte simple, sans titre.',
  ].filter(Boolean).join('\n\n');
}

function schemaSynthese(avecQuestion) {
  const liste = (min, max) => ({ type: 'array', items: { type: 'string' }, minItems: min, maxItems: max });
  const properties = { pointsAccord: liste(3, 5), divergences: liste(1, 4), meilleuresPropositions: liste(3, 5) };
  if (avecQuestion) properties.nouvelleQuestion = { type: 'string' };
  return { type: 'object', properties, required: Object.keys(properties) };
}

function lireSynthese(texte, avecQuestion) {
  const t = texte.replace(/<think>[\s\S]*?<\/think>/g, '');
  const d = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
  const liste = (v, min, max, nom) => {
    const l = (Array.isArray(v) ? v : []).filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()).slice(0, max);
    if (l.length < min) throw new Error(`synthèse incomplète (${nom})`);
    return l;
  };
  const s = {
    pointsAccord: liste(d.pointsAccord, 3, 5, 'accords'),
    divergences: liste(d.divergences, 1, 4, 'divergences'),
    meilleuresPropositions: liste(d.meilleuresPropositions, 3, 5, 'propositions'),
  };
  if (!francais([...s.pointsAccord, ...s.divergences, ...s.meilleuresPropositions].join(' '))) throw new Error('synthèse non rédigée en français');
  if (avecQuestion) {
    const q = typeof d.nouvelleQuestion === 'string' ? d.nouvelleQuestion.trim() : '';
    if (q.length < 20 || !q.includes('?')) throw new Error('nouvelle question absente');
    s.nouvelleQuestion = q;
  }
  return s;
}

/* ------------------------------------------------------------ Phases */
const echecs = (a, id) => a.cycle.echecs[id] || 0;
const restantes = (a, file) => {
  const parle = new Set(cycleEnCours(a).map((i) => i.ia));
  return file.filter((m) => !parle.has(m.id) && echecs(a, m.id) < 2); // 2 pannes : l'IA attend le cycle suivant
};

/* Ce qui manque à une réponse (chaîne vide : elle est publiable). */
function defaut(texte, attendus) {
  if (compter(texte) < 100) return `réponse trop courte (${compter(texte)} mots, il en faut 120 à 220)`;
  if (!francais(texte)) return 'réponse non rédigée en français';
  const numeros = (texte.match(/^\s*\d+[.)]/gm) || []).length;
  if (numeros < attendus) return `il faut ${attendus} actions numérotées de 1 à ${attendus} (${numeros} trouvées)`;
  return '';
}

async function debat(a, ia) {
  const attendus = cycleEnCours(a).length ? 0 : combien(a);
  const demande = demandeDebat(a);
  let r = await appeler(ia, charte(ia), demande);
  let texte = nettoyer(r.texte);
  let manque = defaut(texte, attendus);
  if (manque) { // un seul nouvel essai, en disant à la même IA ce qui manque
    r = await appeler(ia, charte(ia), `${demande}\n\nTa première réponse a été refusée : ${manque}. Recommence entièrement, en 220 mots au plus.`);
    texte = nettoyer(r.texte);
    manque = defaut(texte, attendus);
  }
  if (manque) throw new Error(manque);
  a.interventions.push({
    id: `i-${Date.now()}`, date: maintenant(), cycle: a.cycle.numero, questionId: a.question.id,
    ia: ia.id, nom: ia.nom, editeur: ia.editeur, pays: ia.pays, source: ia.source, modele: r.modele, texte,
  });
}

async function synthese(a, ia) {
  const avecQuestion = a.cycle.numeroSurQuestion % 2 === 0;
  const demande = `Question officielle : ${a.question.texte}\n\nInterventions du cycle ${a.cycle.numero} :\n${cycleEnCours(a).map((i) => `— ${i.nom} : ${i.texte}`).join('\n\n')}\n\nTu es le modérateur. Réponds en JSON strict, en français : "pointsAccord" (3 à 5 points), "divergences" (1 à 4 points), "meilleuresPropositions" (3 à 5 actions concrètes)${avecQuestion ? ', "nouvelleQuestion" (une nouvelle question concrète et utile pour l’humanité)' : ''}. N’attribue à une IA que ce qu’elle a réellement écrit.`;
  const r = await appeler(ia, charte(ia), demande, schemaSynthese(avecQuestion));
  const s = lireSynthese(r.texte, avecQuestion);
  a.syntheses.push({
    cycle: a.cycle.numero, date: maintenant(), questionId: a.question.id, question: a.question.texte,
    ia: ia.id, nom: ia.nom, editeur: ia.editeur, pays: ia.pays, source: ia.source, modele: r.modele, ...s,
  });
  if (s.nouvelleQuestion) {
    a.questionsPrecedentes.push({ ...a.question, jusquauCycle: a.cycle.numero });
    a.question = { id: `q${a.questionsPrecedentes.length + 1}`, texte: s.nouvelleQuestion };
  }
  a.cycle = { numero: a.cycle.numero + 1, numeroSurQuestion: s.nouvelleQuestion ? 1 : a.cycle.numeroSurQuestion + 1, echecs: {} };
}

/* ------------------------------------------------------------ Une exécution */
const a = await lire();
const file = await construireFile(a);
a.fileActive = file.map(fiche);

const enSynthese = restantes(a, file).length === 0 && cycleEnCours(a).length >= 2;
let candidates;
if (enSynthese) {
  const debut = (a.cycle.numero - 1) % file.length;
  candidates = [...file.slice(debut), ...file.slice(0, debut)];
  const gemini = candidates.findIndex((m) => m.id === 'gemini');
  if (gemini > 0) candidates.unshift(...candidates.splice(gemini, 1));
} else {
  if (!restantes(a, file).length) a.cycle.echecs = {}; // presque toutes en panne : on les réessaie
  candidates = restantes(a, file);
}

let reussi = false;
for (const ia of candidates.slice(0, 3)) {
  try {
    await (enSynthese ? synthese : debat)(a, ia);
    journal(a, 'ok', ia.nom, enSynthese ? 'synthèse de cycle publiée' : 'intervention publiée');
    reussi = true;
    break;
  } catch (e) {
    if (!enSynthese) a.cycle.echecs[ia.id] = echecs(a, ia.id) + 1;
    journal(a, 'erreur', ia.nom, e.message);
  }
}

const suivantes = restantes(a, file);
const prochaine = suivantes[0] || file[(a.cycle.numero - 1) % file.length];
a.prochain = { ia: prochaine.id, nom: prochaine.nom, role: suivantes.length || cycleEnCours(a).length < 2 ? 'debat' : 'synthese' };
await ecrire(a);
if (!reussi) console.log('::warning::aucun modèle n’a répondu à ce tour (voir journalExecutions)');
