---
name: rediger-probleme
description: Rédige ou réécrit le bloc « Ce qui posait problème » d'un ticket RGAA (champ `probleme` de data/tickets.json) pour qu'une auditrice ou un PO le lise en dix secondes et sache quoi regarder. À utiliser quand un ticket est créé ou modifié, quand un résumé est jugé trop long ou trop technique, ou quand on demande de « reprendre », « simplifier » ou « rendre actionnable » ce bloc.
---

# Rédiger « Ce qui posait problème »

Ce bloc ouvre la fiche de recette d'un ticket. Sa lectrice est **l'auditrice ou le PO qui va vérifier la correction** : elle connaît le RGAA, pas le code. Après lecture, elle doit pouvoir dire « je sais quoi chercher, et sur quel écran ».

Le résumé technique (`resume`) reste destiné aux développeurs : on ne le modifie pas. On écrit à côté le champ `probleme`.

## Format

```json
"probleme": {
  "bref": "Une phrase : ce que la personne rencontre, et qui est gêné.",
  "points": ["Écran ou élément : ce qui ne va pas.", "…"]
}
```

- `bref` : **une seule phrase**, 200 caractères au plus. Elle décrit l'effet pour la personne (au clavier, au lecteur d'écran, en zoom, etc.), pas la cause dans le code.
- `points` : **1 à 5 puces**, 170 caractères au plus chacune. Chaque puce commence par **l'endroit** tel qu'on le voit à l'écran (nom de la page, de la fenêtre, du bouton), puis « : » (espace avant et après), puis le défaut observable. L'endroit tient en 70 caractères.
- Plus de cinq défauts : regrouper par mécanisme commun (« Tous les formulaires : … »), ne pas allonger la liste. Le détail reste dans la vue Dév.

## Règles

1. **L'audit fait foi.** Si le ticket porte des remarques d'audit (Ara), le bloc reprend *leur* constat, avec leurs mots simplifiés. Ne jamais écrire qu'un critère jugé non conforme par l'audit est « conforme », « hors périmètre », « une simple recommandation » ou « à relativiser » : cet avis appartient au résumé technique, pas à ce bloc.
2. **Décrire ce qui se voit ou s'entend**, pas l'implémentation. « Le message de succès disparaît sans être annoncé » et non « le toast a `[hasAriaRole]="false"` ».
3. **Rien de ce qui suit** : chemin ou nom de fichier, numéro de ligne, identifiant de commit, numéro de version, nom de composant ou de classe (`app-…`, `dsfr-…`, `fr-…`, `ngx-…`), identifiant de remarque (`D-477814`), décompte de remarques (« 56 des 59 »), code interne de mécanisme (« M1 », « M2 »).
4. **Pas d'état d'avancement.** Ni « corrigé depuis », ni « reste à faire », ni « partiel » : le bloc décrit le problème tel qu'il a été constaté. L'avancement est affiché ailleurs dans la fiche.
5. **Pas de solution.** Les correctifs sont dans « À faire », les contrôles dans « Vérifications ».
6. **Vocabulaire.** Phrases courtes au présent, sujet-verbe-complément. Les noms d'attributs, d'éléments et de rôles restent en anglais et ne sont cités que si l'auditrice en a besoin pour vérifier (`aria-live`, `role="alert"`, `alt`, `<h1>`), deux au plus par bloc. Les libellés d'interface sont cités entre guillemets français, tels qu'affichés.
7. **Les adresses de page** (`/account`, `/manage`) sont permises ; préférer le nom de la page quand il existe (« Mon compte », « Liste des domiciliés »).
8. **Ticket ajouté hors audit** (aucune remarque d'audit) : le dire dans `bref` par « Repéré à la lecture du code : … », pour que la lectrice sache qu'aucun auditeur ne l'a constaté.
9. **Ne rien inventer.** Tout ce qui est écrit vient des remarques d'audit, du résumé ou des constats du ticket. En cas de doute sur un écran, ne pas le citer.

## Exemple

Résumé technique (à ne pas reproduire) :

> Presque aucun message de statut de DomiFa n'est restitué. Le seul canal des succès et de la plupart des erreurs, le toast app-custom-toastr, est un dsfr-alert dont le rôle est désactivé ([hasAriaRole]="false"), créé par *ngIf et masqué après 10 s […] (54 des 64 remarques Ara). […] conforme depuis v2.257.5 […]

Bloc attendu :

```json
{
  "bref": "Les messages de confirmation et d'erreur ne sont pas annoncés par le lecteur d'écran : la personne ne sait pas si son action a réussi.",
  "points": [
    "Tous les écrans : le message qui apparaît en haut après une action (« Note enregistrée », « Code validé »…) n'est pas lu et disparaît au bout de 10 secondes.",
    "Formulaires (contact, structure, état civil, rendez-vous) : les erreurs de champ ne sont pas annoncées au moment où elles apparaissent.",
    "Fenêtre du code de confirmation : ni l'erreur, ni le renvoi du code, ni la fin du délai ne sont annoncés.",
    "Réception de courrier et chargements (import, ajout de document) : les compteurs et l'attente ne sont pas restitués."
  ]
}
```

## Marche à suivre

Depuis la racine du dépôt :

1. `node .claude/skills/rediger-probleme/probleme.mjs lots <dossier> [mon|domifa] [--tous]` écrit dans `<dossier>` un fichier par lot de tickets, avec pour chacun le titre, le critère, le résumé, les constats et le **texte des remarques d'audit**. Sans `--tous`, seuls les tickets sans champ `probleme` sont repris.
2. Rédiger, pour chaque ticket du lot, l'objet `{ "bref", "points" }` et écrire un fichier JSON `{ "<id du ticket>": { … }, … }`.
3. `node .claude/skills/rediger-probleme/probleme.mjs verifier <fichier.json>` contrôle le format et les interdits (règles 1, 3 et 4). Corriger jusqu'à zéro erreur ; relire soi-même les règles que le script ne sait pas juger (2, 5, 8, 9).
4. `node .claude/skills/rediger-probleme/probleme.mjs integrer <fichier.json>…` inscrit les blocs dans `data/tickets.json` (seul le champ `probleme` est touché), puis `node build.mjs`.
