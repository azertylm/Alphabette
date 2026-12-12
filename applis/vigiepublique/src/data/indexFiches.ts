// Index statique léger des fiches publiées dans L'Index de l'Argent Magique (passerelle locale, aucun réseau).
export const FICHES_INDEX: { slug: string; nom: string; cles: string[] }[] = [
  { slug: "vincent-bollore", nom: "Vincent Bolloré", cles: ["bollore"] },
  { slug: "jerome-cahuzac", nom: "Jérôme Cahuzac", cles: ["cahuzac"] },
  { slug: "patrick-balkany", nom: "Patrick Balkany", cles: ["balkany"] },
  { slug: "francois-fillon", nom: "François Fillon", cles: ["fillon"] },
  { slug: "bernard-arnault", nom: "Bernard Arnault (Galaxie LVMH / Agache)", cles: ["arnault", "lvmh", "financiere agache"] },
  { slug: "xavier-niel", nom: "Xavier Niel (Iliad / NJJ)", cles: ["xavier niel", "iliad"] },
  { slug: "nicolas-dufourcq", nom: "Nicolas Dufourcq (Direction de BPI France)", cles: ["dufourcq"] },
  { slug: "alexandre-benalla", nom: "Alexandre Benalla", cles: ["benalla"] },
  { slug: "airbus", nom: "Airbus", cles: ["airbus"] },
  { slug: "mcdonalds-france", nom: "McDonald's France", cles: ["mcdonald"] },
  { slug: "google-france", nom: "Google (Alphabet) France", cles: ["google"] },
  { slug: "societe-generale", nom: "Société Générale", cles: ["societe generale"] },
  { slug: "ubs-france", nom: "UBS (Suisse / France)", cles: ["ubs"] },
  { slug: "mckinsey-france", nom: "McKinsey France", cles: ["mckinsey"] },
  { slug: "orpea-emeis", nom: "Orpea (devenu Emeis)", cles: ["orpea", "emeis"] },
  { slug: "ardian-blackrock", nom: "Ardian & BlackRock (Finance de l'ombre & Finance passive)", cles: ["ardian", "blackrock"] },
  { slug: "bpifrance-systeme", nom: "BPI France (Banque Publique d'Investissement)", cles: ["bpifrance", "bpi france"] },
  { slug: "aides-publiques-entreprises", nom: "Les Aides Publiques aux Entreprises (sans contrepartie)", cles: ["aides publiques aux entreprises"] },
  { slug: "pnf-justice-negociee", nom: "Le Parquet National Financier — La Justice Négociée (CJIP / CRPC)", cles: ["parquet national financier"] },
  { slug: "pantouflage-bercy-hatvp", nom: "Le Pantouflage Bercy ↔ Finance & la HATVP", cles: ["pantouflage"] },
  { slug: "concessions-autoroutes", nom: "Les Concessions d'Autoroutes Privatisées", cles: ["concessions d autoroutes", "vinci autoroutes"] },
  { slug: "cumex-cumcum", nom: "Affaire « CumEx / CumCum » (Arbitrage de dividendes)", cles: ["cumex", "cumcum"] },
  { slug: "fonds-marianne", nom: "Affaire du Fonds Marianne", cles: ["fonds marianne"] },
  { slug: "credit-lyonnais", nom: "Scandale du Crédit Lyonnais", cles: ["credit lyonnais"] },
  { slug: "fraudes-maprimerenov-cpf", nom: "Fraudes massives à MaPrimeRénov' et au CPF", cles: ["maprimerenov"] },
  { slug: "fonds-secondaires-voiture-balai", nom: "Les « Fonds Secondaires / Voiture-Balai » du Private Equity", cles: ["fonds secondaire"] },
  { slug: "cabinets-conseil-ministeres", nom: "Affaire des Cabinets de Conseil dans les Ministères", cles: ["cabinets de conseil"] },
  { slug: "hopitaux-cliniques-sale-leaseback", nom: "Affaire des Hôpitaux & Cliniques en « Sale & Leaseback » / LBO", cles: ["sale and leaseback", "sale leaseback"] },
];

const normaliser = (t: string) =>
  ` ${t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;

/** Fiche dont un mot-clé entier figure dans le texte recherché. */
export function ficheCorrespondante(texte: string) {
  const t = normaliser(texte);
  return FICHES_INDEX.find((f) => f.cles.some((c) => t.includes(` ${c} `))) ?? null;
}
