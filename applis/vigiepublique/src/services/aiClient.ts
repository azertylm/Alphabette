import type {
  AiAnalysisResponse,
  AiConfig,
  BoampNotice,
  DetectorItem,
  EntrepriseRecord,
  InvestigatorProfile,
  LocalDocumentAnalysis,
} from '../types';
import { decodeEffectif, decodeNatureJuridique, formatEuro } from './openData';

export const DEFAULT_AI_CONFIG: AiConfig = {
  provider: 'openrouter',
  apiKey: '',
  model: 'mistralai/mistral-large-2512',
  multiAiEnabled: false,
  multiAiSlots: [
    {
      id: 'audit',
      angle: 'Audit financier & flux publics',
      model: '~anthropic/claude-haiku-latest',
      enabled: true,
    },
    {
      id: 'droit',
      angle: 'Droit public, marchés & conformité',
      model: 'mistralai/mistral-large-2512',
      enabled: true,
    },
    {
      id: 'investigation',
      angle: 'Investigation & gouvernance',
      model: '~openai/gpt-mini-latest',
      enabled: false,
    },
  ],
};

export const PROVIDER_MODELS: Record<AiConfig['provider'], { id: string; label: string }[]> = {
  openrouter: [
    { id: 'mistralai/mistral-large-2512', label: 'Mistral Large (OpenRouter)' },
    { id: '~anthropic/claude-haiku-latest', label: 'Claude Haiku (dernière version) (OpenRouter)' },
    { id: '~openai/gpt-mini-latest', label: 'GPT mini (dernière version) (OpenRouter)' },
    { id: '~google/gemini-flash-latest', label: 'Gemini Flash (dernière version) (OpenRouter)' },
    ],
  mistral: [
    { id: 'mistral-small-latest', label: 'Mistral Small (rapide)' },
    { id: 'mistral-medium-latest', label: 'Mistral Medium (équilibré)' },
    { id: 'mistral-large-latest', label: 'Mistral Large (analyse approfondie)' },
  ],
  gemini: [
    { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (rapide)' },
    { id: 'gemini-4-neon', label: 'Gemini 4 Neon (raisonnement avancé)' },
  ],
};

const PROFILE_LABELS: Record<InvestigatorProfile, string> = {
  journaliste: 'Journaliste d’investigation (vérification contradictoire, droit de réponse, recoupement documentaire)',
  police_magistrat: 'Police financière / Magistrat (qualification juridique potentielle, pièces à réquisitionner, chronologie factuelle)',
  parlementaire: 'Parlementaire / Collaborateur (questions écrites, auditions en commission, contrôle budgétaire, saisine Cour des comptes)',
  citoyen: 'Citoyen / Vigie locale (demandes CADA, contrôle citoyen, pédagogie claire sans jargon)',
};

export function buildFactualContextText(
  entity: EntrepriseRecord | null,
  notices: BoampNotice[],
  localDoc: LocalDocumentAnalysis | null
): string {
  const parts: string[] = [];

  if (entity) {
    parts.push('=== DONNÉES PUBLIQUES VÉRIFIÉES (API RECHERCHE D’ENTREPRISES - ÉTAT FRANÇAIS) ===');
    parts.push(`Raison sociale : ${entity.nom_complet}`);
    parts.push(`SIREN : ${entity.siren}`);
    parts.push(`Nature juridique : ${decodeNatureJuridique(entity.nature_juridique)}`);
    parts.push(`Date de création : ${entity.date_creation || 'Non renseignée'}`);
    parts.push(`État administratif : ${entity.etat_administratif === 'A' ? 'Active' : entity.etat_administratif || 'Inconnu'}`);
    parts.push(`Effectifs : ${decodeEffectif(entity.tranche_effectif_salarie)}`);
    parts.push(`Activité principale (NAF) : ${entity.activite_principale || 'Non renseignée'}`);
    if (entity.siege?.adresse) {
      parts.push(`Siège : ${entity.siege.adresse}`);
    }
    const flags: string[] = [];
    if (entity.complements?.est_ess) flags.push('Économie sociale et solidaire (ESS)');
    if (entity.complements?.est_service_public) flags.push('Service public');
    if (entity.complements?.est_societe_mission) flags.push('Société à mission');
    if (entity.complements?.est_organisme_formation) flags.push('Organisme de formation');
    if (entity.complements?.est_association) flags.push('Association');
    if (flags.length > 0) parts.push(`Statuts particuliers : ${flags.join(', ')}`);

    if (entity.dirigeants && entity.dirigeants.length > 0) {
      parts.push('Dirigeants déclarés :');
      entity.dirigeants.slice(0, 12).forEach((d) => {
        if (d.denomination) {
          parts.push(`- [Personne morale] ${d.denomination} (SIREN ${d.siren || 'n/c'}) — ${d.qualite || 'Mandat non précisé'}`);
        } else {
          parts.push(`- ${[d.prenoms, d.nom].filter(Boolean).join(' ')} — ${d.qualite || 'Dirigeant'}`);
        }
      });
    }

    if (entity.finances && Object.keys(entity.finances).length > 0) {
      parts.push('Données financières publiées (INPI / DGFiP) :');
      Object.entries(entity.finances)
        .sort(([a], [b]) => b.localeCompare(a))
        .slice(0, 5)
        .forEach(([year, fin]) => {
          parts.push(`- ${year} : Chiffre d’affaires ${formatEuro(fin.ca)} | Résultat net ${formatEuro(fin.resultat_net)}`);
        });
    } else {
      parts.push('Données financières publiées : Aucune donnée de CA / résultat publiée dans ce flux (peut indiquer une confidentialité légale, un retard de dépôt ou une entité dispensée).');
    }
  }

  if (notices.length > 0) {
    parts.push('\n=== AVIS MARCHÉS PUBLICS RÉELS (BOAMP - DILA) ===');
    notices.slice(0, 8).forEach((n, idx) => {
      parts.push(
        `${idx + 1}. [${n.dateparution || 'Date n/c'}] ${n.nature_libelle || 'Avis'} — Acheteur : ${n.nomacheteur} — Objet : ${n.objet} (Réf. ${n.idweb})`
      );
    });
  }

  if (localDoc) {
    parts.push(`\n=== DOCUMENT LOCAL IMPORTÉ PAR L’UTILISATEUR (${localDoc.fileName}) ===`);
    parts.push(`Extrait (${localDoc.wordCount} mots, tronqué à 6 000 caractères si plus long) :`);
    parts.push(localDoc.rawText.slice(0, 6000));
  }

  return parts.join('\n');
}

function buildSystemInstruction(
  profile: InvestigatorProfile,
  detector: DetectorItem | null,
  citizenMode: boolean,
  angle?: string
): string {
  const baseRules = `Tu es un assistant méthodologique d'enquête publique pour l'outil « Vigie Publique ».
RÈGLES DÉONTOLOGIQUES ABSOLUES :
1. Tu ne portes JAMAIS d'accusation. Tu formules uniquement des PISTES D'ENQUÊTE MÉTHODOLOGIQUES À VÉRIFIER, dans le respect strict de la présomption d'innocence.
2. Tu n'inventes AUCUN fait, AUCUN chiffre, AUCUN nom ni AUCUNE date absents des données réelles fournies ci-dessous. Si une information manque, tu indiques explicitement quelle pièce publique officielle consulter pour la vérifier.
3. Tu utilises un français simple, direct et rigoureux. Si tu emploies un terme financier ou juridique technique, tu l'expliques immédiatement entre parenthèses.
4. Tu distingues clairement les constats factuels issus des données transmises des hypothèses de travail à vérifier contradictoirement.
${angle ? `5. Angle spécifique demandé pour cette contribution du Conseil multi-IA : ${angle}.` : ''}
Profil de l'utilisateur : ${PROFILE_LABELS[profile]}.
${
  detector
    ? `Grille de détecteur activée (#${detector.id} — ${detector.title}) : ${detector.summary}. Signaux faibles à examiner : ${detector.weakSignals.join(' ; ')}.`
    : ''
}`;

  if (citizenMode) {
    return `${baseRules}

FORMAT ATTENDU (MODE VIGIE CITOYENNE — VULGARISATION EN 5 POINTS SANS JARGON) :
1. En bref : ce que disent les données publiques réelles (3 phrases simples, sans accusation).
2. Les 5 points clés à comprendre sans jargon (numérotés 1 à 5).
3. Les 3 questions légitimes qu'un citoyen peut poser (ou demander via une lettre CADA).
4. Où vérifier soi-même (documents publics précis à consulter).`;
  }

  return `${baseRules}

FORMAT ATTENDU (CLAIR ET STRUCTURÉ) :
1. CONSTATS FACTUELS ISSUS DES DONNÉES FOURNIES (uniquement ce qui est présent dans le dossier, ou mention explicite des données manquantes).
2. SIGNAUX FAIBLES MÉTHODOLOGIQUES À CREUSER (hypothèses neutres à vérifier, jamais d'accusation).
3. LES 10 QUESTIONS PRÉCISES À POSER EN AUDITION OU INTERVIEW CONTRADICTOIRE (numérotées de 1 à 10, factuelles, ouvertes et sourcées).
4. FEUILLE DE ROUTE ADAPTÉE AU PROFIL (${profile}) : étapes concrètes de vérification, documents administratifs/judiciaires/financiers à consulter ou demander.`;
}

async function callSingleProvider(
  config: AiConfig,
  modelOverride: string | undefined,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const apiKey = config.apiKey.trim();
  const model = (modelOverride || config.model).trim();

  if (!apiKey) {
    throw new Error(
      'Aucune clé API configurée. Ouvrez le tiroir « Réglages & Clé IA » pour saisir votre propre clé OpenRouter, Mistral ou Gemini.'
    );
  }

  if (config.provider === 'openrouter') {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'https://alphabette.fr',
        'X-Title': 'Vigie Publique',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message || `Erreur HTTP ${res.status} depuis OpenRouter.`;
      throw new Error(msg);
    }
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error('OpenRouter a renvoyé une réponse vide.');
    return String(text);
  }

  if (config.provider === 'mistral') {
    const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.message || data?.error?.message || `Erreur HTTP ${res.status} depuis Mistral.`;
      throw new Error(msg);
    }
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error('Mistral a renvoyé une réponse vide.');
    return String(text);
  }

  // Gemini REST API (direct BYOK static mode — key passed in header, never in URL)
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: userPrompt }],
        },
      ],
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Erreur HTTP ${res.status} depuis l'API Gemini.`;
    throw new Error(msg);
  }
  const parts = data?.candidates?.[0]?.content?.parts;
  const text = Array.isArray(parts)
    ? parts.map((p: { text?: string }) => p.text || '').join('')
    : '';
  if (!text) throw new Error("L'API Gemini a renvoyé une réponse vide.");
  return text;
}

export async function runInvestigationAnalysis(params: {
  config: AiConfig;
  profile: InvestigatorProfile;
  entity: EntrepriseRecord | null;
  notices: BoampNotice[];
  localDoc: LocalDocumentAnalysis | null;
  detector: DetectorItem | null;
  citizenMode: boolean;
  useMultiAi: boolean;
}): Promise<AiAnalysisResponse[]> {
  const { config, profile, entity, notices, localDoc, detector, citizenMode, useMultiAi } = params;
  const factualPayload = buildFactualContextText(entity, notices, localDoc);

  if (!factualPayload.trim()) {
    throw new Error(
      'Aucune donnée publique réelle ni aucun document local n’est chargé. Lancez d’abord une recherche Open Data ou importez un texte.'
    );
  }

  const userPrompt = `Voici le dossier factuel brut à analyser (données publiques réelles et/ou document importé par l'utilisateur) :\n\n${factualPayload}\n\nProduis une analyse méthodologique rigoureuse en respectant strictement la séparation entre constats factuels et pistes d'enquête à vérifier.`;

  if (useMultiAi && config.provider === 'openrouter') {
    const activeSlots = config.multiAiSlots.filter((s) => s.enabled && s.model.trim());
    if (activeSlots.length < 2) {
      throw new Error(
        'Activez au moins 2 modèles dans « Réglages & Clé IA » pour utiliser le Conseil multi-IA OpenRouter.'
      );
    }

    const calls = activeSlots.map(async (slot): Promise<AiAnalysisResponse> => {
      try {
        const sys = buildSystemInstruction(profile, detector, citizenMode, slot.angle);
        const content = await callSingleProvider(config, slot.model, sys, userPrompt);
        return {
          provider: 'openrouter',
          model: slot.model,
          angle: slot.angle,
          content,
          timestamp: new Date().toISOString(),
        };
      } catch (err) {
        return {
          provider: 'openrouter',
          model: slot.model,
          angle: slot.angle,
          content: '',
          timestamp: new Date().toISOString(),
          error: err instanceof Error ? err.message : 'Erreur inconnue sur ce modèle.',
        };
      }
    });

    const settled = await Promise.allSettled(calls);
    return settled.map((r, i): AiAnalysisResponse =>
      r.status === 'fulfilled'
        ? r.value
        : { provider: 'openrouter', model: activeSlots[i].model, angle: activeSlots[i].angle, content: '', timestamp: new Date().toISOString(), error: String(r.reason) }
    );
  }

  const sys = buildSystemInstruction(profile, detector, citizenMode);
  const content = await callSingleProvider(config, undefined, sys, userPrompt);
  return [
    {
      provider: config.provider,
      model: config.model,
      content,
      timestamp: new Date().toISOString(),
    },
  ];
}

export async function testAiConnection(
  config: AiConfig
): Promise<{ ok: boolean; latencyMs: number; message: string }> {
  const start = performance.now();
  try {
    const reply = await callSingleProvider(
      config,
      undefined,
      'Tu es un test de connectivité technique. Réponds uniquement par : OK.',
      'Réponds OK.'
    );
    const latencyMs = Math.round(performance.now() - start);
    return {
      ok: true,
      latencyMs,
      message: `Connexion confirmée (${config.provider} · ${config.model}) en ${latencyMs} ms. Réponse reçue : « ${reply.slice(0, 40)} ».`,
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    return {
      ok: false,
      latencyMs,
      message: err instanceof Error ? err.message : 'Échec de connexion inconnu.',
    };
  }
}
