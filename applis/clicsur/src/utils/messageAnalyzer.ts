import type { AnalysisFinding, MessageAnalysisResult, ParsedLinkInfo } from '../types';

export interface ExampleMessage {
  id: string;
  label: string;
  text: string;
}

export const EXAMPLE_MESSAGES: ExampleMessage[] = [
  {
    id: 'colis',
    label: 'Faux SMS colis',
    text: "Bonjour, votre colis n'a pas pu être livré ce matin (boîte aux lettres trop petite). Merci de reprogrammer la livraison sous 24h en réglant 1,99€ de frais sur https://suivi-colis-fr.relais-infos.xyz/livraison",
  },
  {
    id: 'vitale',
    label: 'Fausse carte Vitale',
    text: "ASSURANCE MALADIE : Votre carte Vitale expire ce soir. Dernier rappel avant suspension de vos remboursements. Mettez à jour votre dossier immédiatement : http://ameli-renouvellement.dossier-sante.top/carte",
  },
  {
    id: 'banque',
    label: 'Faux conseiller bancaire',
    text: "Alerte sécurité Banque : un paiement suspect de 890 € est en cours sur votre carte. Appelez d'urgence notre service fraude au 06 44 12 88 90 ou validez l'annulation avec le code reçu par SMS sur https://bit.ly/annulation-cb-fr",
  },
  {
    id: 'proche',
    label: 'Proche au téléphone cassé',
    text: "Coucou maman c'est moi j'ai cassé mon téléphone et j'ai un nouveau numéro temporaire. Tu peux m'aider ? J'ai une facture urgente à payer aujourd'hui et mon appli bancaire est bloquée, tu peux me faire un virement de 650€ ? Je te rembourse demain !",
  },
];

const SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'cutt.ly',
  'rb.gy',
  'is.gd',
  'ow.ly',
  'goo.gl',
  'shorturl.at',
  'rebrand.ly',
  'tiny.cc',
  'shrtco.de',
  'lnkd.in',
  's.id',
  'urlz.fr',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'click',
  'icu',
  'buzz',
  'online',
  'site',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'pw',
  'club',
  'vip',
  'live',
  'loan',
  'work',
  'support',
  'shop',
  'info',
  'cc',
  'sbs',
  'cfd',
]);

const MULTI_PART_TLDS = new Set([
  'gouv.fr',
  'asso.fr',
  'com.fr',
  'co.uk',
  'org.uk',
  'gov.uk',
  'com.au',
  'co.jp',
  'com.br',
]);

interface BrandRule {
  name: string;
  keywords: string[];
  officialDomains: string[];
}

