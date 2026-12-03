#!/bin/sh
# Publie l'état commité (HEAD) sur GitHub, qui le déploie sur GitHub Pages (.github/workflows/pages.yml).
# Le dépôt GitHub est public : on y pousse un commit « instantané » par publication, signé avec l'adresse
# noreply GitHub, pour que ni l'historique ni les emails des commits du dépôt GitLab n'y figurent.
# Prérequis : remote `github` (https://github.com/SocialGouv/domifa-rgaa-dsfr.git) et `gh` connecté.
set -e
git fetch -q github
tree=$(git rev-parse 'HEAD^{tree}')
if [ "$tree" = "$(git rev-parse 'github/main^{tree}')" ]; then echo "Rien à publier : GitHub est à jour."; exit 0; fi
mail=$(gh api user --jq '"\(.id)+\(.login)@users.noreply.github.com"')
nom=$(gh api user --jq '.login')
commit=$(GIT_AUTHOR_NAME="$nom" GIT_AUTHOR_EMAIL="$mail" GIT_COMMITTER_NAME="$nom" GIT_COMMITTER_EMAIL="$mail" \
  git commit-tree "$tree" -p github/main -m "Publication : $(git log -1 --format=%s)")
git push github "$commit:refs/heads/main"
echo "Publié. Suivre le déploiement : gh run watch -R SocialGouv/domifa-rgaa-dsfr"
