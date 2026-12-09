# Connexion de telowel.com — plan, à appliquer seulement après validation de Samuel

Rien n'est modifié dans les DNS tant que ce plan n'est pas validé. Le site reste d'abord publié à l'adresse provisoire
`https://samuelbuggle-crypto.github.io/telowel-site/` (une fois les mentions légales complétées).

## État relevé le 9 décembre 2026 (lecture seule, depuis le PC de Léo)

| Enregistrement | Valeur actuelle | Action prévue |
| --- | --- | --- |
| NS | ns-245-c, ns-84-a, ns-76-b.gandi.net (LiveDNS Gandi) | aucune |
| MX | 10 spool.mail.gandi.net, 50 fb.mail.gandi.net (messagerie Gandi) | **aucune** |
| TXT `@` | `v=spf1 include:_mailcust.gandi.net ?all` (messagerie) | **aucune** |
| TXT `@` | `google-site-verification=…` | aucune |
| TXT `_dmarc` | `v=DMARC1; p=none;` | **aucune** |
| A `@` | 216.24.57.1 (Render : site actuel, page commerciale issue de Base44) | remplacé par les 4 A GitHub |
| AAAA `@` | aucun | ajout des 4 AAAA GitHub |
| CNAME `www` | base44.onrender.com | remplacé par `samuelbuggle-crypto.github.io` |

Conséquence à accepter explicitement : la page actuellement servie sur telowel.com (page d'accueil commerciale avec essai
gratuit, hébergée chez Render) ne sera plus accessible sur ce domaine. Sa page `/privacy` (version du 21 octobre 2026)
sera remplacée par la politique de confidentialité actuelle de l'application ; `/terms` répond aujourd'hui « page
introuvable » et sera créée.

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
4. **Les adresses utilisées par l'application** : `https://telowel.com/terms` et `https://telowel.com/privacy`
   (fichier `src/lib/trialConfig.js` du dépôt principal) sont publiées par le nouveau site (`/terms/` et `/privacy/`).

## Étape 3 — Activer le domaine et HTTPS dans le dépôt

Dépôt `telowel-site` > Settings > Pages > Custom domain : `telowel.com` > Save, attendre la vérification DNS,
puis cocher **Enforce HTTPS** (disponible jusqu'à 24 h après). `www.telowel.com` redirigera alors vers `telowel.com`.

Ensuite : vérifier `https://telowel.com`, `https://www.telowel.com`, l'envoi et la réception d'un mail sur une adresse
@telowel.com, et les liens `/terms` et `/privacy` de l'application.

## Retour arrière

Supprimer les A, AAAA et le CNAME `www` ajoutés et remettre les valeurs de `dns-inventaire.txt`. La messagerie n'est
pas concernée puisque ses enregistrements n'ont pas été modifiés.