const KNOWN_BRANDS: BrandRule[] = [
  { name: 'Assurance Maladie (Ameli)', keywords: ['ameli', 'carte vitale', 'assurance maladie', 'cpam'], officialDomains: ['ameli.fr'] },
  { name: 'Impôts / Finances publiques', keywords: ['impots', 'dgfip', 'finances publiques'], officialDomains: ['impots.gouv.fr'] },
  { name: 'ANTAI / Amendes', keywords: ['antai', 'amende', 'contravention', 'stationnement'], officialDomains: ['antai.gouv.fr', 'amendes.gouv.fr'] },
  { name: 'Crit’Air', keywords: ['crit-air', 'critair', 'vignette'], officialDomains: ['certificat-air.gouv.fr'] },
  { name: 'La Poste / Colissimo / Chronopost', keywords: ['laposte', 'colissimo', 'chronopost'], officialDomains: ['laposte.fr', 'chronopost.fr', 'colissimo.fr'] },
  { name: 'Mondial Relay', keywords: ['mondialrelay', 'mondial-relay', 'mondial relay'], officialDomains: ['mondialrelay.fr'] },
  { name: 'CAF', keywords: ['caf.fr', 'allocations familiales'], officialDomains: ['caf.fr'] },
  { name: 'France Travail', keywords: ['francetravail', 'pole-emploi'], officialDomains: ['francetravail.fr'] },
  { name: 'EDF / Engie', keywords: ['edf', 'engie', 'cheque energie'], officialDomains: ['edf.fr', 'engie.fr', 'chequeenergie.gouv.fr'] },
  { name: 'Crédit Agricole', keywords: ['credit-agricole', 'creditagricole'], officialDomains: ['credit-agricole.fr'] },
  { name: 'BNP Paribas', keywords: ['bnpparibas', 'bnp'], officialDomains: ['mabanque.bnpparibas', 'bnpparibas.fr'] },
  { name: 'Société Générale', keywords: ['societegenerale', 'sg.fr'], officialDomains: ['societegenerale.fr', 'sg.fr'] },
  { name: 'La Banque Postale', keywords: ['banquepostale', 'labanquepostale'], officialDomains: ['labanquepostale.fr'] },
  { name: 'Caisse d’Épargne', keywords: ['caisse-epargne', 'caisseepargne'], officialDomains: ['caisse-epargne.fr'] },
  { name: 'Orange / SFR / Free / Bouygues', keywords: ['orange', 'sfr', 'bouyguestelecom', 'free-mobile'], officialDomains: ['orange.fr', 'sfr.fr', 'free.fr', 'bouyguestelecom.fr'] },
  { name: 'PayPal', keywords: ['paypal'], officialDomains: ['paypal.com', 'paypal.fr'] },
  { name: 'Netflix', keywords: ['netflix'], officialDomains: ['netflix.com'] },
  { name: 'Amazon', keywords: ['amazon'], officialDomains: ['amazon.fr', 'amazon.com'] },
  { name: 'Doctolib', keywords: ['doctolib'], officialDomains: ['doctolib.fr'] },
];

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function hasWord(haystack: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![a-z0-9])${escaped}(?:s)?(?![a-z0-9])`).test(haystack);
}

function splitDomain(hostname: string): { subdomain: string; rootDomain: string; tld: string } {
  const clean = hostname.toLowerCase().replace(/\.$/, '');
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 1) {
    return { subdomain: '', rootDomain: clean, tld: '' };
  }
  const lastTwo = parts.slice(-2).join('.');
  if (MULTI_PART_TLDS.has(lastTwo) && parts.length >= 3) {
    const rootDomain = parts.slice(-3).join('.');
    const subdomain = parts.slice(0, -3).join('.');
    return { subdomain, rootDomain, tld: lastTwo };
  }
  const rootDomain = parts.slice(-2).join('.');
  const subdomain = parts.slice(0, -2).join('.');
  const tld = parts[parts.length - 1];
  return { subdomain, rootDomain, tld };
}

function extractRawUrls(text: string): string[] {
  const matches = new Set<string>();
  const urlRegex = /(?:https?:\/\/|www\.)[^\s<>"')]+|(?:[a-zA-Z0-9-]+\.)+(?:fr|com|net|org|eu|info|xyz|top|click|icu|online|site|shop|pro|live|vip|club|tk|ml|ga|cf|gq|ly|co|me|io|be|ch|uk|de|ru|cn|sbs|cfd)(?![a-z0-9@-])(?:\/[^\s<>"')]*)?|(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?\/[^\s<>"')]*/gi;

  let match: RegExpExecArray | null;
  while ((match = urlRegex.exec(text)) !== null) {
    let candidate = match[0].replace(/[.,;:!?)]+$/, '');
    // Skip email addresses (preceded by @)
    const beforeChar = match.index > 0 ? text[match.index - 1] : '';
    if (beforeChar === '@') continue;
    // Skip plain file names like facture.pdf or fichier.com if it's obviously an extension we check separately
    if (/^\S+\.(?:pdf|doc|docx|docm|xls|xlsx|xlsm|zip|rar|7z|apk|exe|scr|html|htm|js|jpg|jpeg|png)$/i.test(candidate) && !candidate.includes('/') && !candidate.startsWith('http')) {
      continue;
    }
    if (candidate.length >= 4) {
      matches.add(candidate);
    }
  }
  return Array.from(matches);
}

function inspectUrl(rawUrl: string): ParsedLinkInfo | null {
  const hasExplicitProtocol = /^https?:\/\//i.test(rawUrl);
  const parseTarget = hasExplicitProtocol ? rawUrl : `https://${rawUrl}`;
  let urlObj: URL;
  try {
    urlObj = new URL(parseTarget);
  } catch {
    return null;
  }

  const protocol = hasExplicitProtocol ? urlObj.protocol.replace(':', '').toLowerCase() : 'non précisé';
  const isInsecureHttp = hasExplicitProtocol && protocol === 'http';
  const hostname = urlObj.hostname.toLowerCase();
  const isRawIp = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname);
  const hasAtSymbol = rawUrl.includes('@');
  const hasPunycodeOrLookalike = hostname.includes('xn--');

  const { subdomain, rootDomain, tld } = isRawIp
    ? { subdomain: '', rootDomain: hostname, tld: '' }
    : splitDomain(hostname);

  const isShortener = SHORTENER_DOMAINS.has(rootDomain) || SHORTENER_DOMAINS.has(hostname);
  const suspiciousTld = !isRawIp && SUSPICIOUS_TLDS.has(tld);

  let impersonatedBrand: string | null = null;
  const fullHostAndPath = normalizeText(`${hostname}${urlObj.pathname}`);
  for (const brand of KNOWN_BRANDS) {
    const isOfficial = brand.officialDomains.some(
      (official) => rootDomain === official || hostname.endsWith(`.${official}`) || hostname === official,
    );
    if (!isOfficial) {
      const mentionsBrand = brand.keywords.some((kw) => {
        const cleanKw = normalizeText(kw).replace(/[\s_-]+/g, '');
        // Les noms très courts (edf, caf, sfr…) doivent former un mot à part.
        if (cleanKw.length <= 4) return hasWord(fullHostAndPath, cleanKw);
        return fullHostAndPath.replace(/[-_]/g, '').includes(cleanKw);
      });
      if (mentionsBrand) {
        impersonatedBrand = brand.name;
        break;
      }
    }
  }

  const warnings: string[] = [];
  if (impersonatedBrand) {
    warnings.push(
      `Ce lien imite « ${impersonatedBrand} », mais le vrai site propriétaire est « ${rootDomain} ».`,
    );
  }
  if (isShortener) {
    warnings.push('Ce lien est raccourci : il masque la vraie destination finale.');
  }
  if (isRawIp) {
    warnings.push('Ce lien pointe vers une suite de chiffres au lieu d’un vrai nom de site.');
  }
  if (hasAtSymbol) {
    warnings.push('Le symbole « @ » dans un lien sert souvent à tromper sur le vrai site.');
  }
  if (hasPunycodeOrLookalike) {
    warnings.push('Ce lien contient des caractères inhabituels qui peuvent imiter un vrai nom de site.');
  }
  if (isInsecureHttp) {
    warnings.push('Adresse en « http » (connexion non protégée), très rare pour un vrai organisme.');
  }
  if (suspiciousTld) {
    warnings.push(`La terminaison « .${tld} » est très souvent utilisée pour des sites éphémères d’arnaque.`);
  }
  if (subdomain && subdomain.split('.').length >= 2) {
    warnings.push('Le lien empile plusieurs sous-adresses pour noyer le vrai nom du site.');
  }

  return {
    raw: rawUrl,
    protocol,
    isInsecureHttp,
    subdomain,
    rootDomain,
    path: `${urlObj.pathname === '/' ? '' : urlObj.pathname}${urlObj.search}`,
    isShortener,
    isRawIp,
    hasAtSymbol,
    hasPunycodeOrLookalike,
    suspiciousTld,
    impersonatedBrand,
    warnings,
  };
}

