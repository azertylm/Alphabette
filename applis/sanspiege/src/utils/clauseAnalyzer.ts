export type ClauseVerdictType =
  | 'cocher_pour_refuser'
  | 'laisser_vide_pour_refuser'
  | 'decocher_pour_refuser'
  | 'vigilance_clause';

export interface SensitiveMatch {
  id: string;
  label: string;
  explanation: string;
  matchedText: string;
}

export interface ClauseAnalysisResult {
  verdict: ClauseVerdictType;
  verdictTitle: string;
  verdictDetail: string;
  hasDoubleNegation: boolean;
  matches: SensitiveMatch[];
  highlightedSegments: Array<{ text: string; highlighted: boolean }>;
}

interface PatternRule {
  id: string;
  label: string;
  explanation: string;
  regex: RegExp;
}

const SENSITIVE_RULES: PatternRule[] = [
  {
    id: 'partenaires',
    label: 'Partage avec des partenaires commerciaux',
    explanation:
      'Vos coordonnées peuvent être transmises ou revendues à d’autres entreprises qui vous contacteront ensuite.',
    regex:
      /\b(partenaires?\s+commerciaux|partenaires?\s+privilégiés?|sociétés?\s+partenaires?|filiales?\s+et\s+partenaires?|tiers\s+commerciaux|entités?\s+du\s+groupe)\b/gi,
  },
  {
    id: 'cession',
    label: 'Cession ou transmission à des tiers',
    explanation:
      'L’entreprise s’autorise à communiquer, louer ou céder votre fiche client à des organismes extérieurs.',
    regex:
      /\b(cession\s+à\s+des\s+tiers|céder\s+à\s+des\s+tiers|transmis(?:es?)?\s+à\s+des\s+tiers|transmission\s+à\s+des\s+tiers|location\s+de\s+fichier|courtiers?\s+en\s+données?)\b/gi,
  },
  {
    id: 'hors_ue',
    label: 'Transfert hors Union européenne',
    explanation:
      'Vos données peuvent être hébergées ou traitées dans des pays où la protection juridique est moins stricte qu’en Europe.',
    regex:
      /\b(hors\s+(?:de\s+l['’])?(?:union\s+européenne|ue)|pays\s+tiers|en\s+dehors\s+de\s+l['’]espace\s+économique\s+européen)\b/gi,
  },
  {
    id: 'reconduction',
    label: 'Reconduction automatique (tacite)',
    explanation:
      'Le contrat se renouvelle tout seul à l’échéance si vous ne résiliez pas dans les délais prévus.',
    regex:
      /\b(reconduction\s+tacite|tacitement\s+reconduit|renouvellement\s+automatique|renouvelé\s+automatiquement|prorogation\s+automatique)\b/gi,
  },
  {
    id: 'profilage',
    label: 'Profilage et ciblage comportemental',
    explanation:
      'Vos achats, visites ou habitudes sont analysés pour dresser un portrait détaillé et pousser des offres ciblées.',
    regex:
      /\b(profilage|profil\s+commercial|offres?\s+personnalisées?|publicités?\s+ciblées?|analyse\s+de\s+vos\s+habitudes|comportement\s+d['’]achat|historique\s+d['’]achats?)\b/gi,
  },
  {
    id: 'frais_auto',
    label: 'Prélèvement ou frais automatiques',
    explanation:
      'Une option gratuite au départ peut basculer automatiquement vers un tarif payant sans nouveau feu vert.',
    regex:
      /\b(frais\s+automatiques?|facturation\s+automatique|prélevé\s+automatiquement|prélèvement\s+automatique|puis\s+\d+[\s,.]?\d*\s*€|à\s+défaut\s+de\s+résiliation)\b/gi,
  },
  {
    id: 'retractation',
    label: 'Renonciation au droit de rétractation',
    explanation:
      'En acceptant cette mention, vous perdez tout ou partie de vos 14 jours légaux pour changer d’avis.',
    regex:
      /\b(renonce(?:r|z)?\s+(?:expressément\s+)?(?:à\s+mon|au)\s+droit\s+de\s+rétractation|sans\s+droit\s+de\s+rétractation|exécution\s+immédiate\s+avant\s+la\s+fin\s+du\s+délai)\b/gi,
  },
  {
    id: 'engagement',
    label: 'Durée d’engagement ou frais de sortie',
    explanation:
      'Vous restez lié sur une durée minimale et une résiliation anticipée peut entraîner des pénalités.',
    regex:
      /\b(engagement\s+minimal|période\s+minimale\s+d['’]engagement|frais\s+de\s+résiliation|pénalités?\s+de\s+résiliation|indemnité\s+de\s+résiliation)\b/gi,
  },
  {
    id: 'unilateral',
    label: 'Modification unilatérale du tarif ou du contrat',
    explanation:
      'Le vendeur se réserve le droit de faire évoluer les conditions ou les prix en cours de route.',
    regex:
      /\b(modifier\s+unilatéralement|révision\s+tarifaire|se\s+réserve\s+le\s+droit\s+de\s+modifier|indexation\s+annuelle)\b/gi,
  },
];

export const CLAUSE_EXAMPLES: Array<{ id: string; title: string; text: string }> = [
  {
    id: 'double-negation',
    title: 'Double négation tordue',
    text: "Cochez cette case si vous ne souhaitez pas recevoir par téléphone, courrier ou courriel les offres personnalisées de notre société et de nos partenaires commerciaux.",
  },
  {
    id: 'partenaires',
    title: 'Partage aux partenaires commerciaux',
    text: "J'accepte que mes coordonnées soient transmises à des tiers et partenaires privilégiés, y compris hors Union européenne, à des fins de prospection commerciale et de publicités ciblées.",
  },
  {
    id: 'reconduction',
    title: 'Reconduction automatique cachée',
    text: "Le premier mois est offert. À défaut de résiliation 48 heures avant l'échéance, l'abonnement est renouvelé automatiquement avec prélèvement automatique de 19,90 € par mois et engagement minimal de 12 mois. Je renonce expressément à mon droit de rétractation.",
  },
  {
    id: 'profilage',
    title: 'Profilage des achats',
    text: "En validant ma carte de fidélité, j'autorise le profilage de mon historique d'achats et l'analyse de vos habitudes de consommation pour recevoir des offres personnalisées et participer à la cession à des tiers.",
  },
];

export function analyzeClauseLocally(rawText: string): ClauseAnalysisResult {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  // Détection de doubles négations explicites ("je refuse de ne pas", "cochez si vous ne refusez pas", "ne pas m'opposer")
  const doubleNegationPatterns = [
    /\brefuse(?:r|z)?\s+de\s+ne\s+pas\b/i,
    /\bne\s+pas\s+m['’]opposer\b/i,
    /\bne\s+souhaite(?:z)?\s+pas\s+refuser\b/i,
    /\bne\s+m['’]oppose\s+pas\s+à\s+ne\s+pas\b/i,
    /\bpas\s+d['’]opposition\b/i,
    /\bdécochez\s+si\s+vous\s+ne\s+souhaitez\s+pas\b/i,
  ];
  const hasDoubleNegation = doubleNegationPatterns.some((re) => re.test(lower));

  // Détection de formulation de case à cocher
  const mentionsDecocher = /\bdécoche(?:z|r)\b/i.test(lower);
  const mentionsCocher = /\bcoche(?:z|r)\b|\bcase\b/i.test(lower);

  const isNegativeOptOut =
    /\bsi\s+vous\s+ne\s+souhaitez\s+pas\b/i.test(lower) ||
    /\bsi\s+vous\s+ne\s+voulez\s+pas\b/i.test(lower) ||
    /\bsi\s+vous\s+refusez\b/i.test(lower) ||
    /\bje\s+ne\s+souhaite\s+pas\b/i.test(lower) ||
    /\bje\s+ne\s+veux\s+pas\b/i.test(lower) ||
    /\bje\s+m['’]oppose\b/i.test(lower) ||
    /\bje\s+refuse\s+(?:de\s+recevoir|que|le\s+partage|la\s+transmission)\b/i.test(lower) ||
    /\bopposition\s+au\s+démarchage\b/i.test(lower);

  const isPositiveOptIn =
    /\bj['’]accepte\b/i.test(lower) ||
    /\bj['’]autorise\b/i.test(lower) ||
    /\bje\s+souhaite\s+recevoir\b/i.test(lower) ||
    /\bje\s+consens\b/i.test(lower) ||
    /\boui,\s+je\s+veux\b/i.test(lower) ||
    /\bje\s+reconnais\s+et\s+accepte\b/i.test(lower) ||
    /\bje\s+renonce\b/i.test(lower);

  let verdict: ClauseVerdictType;
  let verdictTitle: string;
  let verdictDetail: string;

  if (/\bdécochez\s+si\s+vous\s+ne\s+souhaitez\s+pas\b/i.test(lower) || mentionsDecocher) {
    verdict = 'decocher_pour_refuser';
    verdictTitle = 'DÉCOCHER POUR REFUSER';
    verdictDetail =
      'Cette case est souvent cochée d’avance : retirez la coche si vous ne voulez pas donner votre accord.';
  } else if (hasDoubleNegation) {
    // Double négation : "je refuse de ne pas recevoir" ou "ne pas m'opposer" => accepter = laisser coché / cocher
    verdict = 'laisser_vide_pour_refuser';
    verdictTitle = 'LAISSER VIDE POUR REFUSER';
    verdictDetail =
      'Attention, double négation détectée : deux négations s’annulent et reviennent à dire « oui ». Laissez la case vide pour refuser.';
  } else if (isNegativeOptOut) {
    verdict = 'cocher_pour_refuser';
    verdictTitle = 'COCHER POUR REFUSER';
    verdictDetail =
      'Formulation inversée : ici, cocher la case signifie que vous dites NON au démarchage ou au partage.';
  } else if (isPositiveOptIn || mentionsCocher) {
    verdict = 'laisser_vide_pour_refuser';
    verdictTitle = 'LAISSER VIDE POUR REFUSER';
    verdictDetail =
      'En cochant, vous donnez votre accord. Si cette case est facultative, laissez-la vide pour protéger vos données.';
  } else {
    verdict = 'vigilance_clause';
    verdictTitle = 'CLAUSE À LIRE DE PRÈS';
    verdictDetail =
      'Ce texte ressemble à un extrait de conditions générales plutôt qu’à une simple case : vérifiez les points surlignés ci-dessous avant de valider.';
  }

  // Repérage des expressions sensibles et intervalles à surligner
  const matches: SensitiveMatch[] = [];
  const intervals: Array<{ start: number; end: number }> = [];

  for (const rule of SENSITIVE_RULES) {
    rule.regex.lastIndex = 0;
    let foundFirst: string | null = null;
    let match: RegExpExecArray | null;
    while ((match = rule.regex.exec(text)) !== null) {
      if (!foundFirst) {
        foundFirst = match[0];
      }
      intervals.push({ start: match.index, end: match.index + match[0].length });
      if (match.index === rule.regex.lastIndex) {
        rule.regex.lastIndex++;
      }
    }
    if (foundFirst) {
      matches.push({
        id: rule.id,
        label: rule.label,
        explanation: rule.explanation,
        matchedText: foundFirst,
      });
    }
  }

  // Fusion des intervalles qui se chevauchent
  intervals.sort((a, b) => a.start - b.start);
  const merged: Array<{ start: number; end: number }> = [];
  for (const current of intervals) {
    const last = merged[merged.length - 1];
    if (last && current.start <= last.end) {
      last.end = Math.max(last.end, current.end);
    } else {
      merged.push({ ...current });
    }
  }

  const highlightedSegments: Array<{ text: string; highlighted: boolean }> = [];
  let cursor = 0;
  for (const seg of merged) {
    if (seg.start > cursor) {
      highlightedSegments.push({ text: text.slice(cursor, seg.start), highlighted: false });
    }
    highlightedSegments.push({ text: text.slice(seg.start, seg.end), highlighted: true });
    cursor = seg.end;
  }
  if (cursor < text.length) {
    highlightedSegments.push({ text: text.slice(cursor), highlighted: false });
  }

  return {
    verdict,
    verdictTitle,
    verdictDetail,
    hasDoubleNegation,
    matches,
    highlightedSegments,
  };
}
