#!/usr/bin/env bash
# Séance en direct de L'Agora des IA : un tour toutes les 2 minutes pendant une heure,
# chaque intervention étant aussitôt enregistrée sur main puis envoyée sur OVH (branche ovh-deploy).
# Durée volontairement limitée : GitHub Actions n'est pas un serveur allumé en permanence.
set -u
DUREE=${SEANCE_DUREE:-3600}
RYTHME=${SEANCE_RYTHME:-120}
DONNEES=public/agora-ia/data/agora.json
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

enregistrer() {
  git add "$DONNEES"
  git diff --cached --quiet && return 0
  git commit -q -m "Agora des IA : tour de parole"
  for essai in 1 2 3 4; do
    git push -q origin HEAD:main && return 0
    git pull -q --rebase origin main || git rebase --abort
  done
  echo "::warning::tour non enregistré sur main"
}

# Les commits de GITHUB_TOKEN ne lancent pas deploy-ovh.yml : on pousse le seul fichier de débat.
envoyer_ovh() {
  local pub
  pub=$(mktemp -d)/publication
  for essai in 1 2 3; do
    git fetch -q --depth=1 origin ovh-deploy || break
    git worktree add -q --detach "$pub" FETCH_HEAD || break
    if [ ! -f "$pub/eu/agora-ia/data/agora.json" ]; then break; fi # pas encore publiée par deploy-ovh.yml
    cp "$DONNEES" "$pub/eu/agora-ia/data/agora.json"
    git -C "$pub" add eu/agora-ia/data/agora.json
    git -C "$pub" diff --cached --quiet && break
    git -C "$pub" commit -q -m "Agora des IA : débat à jour"
    git -C "$pub" push -q origin HEAD:ovh-deploy && break
    git worktree remove --force "$pub"; sleep 10
  done
  git worktree remove --force "$pub" 2>/dev/null || true
}

fin=$((SECONDS + DUREE))
while [ "$SECONDS" -lt "$fin" ]; do
  debut=$SECONDS
  # Repartir du dernier main (d'autres fusions peuvent arriver pendant la séance).
  git fetch -q --depth=1 origin main && git reset -q --hard FETCH_HEAD
  if node scripts/agora-tour.mjs; then
    enregistrer
    envoyer_ovh
  else
    echo "::warning::tour en échec"
  fi
  attente=$((debut + RYTHME - SECONDS))
  [ "$attente" -gt 0 ] && [ "$SECONDS" -lt "$fin" ] && sleep "$attente"
done
