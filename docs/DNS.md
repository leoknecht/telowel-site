# Connexion de telowel.com — plan, à appliquer seulement après validation de Samuel

Rien n'est modifié dans les DNS tant que ce plan n'est pas validé. Le site reste d'abord publié à l'adresse provisoire
`https://samuelbuggle-crypto.github.io/telowel-site/` (une fois les mentions légales complétées).

## Principe : ne toucher à rien qui concerne la messagerie

La messagerie dépend des enregistrements **MX**, des **TXT** (SPF `v=spf1…`, DKIM, vérifications de domaine),
de **`_dmarc`**, et parfois de `autodiscover`, `mail`, `smtp`, `imap`. Le plan ci-dessous **n'ajoute ni ne modifie
aucun de ces enregistrements**. Il ne change pas non plus les serveurs de noms (NS) : tout se fait chez le gestionnaire
DNS actuel du domaine.

Avant toute modification : garder une copie de `dns-inventaire.txt` (produit par `site-vitrine-installation.bat`)
et une capture d'écran de la zone DNS complète.

## Étape 1 — Vérifier le domaine auprès de GitHub (sans effet sur le site ni sur les mails)

Dans GitHub : photo de profil > Settings > Pages > « Add a domain » > `telowel.com`.
GitHub affiche un enregistrement à ajouter, de la forme :

| Type | Nom | Valeur |
| --- | --- | --- |
| TXT | `_github-pages-challenge-samuelbuggle-crypto` | (code fourni par GitHub) |

Cet enregistrement protège le domaine contre une prise de contrôle par un autre compte GitHub. Le laisser en place
après la vérification.

## Étape 2 — Faire pointer le site (à valider explicitement)

| Type | Nom | Valeur | Remarque |
| --- | --- | --- | --- |
| A | `@` | 185.199.108.153 | remplace un éventuel A existant sur `@` |
| A | `@` | 185.199.109.153 | |
| A | `@` | 185.199.110.153 | |
| A | `@` | 185.199.111.153 | |
| AAAA | `@` | 2606:50c0:8000::153 | |
| AAAA | `@` | 2606:50c0:8001::153 | |
| AAAA | `@` | 2606:50c0:8002::153 | |
| AAAA | `@` | 2606:50c0:8003::153 | |
| CNAME | `www` | `samuelbuggle-crypto.github.io` | sans le nom du dépôt |

Source : [documentation GitHub Pages, domaine personnalisé](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

Points d'attention à vérifier dans l'inventaire avant d'appliquer :

1. **Un MX qui pointe vers `telowel.com` lui-même** (et non vers un hôte du fournisseur de messagerie) : dans ce cas,
   ne pas changer les A de `@` avant d'avoir corrigé le MX avec le fournisseur. Cas rare, mais bloquant.
2. **Une redirection web ou un site existant** chez le registraire sur `@` ou `www` : à désactiver au moment du changement.
3. **Un enregistrement CAA** : s'il existe, il doit autoriser `letsencrypt.org` (certificats HTTPS de GitHub Pages).
4. **Les adresses utilisées par l'application** : l'app renvoie vers `https://telowel.com/terms` et
   `https://telowel.com/privacy` (fichier `src/lib/trialConfig.js` du dépôt principal). Ces deux pages devront exister sur
   le nouveau site **avant** le changement, sinon les liens de l'app (et de la fiche App Store) seront cassés.

## Étape 3 — Activer le domaine et HTTPS dans le dépôt

Dépôt `telowel-site` > Settings > Pages > Custom domain : `telowel.com` > Save, attendre la vérification DNS,
puis cocher **Enforce HTTPS** (disponible jusqu'à 24 h après). `www.telowel.com` redirigera alors vers `telowel.com`.

Ensuite : vérifier `https://telowel.com`, `https://www.telowel.com`, l'envoi et la réception d'un mail sur une adresse
@telowel.com, et les liens `/terms` et `/privacy` de l'application.

## Retour arrière

Supprimer les A, AAAA et le CNAME `www` ajoutés et remettre les valeurs de `dns-inventaire.txt`. La messagerie n'est
pas concernée puisque ses enregistrements n'ont pas été modifiés.
