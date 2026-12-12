/**
 * Clean printable paper backup sheet (visible only via @media print).
 * Allows users to write essential recovery info by pen and store safely at home.
 */
export function PrintableBackupSheet() {
  const essentialAccounts = [
    'Boîte mail principale (ex. Orange, Gmail, Free…)',
    'Banque (site ou appli officielle)',
    'Impôts (impots.gouv.fr)',
    'Assurance Maladie (ameli.fr)',
    'Téléphone / Opérateur mobile',
    'Autre compte important',
  ];

  return (
    <div className="print-only p-6 text-black bg-white">
      <div className="border-2 border-black rounded-lg p-6 space-y-5">
        <div className="border-b-2 border-black pb-3">
          <h2 className="text-2xl font-bold">ClicSûr — Ma fiche papier de secours</h2>
          <p className="text-sm mt-1">
            À remplir au stylo et à ranger dans un endroit sûr chez vous (jamais dans votre sac ni près de votre
            ordinateur). Ne la photographiez pas.
          </p>
        </div>

        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="border border-black p-2.5 text-left w-1/3">Compte essentiel</th>
              <th className="border border-black p-2.5 text-left w-1/3">Identifiant / Adresse mail</th>
              <th className="border border-black p-2.5 text-left w-1/3">Indice ou phrase de passe</th>
            </tr>
          </thead>
          <tbody>
            {essentialAccounts.map((account) => (
              <tr key={account}>
                <td className="border border-black p-3 font-semibold align-top">{account}</td>
                <td className="border border-black p-3 h-14 align-top" />
                <td className="border border-black p-3 h-14 align-top" />
              </tr>
            ))}
          </tbody>
        </table>

        <div className="grid grid-cols-2 gap-4 pt-2">
          <div className="border border-black rounded p-3 space-y-2">
            <p className="font-bold text-sm">Numéro d’opposition bancaire (au dos de ma carte)</p>
            <div className="border-b border-dotted border-black h-7" />
          </div>
          <div className="border border-black rounded p-3 space-y-2">
            <p className="font-bold text-sm">Proche de confiance à appeler en cas de doute</p>
            <div className="border-b border-dotted border-black h-7" />
          </div>
        </div>

        <div className="border border-black rounded p-3 space-y-2">
          <p className="font-bold text-sm">Question secrète choisie avec ma famille (thème uniquement)</p>
          <div className="border-b border-dotted border-black h-7" />
        </div>

        <p className="text-xs pt-2">
          Rappels officiels gratuits en France : 33700 (SMS suspects) · Perceval sur masecurite.interieur.gouv.fr (fraude carte) ·
          Cybermalveillance.gouv.fr (aide gratuite).
        </p>
      </div>
    </div>
  );
}
