import type {
  AIModelResult,
  AISettings,
  BoampRecord,
  CompanyResult,
  DetectorItem,
  ProfileRole,
} from '../types';
import { formatEuros, getLatestFinances, translateEffectif } from './openData';

const COUNCIL_ANGLES = [
  {
    name: 'Audit financier',
    instruction:
      "Concentre ton analyse sur les flux financiers, holdings, marges, prix de transfert, dettes, subventions et comptes publiés ou absents.",
  },
  {
    name: 'Droit public & marchés',
    instruction:
      "Concentre ton analyse sur la commande publique (BOAMP), les conventions, le cadre légal (CRPA/CADA, HATVP, CJIP, Code pénal art. 432-13) et les risques juridiques.",
  },
  {
    name: 'Investigation journaliste',
    instruction:
      "Concentre ton analyse sur les recoupements documentaires, les questions d'interview contradictoire, les demandes CADA précises et les sources primaires à vérifier.",
  },
  {
    name: 'Vulgarisation citoyenne',
    instruction:
      "Concentre ton analyse sur l'explication simple en français courant : comment l'argent circule, qui paie la facture et quel est l'enjeu concret pour l'intérêt général.",
  },
];

export function buildInvestigationPrompt(params: {
  subject: string;
  profile: ProfileRole;
  companies: CompanyResult[];
  boamp: BoampRecord[];
  extraContext: string;
  selectedDetectors: DetectorItem[];
  angleInstruction: string;
}): { system: string; user: string } {
  const { subject, profile, companies, boamp, extraContext, selectedDetectors, angleInstruction } = params;

  const system = [
    "Tu es un analyste rigoureux d'investigation financière et de transparence publique en France.",
    'RÈGLES ABSOLUES :',
    "1. N'INVENTE JAMAIS de faits, de montants, de condamnations, de numéros SIREN ni de citations.",
    "2. Appuie-toi UNIQUEMENT sur les données officielles fournies dans le message utilisateur et sur des principes méthodologiques généraux vérifiables.",
    "3. Respecte strictement la présomption d'innocence : distingue clairement ce qui est un fait établi présent dans les données de ce qui est une piste d'enquête à vérifier.",
    "4. Rédige en français clair, direct, sans jargon non expliqué.",
    `5. Angle prioritaire demandé : ${angleInstruction}`,
    `6. Profil de l'enquêteur : ${profile}.`,
    '7. Respecte EXACTEMENT ce plan en 5 parties numérotées :',
    '   1. Faits présents dans les données officielles fournies (sans rien inventer)',
    "   2. Comment l'argent peut circuler / Signaux faibles à vérifier (sous présomption d'innocence)",
    "   3. 10 questions précises d'audition / interview contradictoire",
    `   4. Feuille de route concrète (adaptée au profil ${profile})`,
    '   5. Résumé en 5 points pour le grand public',
  ].join('\n');

  const companyLines =
    companies.length > 0
      ? companies
          .slice(0, 5)
          .map((c) => {
            const fin = getLatestFinances(c);
            const dirs = (c.dirigeants ?? [])
              .slice(0, 4)
              .map((d) =>
                d.denomination
                  ? `${d.denomination} (personne morale${d.siren ? `, SIREN ${d.siren}` : ''}, ${d.qualite ?? 'dirigeant'})`
                  : `${d.prenoms ?? ''} ${d.nom ?? ''} (${d.qualite ?? 'dirigeant'})`.trim(),
              )
              .join(' ; ');
            return `- ${c.nom_complet} | SIREN: ${c.siren} | Création: ${c.date_creation ?? 'NC'} | Effectif: ${translateEffectif(c.tranche_effectif_salarie)} | Finances: ${
              fin ? `${fin.year}: CA ${formatEuros(fin.ca)}, Résultat net ${formatEuros(fin.resultat_net)}` : 'Non publiées dans API'
            } | Dirigeants: ${dirs || 'NC'}`;
          })
          .join('\n')
      : 'Aucune donnée entreprise fournie.';

  const boampLines =
    boamp.length > 0
      ? boamp
          .slice(0, 6)
          .map(
            (b) =>
              `- [${b.dateparution ?? 'Date NC'}] Acheteur: ${b.nomacheteur ?? 'NC'} | Objet: ${(b.objet ?? 'NC').slice(0, 180)} | Nature: ${b.nature_libelle ?? 'NC'}`,
          )
          .join('\n')
      : 'Aucun avis BOAMP fourni.';

  const detectorLines =
    selectedDetectors.length > 0
      ? selectedDetectors.map((d) => `- #${d.id} ${d.titre} : ${d.promptSpecialise}`).join('\n')
      : 'Aucun détecteur spécifique imposé (appliquer la grille générale de transparence).';

  const user = [
    `SUJET DE L'ENQUÊTE : ${subject}`,
    '',
    'DONNÉES OFFICIELLES — API RECHERCHE D’ENTREPRISES (DINUM) :',
    companyLines,
    '',
    'DONNÉES OFFICIELLES — API BOAMP (MARCHÉS PUBLICS) :',
    boampLines,
    '',
    'DÉTECTEURS SÉLECTIONNÉS :',
    detectorLines,
    '',
    extraContext.trim()
      ? `EXTRAIT / CONTEXTE FOURNI PAR L'UTILISATEUR :\n${extraContext.trim().slice(0, 5000)}`
      : "Aucun texte complémentaire fourni par l'utilisateur.",
  ].join('\n');

  return { system, user };
}

