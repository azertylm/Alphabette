/*! coffre-byok.js — Coffre-fort partagé des clés API (Alphabette). Aucune dépendance, aucun traceur.
 * Stockage : localStorage["alphabette_byok_v1"] (une seule saisie pour toutes les applis d'un même domaine).
 * Une clé ne part jamais ailleurs que vers le fournisseur choisi par la personne ; elle n'est jamais écrite en console.
 * Fusion avec l'existant : lit (migration silencieuse, sans rien supprimer) et alimente "alphabette.ia.chaine",
 * la chaîne utilisée par le routeur BYOK du Shell (ia/routeurByok.ts).
 *   AlphabetteByok.getConfigBYOK() / saveConfigBYOK(cfg) / getActiveKey() / clearAllKeys() / etat()
 */
(function () {
  'use strict';
  if (window.AlphabetteByok) return;
  var CLE = 'alphabette_byok_v1', CLE_ANCIENNE = 'alphabette.ia.chaine';
  var FOURNISSEURS = ['mistral', 'openai', 'anthropic', 'gemini', 'openrouter', 'custom'];
  var NOMS = { mistral: 'Mistral', openai: 'OpenAI', anthropic: 'Anthropic', gemini: 'Gemini', openrouter: 'OpenRouter', custom: 'Serveur personnel' };
  var VERS_ROUTEUR = { mistral: 'mistral', openai: 'openai', anthropic: 'claude', gemini: 'gemini' };
  var DEPUIS_ROUTEUR = { mistral: 'mistral', openai: 'openai', claude: 'anthropic', gemini: 'gemini' };

  function vide() { return { version: 1, actif: 'mistral', cles: {}, custom: { url: '', modele: '', cle: '' } }; }
  function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ecrire(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

  function migrer() {
    if (lire(CLE)) return;
    var ancien; try { ancien = JSON.parse(lire(CLE_ANCIENNE) || '[]'); } catch (e) { ancien = []; }
    if (!Array.isArray(ancien) || !ancien.length) return;
    var cfg = vide(), premier = '';
    ancien.forEach(function (m) {
      var f = m && DEPUIS_ROUTEUR[m.fournisseur];
      if (f && m.cle) { cfg.cles[f] = String(m.cle); if (!premier) premier = f; }
    });
    if (premier) { cfg.actif = premier; ecrire(CLE, JSON.stringify(cfg)); }
  }

  function getConfigBYOK() {
    migrer();
    var cfg; try { cfg = JSON.parse(lire(CLE) || 'null'); } catch (e) { cfg = null; }
    if (!cfg || typeof cfg !== 'object') cfg = vide();
    cfg.cles = cfg.cles || {}; cfg.custom = cfg.custom || { url: '', modele: '', cle: '' };
    if (FOURNISSEURS.indexOf(cfg.actif) < 0) cfg.actif = 'mistral';
    return cfg;
  }

  function saveConfigBYOK(cfg) {
    var c = vide();
    if (cfg && FOURNISSEURS.indexOf(cfg.actif) >= 0) c.actif = cfg.actif;
    FOURNISSEURS.forEach(function (f) { if (f !== 'custom' && cfg && cfg.cles && typeof cfg.cles[f] === 'string' && cfg.cles[f].trim()) c.cles[f] = cfg.cles[f].trim(); });
    if (cfg && cfg.custom) c.custom = { url: String(cfg.custom.url || '').trim(), modele: String(cfg.custom.modele || '').trim(), cle: String(cfg.custom.cle || '').trim() };
    var ok = ecrire(CLE, JSON.stringify(c));
    // Alimente le routeur existant : fournisseur actif en tête, les autres en secours (4 maillons au plus).
    var chaine = [];
    Object.keys(c.cles).sort(function (a) { return a === c.actif ? -1 : 1; }).forEach(function (f) {
      if (VERS_ROUTEUR[f]) chaine.push({ fournisseur: VERS_ROUTEUR[f], cle: c.cles[f] });
    });
    if (chaine.length) ecrire(CLE_ANCIENNE, JSON.stringify(chaine.slice(0, 4)));
    try { window.dispatchEvent(new CustomEvent('alphabette:byok-change')); } catch (e) {}
    return ok;
  }

  function getActiveKey() {
    var c = getConfigBYOK();
    if (c.actif === 'custom') return c.custom && c.custom.url ? { fournisseur: 'custom', cle: c.custom.cle || '', url: c.custom.url, modele: c.custom.modele || '' } : null;
    return c.cles[c.actif] ? { fournisseur: c.actif, cle: c.cles[c.actif] } : null;
  }

  function clearAllKeys() {
    try { localStorage.removeItem(CLE); localStorage.removeItem(CLE_ANCIENNE); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('alphabette:byok-change')); } catch (e) {}
  }

  function etat() {
    var a = getActiveKey();
    return a ? 'Clé active : ' + NOMS[a.fournisseur] : 'Mode 100 % local';
  }

  window.AlphabetteByok = {
    FOURNISSEURS: FOURNISSEURS, NOMS: NOMS, CLE: CLE,
    getConfigBYOK: getConfigBYOK, saveConfigBYOK: saveConfigBYOK, getActiveKey: getActiveKey, clearAllKeys: clearAllKeys, etat: etat,
  };
  migrer();
})();
