# telowel-site — site vitrine de Telowel (telowel.com)

Une page de présentation, une page de mentions légales et une page 404. Site **statique** : pas de base de données,
pas de JavaScript côté visiteur, pas de cookie, aucune ressource chargée depuis un autre site (polices embarquées).
Le générateur n'utilise que Node.js (version 18 ou plus), **sans aucune dépendance npm**.

## Arborescence

| Chemin | Rôle |
| --- | --- |
| `config/site.json` | **Le seul fichier à modifier** : accroche, coordonnées, mentions légales, réglage de la vidéo |
| `src/assets/` | Feuille de style, logos (repris de l'application), polices Fraunces et Inter (licence OFL) |
| `src/video/` | Fichiers de la vidéo en mode « fichier » (voir `src/video/LISEZ-MOI.txt`) |
| `scripts/build.mjs` | Génère le site dans `dist/` |
| `scripts/check.mjs` | Contrôle le site généré ; `--strict` est exigé avant toute mise en ligne |
| `scripts/video.mjs` | Change le mode de la vidéo en une commande |
| `scripts/serve.mjs` | Aperçu local sur http://localhost:8080 |
| `scripts/site.test.mjs` | Tests du générateur |
| `.github/workflows/publication.yml` | Tests, contrôle strict puis publication sur GitHub Pages à chaque push sur `main` |
| `docs/DNS.md` | Plan de connexion de telowel.com (à valider avant application) |

## Commandes

```
npm run build          # génère dist/
npm test               # tests du générateur
npm run check          # contrôle (avertit des valeurs à compléter)
npm run check:strict   # contrôle de mise en ligne (bloque les valeurs à compléter)
npm run serve          # aperçu local
```

## Avant la première mise en ligne

Remplacer toutes les valeurs « À COMPLÉTER » de `config/site.json` (contact, éditeur, directeur de la publication).
Tant qu'il en reste une, la publication automatique s'arrête au contrôle strict : rien n'est mis en ligne.

## Intégrer ou remplacer la vidéo

Trois modes, choisis par `video.mode` dans `config/site.json` :

| Mode | Usage | Commande |
| --- | --- | --- |
| `attente` | Emplacement provisoire (état actuel) | `node scripts/video.mjs attente` |
| `fichier` | La vidéo est publiée avec le site : déposer `telowel.mp4` (moins de 95 Mo), `affiche.jpg`, `telowel-fr.vtt` et `transcription.txt` dans `src/video/` | `node scripts/video.mjs fichier` |
| `integration` | La vidéo est hébergée ailleurs : coller l'adresse **d'intégration** (https) fournie par l'hébergeur | `node scripts/video.mjs integration https://…` |

La commande vérifie les fichiers, régénère le site et n'enregistre le changement que si tout est correct.
En mode `integration`, l'origine du lecteur est ajoutée automatiquement à la politique de sécurité de la page et
mentionnée dans les mentions légales. Remplacer la vidéo plus tard = remplacer le fichier ou l'adresse, puis relancer
la même commande et pousser sur `main`.

## Sécurité

- Politique de sécurité (CSP) stricte dans chaque page : aucun script, styles, images et polices du site uniquement,
  aucun cadre externe sauf le lecteur vidéo déclaré.
- Aucune donnée collectée : ni formulaire, ni cookie, ni mesure d'audience.
- HTTPS fourni par GitHub Pages (certificat automatique), forcé une fois le domaine connecté (voir `docs/DNS.md`).

## Hébergement

GitHub Pages, gratuit pour un dépôt public. Le dépôt ne contient aucun secret.