async function callOpenRouterSingle(
  apiKey: string,
  model: string,
  angle: string,
  system: string,
  user: string,
): Promise<AIModelResult> {
  const start = performance.now();
  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': window.location.origin,
        'X-Title': "L'Index de l'Argent Magique",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });
    const latencyMs = Math.round(performance.now() - start);
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        detail = errJson?.error?.message || detail;
      } catch {
        // Keep HTTP code
      }
      return { model, angle, ok: false, error: detail, statusCode: res.status, latencyMs };
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      return {
        model,
        angle,
        ok: false,
        error: 'Réponse vide renvoyée par OpenRouter.',
        statusCode: res.status,
        latencyMs,
      };
    }
    return { model, angle, ok: true, content, statusCode: res.status, latencyMs };
  } catch (err) {
    return {
      model,
      angle,
      ok: false,
      error: err instanceof Error ? err.message : 'Erreur réseau OpenRouter',
      latencyMs: Math.round(performance.now() - start),
    };
  }
}

async function callMistralSingle(
  apiKey: string,
  model: string,
  angle: string,
  system: string,
  user: string,
): Promise<AIModelResult> {
  const start = performance.now();
  try {
    const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });
    const latencyMs = Math.round(performance.now() - start);
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        detail = errJson?.message || errJson?.error?.message || detail;
      } catch {
        // Keep HTTP code
      }
      return { model, angle, ok: false, error: detail, statusCode: res.status, latencyMs };
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    return content
      ? { model, angle, ok: true, content, statusCode: res.status, latencyMs }
      : { model, angle, ok: false, error: 'Réponse vide renvoyée par Mistral.', statusCode: res.status, latencyMs };
  } catch (err) {
    return {
      model,
      angle,
      ok: false,
      error: err instanceof Error ? err.message : 'Erreur réseau Mistral',
      latencyMs: Math.round(performance.now() - start),
    };
  }
}

async function callGeminiSingle(
  apiKey: string,
  model: string,
  angle: string,
  system: string,
  user: string,
): Promise<AIModelResult> {
  const start = performance.now();
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.2 },
      }),
    });
    const latencyMs = Math.round(performance.now() - start);
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        detail = errJson?.error?.message || detail;
      } catch {
        // Keep HTTP code
      }
      return { model, angle, ok: false, error: detail, statusCode: res.status, latencyMs };
    }
    const data = await res.json();
    const content = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('\n');
    return content
      ? { model, angle, ok: true, content, statusCode: res.status, latencyMs }
      : { model, angle, ok: false, error: 'Réponse vide renvoyée par Gemini.', statusCode: res.status, latencyMs };
  } catch (err) {
    return {
      model,
      angle,
      ok: false,
      error: err instanceof Error ? err.message : 'Erreur réseau Gemini',
      latencyMs: Math.round(performance.now() - start),
    };
  }
}