export function analyzeMessageLocally(input: string): MessageAnalysisResult {
  const trimmed = input.trim();
  const normalized = normalizeText(trimmed);
  const findings: AnalysisFinding[] = [];
  let riskScore = 0;

  // 1. Links inspection
  const rawUrls = extractRawUrls(trimmed);
  const links: ParsedLinkInfo[] = [];

  for (const raw of rawUrls) {
    const parsed = inspectUrl(raw);
    if (!parsed) continue;
    links.push(parsed);

    if (parsed.impersonatedBrand) {
      riskScore += 5;
      findings.push({
        id: `link-brand-${parsed.raw}`,
        severity: 'high',
        category: 'link',
        title: `Adresse internet trompeuse (${parsed.impersonatedBrand})`,
        detail: `Le lien semble évoquer ${parsed.impersonatedBrand}, mais il appartient en réalité à « ${parsed.rootDomain} ». Un vrai service officiel utilise son propre site.`,
      });
    }
    if (parsed.isShortener) {
      riskScore += 3;
      findings.push({
        id: `link-short-${parsed.raw}`,
        severity: 'medium',
        category: 'link',
        title: 'Lien raccourci qui cache la vraie adresse',
        detail: `Le service « ${parsed.rootDomain} » masque le site où vous allez réellement atterrir. Les banques et administrations n’utilisent pas ce procédé pour des démarches sensibles.`,
      });
    }
    if (parsed.isRawIp || parsed.hasAtSymbol || parsed.hasPunycodeOrLookalike) {
      riskScore += 4;
      findings.push({
        id: `link-obfuscated-${parsed.raw}`,
        severity: 'high',
        category: 'link',
        title: 'Structure de lien anormale ou piégée',
        detail: `L’adresse « ${parsed.raw} » utilise une astuce technique destinée à masquer sa véritable origine.`,
      });
    }
    if (parsed.suspiciousTld) {
      riskScore += 3;
      findings.push({
        id: `link-tld-${parsed.raw}`,
        severity: 'high',
        category: 'link',
        title: `Site internet peu habituel (${parsed.rootDomain})`,
        detail: `La fin d’adresse de « ${parsed.rootDomain} » est très fréquemment utilisée pour créer rapidement des faux sites.`,
      });
    }
    if (parsed.isInsecureHttp) {
      riskScore += 2;
      findings.push({
        id: `link-http-${parsed.raw}`,
        severity: 'medium',
        category: 'link',
        title: 'Lien sans protection (http)',
        detail: 'Ce lien commence par « http:// » sans le « s » de sécurité. Ne saisissez jamais de mot de passe ou de carte bancaire sur ce type de page.',
      });
    }
  }

  // 2. Text signals
  const urgencyPatterns = [
    'sous 24h', 'sous 48h', 'dernier rappel', 'derniere relance', 'avant suspension',
    'compte suspendu', 'compte bloque', 'carte bloquee', 'expire ce soir', 'expire aujourd',
    'amende majoree', 'immediatement', 'sans delai', 'd\'urgence', 'tres urgent', 'avant suppression',
  ];
  if (urgencyPatterns.some((p) => normalized.includes(p))) {
    riskScore += 2;
    findings.push({
      id: 'text-urgency',
      severity: 'medium',
      category: 'text',
      title: 'Pression pour vous faire agir dans la précipitation',
      detail: 'Le message met la pression avec un délai très court ou une menace de blocage. C’est la technique n° 1 des arnaqueurs pour empêcher de réfléchir.',
    });
  }

  const smsCodePatterns = [
    'code recu par sms', 'code sms', 'code a 6 chiffres', 'code de confirmation',
    'validez l\'annulation', 'valider l\'operation', 'dicter le code', 'transmettre le code',
  ];
  if (smsCodePatterns.some((p) => normalized.includes(p))) {
    riskScore += 5;
    findings.push({
      id: 'text-smscode',
      severity: 'high',
      category: 'text',
      title: 'Demande de code de sécurité ou de validation bancaire',
      detail: 'Un code reçu par SMS sert à autoriser une action importante ou un paiement. Aucun conseiller honnête ne vous demandera jamais de le communiquer ni de « valider une annulation ».',
    });
  }

  const paymentPatterns = [
    'frais de port', 'frais de douane', '1,99', '2,99', '0,99', 'carte bancaire',
    'coordonnees bancaires', 'cryptogramme', 'virement', 'iban', 'rib', 'regler',
    'payer une facture', 'paiement suspect',
  ];
  if (paymentPatterns.some((p) => hasWord(normalized, p))) {
    riskScore += 2;
    findings.push({
      id: 'text-payment',
      severity: 'medium',
      category: 'text',
      title: 'Demande d’argent, de petits frais ou de coordonnées bancaires',
      detail: 'Les arnaques au colis ou aux amendes demandent souvent une toute petite somme (1 ou 2 €) pour récupérer en réalité vos numéros de carte bancaire.',
    });
  }

  const familyScamSignals = [
    'casse mon telephone', 'casse mon tel', 'nouveau numero', 'numero temporaire',
    'coucou maman', 'coucou papa', 'appli bancaire est bloquee', 'je te rembourse demain',
  ];
  const familyMatches = familyScamSignals.filter((p) => normalized.includes(p)).length;
  if (familyMatches >= 2 || (familyMatches >= 1 && (normalized.includes('virement') || normalized.includes('payer') || normalized.includes('aider')))) {
    riskScore += 5;
    findings.push({
      id: 'text-family',
      severity: 'high',
      category: 'text',
      title: 'Schéma typique de l’arnaque au « proche qui a cassé son téléphone »',
      detail: 'Des escrocs se font passer pour un enfant ou un proche avec un nouveau numéro pour demander un virement urgent. Appelez toujours votre proche sur son ancien numéro habituel ou posez une question personnelle.',
    });
  }

  const prizePatterns = [
    'vous avez gagne', 'felicitations', 'tirage au sort', 'lot a reclamer',
    'remboursement en attente', 'remboursement disponible', 'cheque energie', 'cadeau gratuit',
  ];
  if (prizePatterns.some((p) => normalized.includes(p))) {
    riskScore += 2;
    findings.push({
      id: 'text-prize',
      severity: 'medium',
      category: 'text',
      title: 'Promesse de gain ou de remboursement inattendu',
      detail: 'Un organisme sérieux ne vous demande jamais de cliquer sur un lien reçu par SMS pour toucher un remboursement ou un cadeau.',
    });
  }

  // Mobile number or surcharged number used in an official-sounding context
  const hasMobileNumber = /\b0[67](?:[\s.-]?\d{2}){4}\b/.test(trimmed);
  const hasSurchargedNumber = /\b08\s?9\d(?:[\s.-]?\d{2}){3}\b|\b36\d{2}\b/.test(trimmed);
  const soundsOfficial =
    /banque|conseiller|service fraude|assurance maladie|impot|colis|amende|livraison|administration|police|gendarmerie/.test(
      normalized,
    );

  if (hasSurchargedNumber) {
    riskScore += 4;
    findings.push({
      id: 'text-surcharged',
      severity: 'high',
      category: 'text',
      title: 'Numéro de téléphone surtaxé repéré',
      detail: 'Ce message contient un numéro payant (type 089x). N’appelez jamais ce numéro.',
    });
  } else if (hasMobileNumber && soundsOfficial) {
    riskScore += 3;
    findings.push({
      id: 'text-mobile-official',
      severity: 'high',
      category: 'text',
      title: 'Numéro de portable inhabituel pour un organisme',
      detail: 'Un service fraude bancaire ou une administration ne vous demande pas de rappeler un numéro de téléphone portable (06 ou 07) communiqué dans un SMS.',
    });
  }

  // Brand mentioned in text with links that don't belong to that brand
  if (links.length > 0) {
    for (const brand of KNOWN_BRANDS) {
      const mentionedInText = brand.keywords.some((kw) => hasWord(normalized, normalizeText(kw)));
      if (mentionedInText) {
        const anyOfficial = links.some((l) =>
          brand.officialDomains.some((d) => l.rootDomain === d),
        );
        const alreadyFlagged = findings.some((f) => f.title.includes(brand.name));
        if (!anyOfficial && !alreadyFlagged) {
          riskScore += 4;
          findings.push({
            id: `text-brand-mismatch-${brand.name}`,
            severity: 'high',
            category: 'link',
            title: `Le message parle de « ${brand.name} », mais le lien mène ailleurs`,
            detail: `Les adresses présentes dans ce message ne correspondent pas au site officiel (${brand.officialDomains.join(' ou ')}).`,
          });
        }
      }
    }
  }

  // 3. Attachment / file extension inspection
  const highRiskExtRegex = /\b[\w-]+\.(apk|exe|scr|bat|cmd|vbs|js|msi|docm|xlsm|pptm|iso|lnk)\b/gi;
  const mediumRiskExtRegex = /\b[\w-]+\.(zip|rar|7z|html|htm|svg)\b/gi;
  const docExtRegex = /\b[\w-]+\.(pdf|docx|xlsx)\b/gi;

  const highFiles = Array.from(new Set((trimmed.match(highRiskExtRegex) ?? []).map((f) => f.toLowerCase())));
  const medFiles = Array.from(new Set((trimmed.match(mediumRiskExtRegex) ?? []).map((f) => f.toLowerCase())));
  const docFiles = Array.from(new Set((trimmed.match(docExtRegex) ?? []).map((f) => f.toLowerCase())));

  if (highFiles.length > 0) {
    riskScore += 5;
    findings.push({
      id: 'file-high',
      severity: 'high',
      category: 'attachment',
      title: `Pièce jointe dangereuse repérée (${highFiles.join(', ')})`,
      detail: 'Ce type de fichier peut installer un programme nuisible sur votre téléphone ou ordinateur. Ne l’ouvrez jamais s’il vient d’un message inattendu.',
    });
  }
  if (medFiles.length > 0) {
    riskScore += 3;
    findings.push({
      id: 'file-med',
      severity: 'medium',
      category: 'attachment',
      title: `Pièce jointe à ouvrir avec grande prudence (${medFiles.join(', ')})`,
      detail: 'Les archives (.zip, .rar) et fichiers web (.html) servent souvent à cacher une fausse page de connexion ou un fichier piégé.',
    });
  }
  if (docFiles.length > 0) {
    findings.push({
      id: 'file-doc',
      severity: 'info',
      category: 'attachment',
      title: `Document mentionné (${docFiles.join(', ')})`,
      detail: 'Un document PDF ou bureautique peut être légitime, mais vérifiez que vous attendiez bien cet envoi et ne cliquez pas sur des liens suspects à l’intérieur.',
    });
  }

  if (riskScore >= 5) {
    return {
      level: 'high',
      headline: "Risque élevé d'arnaque",
      summary:
        'Plusieurs signaux caractéristiques d’un faux message ont été repérés. Ne cliquez sur aucun lien, ne répondez pas et ne rappelez pas de numéro contenu dans ce message.',
      links,
      findings,
      recommendedAction:
        'En cas de doute sur votre compte ou un colis, ouvrez vous-même votre application habituelle ou appelez l’organisme par son numéro officiel habituel.',
    };
  }

  if (riskScore >= 2) {
    return {
      level: 'medium',
      headline: 'Prudence recommandée',
      summary:
        'Ce message comporte au moins un élément qui mérite une vérification avant toute action.',
      links,
      findings,
      recommendedAction:
        'Prenez le temps de vérifier l’information directement depuis le site officiel tapé par vos soins, ou en appelant votre interlocuteur par son numéro connu.',
    };
  }

  return {
    level: 'low',
    headline: 'Aucun piège évident repéré (restez vigilant)',
    summary:
      'L’analyse locale n’a pas détecté d’indice classique d’arnaque dans ce texte. Cela ne garantit pas à 100 % que le message est authentique.',
    links,
    findings,
    recommendedAction:
      'Si la demande vous semble inhabituelle (argent, urgence, document inattendu), confirmez toujours par un autre moyen avant d’agir.',
  };
}