export async function runRealAICouncil(params: {
  settings: AISettings;
  subject: string;
  profile: ProfileRole;
  companies: CompanyResult[];
  boamp: BoampRecord[];
  extraContext: string;
  selectedDetectors: DetectorItem[];
}): Promise<AIModelResult[]> {
  const { settings, subject, profile, companies, boamp, extraContext, selectedDetectors } = params;
  const key = settings.apiKey.trim();
  if (!key) {
    return [
      {
        model: 'Aucune clé configurée',
        angle: 'Configuration requise',
        ok: false,
        error:
          'Aucune clé API locale enregistrée. Ouvrez « Réglages & Clé IA » pour saisir votre propre clé OpenRouter, Mistral ou Gemini (stockée uniquement dans votre navigateur). Aucune réponse n’est simulée.',
        latencyMs: 0,
      },
    ];
  }

  if (settings.provider === 'openrouter') {
    const activeModels = settings.openRouterModels.map((m) => m.trim()).filter(Boolean).slice(0, 4);
    if (activeModels.length === 0) {
      return [
        {
          model: 'OpenRouter',
          angle: 'Configuration',
          ok: false,
          error: 'Aucun modèle OpenRouter sélectionné dans « Réglages & Clé IA ».',
          latencyMs: 0,
        },
      ];
    }
    const calls = activeModels.map((model, idx) => {
      const angleObj = COUNCIL_ANGLES[idx % COUNCIL_ANGLES.length];
      const prompt = buildInvestigationPrompt({
        subject,
        profile,
        companies,
        boamp,
        extraContext,
        selectedDetectors,
        angleInstruction: angleObj.instruction,
      });
      return callOpenRouterSingle(key, model, angleObj.name, prompt.system, prompt.user);
    });
    const settled = await Promise.allSettled(calls);
    return settled.map((item, idx) => {
      if (item.status === 'fulfilled') return item.value;
      return {
        model: activeModels[idx],
        angle: COUNCIL_ANGLES[idx % COUNCIL_ANGLES.length].name,
        ok: false,
        error: String(item.reason ?? 'Erreur inconnue'),
        latencyMs: 0,
      };
    });
  }

  if (settings.provider === 'mistral') {
    const model = settings.mistralModel.trim() || 'mistral-small-latest';
    const prompt = buildInvestigationPrompt({
      subject,
      profile,
      companies,
      boamp,
      extraContext,
      selectedDetectors,
      angleInstruction:
        "Croise les angles audit financier, droit public, investigation journalistique et vulgarisation citoyenne.",
    });
    return [await callMistralSingle(key, model, 'Analyse complète (Mistral Direct)', prompt.system, prompt.user)];
  }

  const model = settings.geminiModel.trim() || 'gemini-4-hydrogen';
  const prompt = buildInvestigationPrompt({
    subject,
    profile,
    companies,
    boamp,
    extraContext,
    selectedDetectors,
    angleInstruction:
      "Croise les angles audit financier, droit public, investigation journalistique et vulgarisation citoyenne.",
  });
  return [await callGeminiSingle(key, model, 'Analyse complète (Gemini Direct)', prompt.system, prompt.user)];
}

export async function testAIConnection(settings: AISettings): Promise<{
  ok: boolean;
  statusCode?: number;
  latencyMs: number;
  message: string;
}> {
  const key = settings.apiKey.trim();
  if (!key) {
    return { ok: false, latencyMs: 0, message: 'Veuillez saisir une clé API avant de tester la connexion.' };
  }

  const start = performance.now();
  try {
    if (settings.provider === 'openrouter') {
      const model = settings.openRouterModels.find((m) => m.trim()) || 'mistralai/mistral-small-2603';
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
          'HTTP-Referer': window.location.origin,
          'X-Title': "L'Index de l'Argent Magique",
        },
        body: JSON.stringify({
          model,
          max_tokens: 12,
          messages: [{ role: 'user', content: 'Réponds uniquement OK.' }],
        }),
      });
      const latencyMs = Math.round(performance.now() - start);
      if (res.ok) {
        return { ok: true, statusCode: res.status, latencyMs, message: `Connexion OpenRouter réussie (${model}).` };
      }
      let errMsg = `Échec OpenRouter (HTTP ${res.status}).`;
      try {
        const j = await res.json();
        if (j?.error?.message) errMsg = `HTTP ${res.status} : ${j.error.message}`;
      } catch {
        // Keep message
      }
      return { ok: false, statusCode: res.status, latencyMs, message: errMsg };
    }

    if (settings.provider === 'mistral') {
      const model = settings.mistralModel.trim() || 'mistral-small-latest';
      const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model,
          max_tokens: 12,
          messages: [{ role: 'user', content: 'Réponds uniquement OK.' }],
        }),
      });
      const latencyMs = Math.round(performance.now() - start);
      return {
        ok: res.ok,
        statusCode: res.status,
        latencyMs,
        message: res.ok
          ? `Connexion Mistral AI réussie (${model}).`
          : `Échec Mistral AI (HTTP ${res.status}). Vérifiez votre clé ou quota.`,
      };
    }

    const model = settings.geminiModel.trim() || 'gemini-4-hydrogen';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Réponds uniquement OK.' }] }],
      }),
    });
    const latencyMs = Math.round(performance.now() - start);
    return {
      ok: res.ok,
      statusCode: res.status,
      latencyMs,
      message: res.ok
        ? `Connexion Google Gemini réussie (${model}).`
        : `Échec Google Gemini (HTTP ${res.status}). Vérifiez votre clé ou le nom du modèle.`,
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - start),
      message: `Erreur réseau réelle : ${err instanceof Error ? err.message : 'impossible de joindre le fournisseur'}.`,
    };
  }
}
