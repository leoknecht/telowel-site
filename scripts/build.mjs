#!/usr/bin/env node
// Génère le site statique dans dist/ à partir de config/site.json et de src/.
// Aucune dépendance : Node 18+ suffit.  Usage : node scripts/build.mjs
// Variable facultative SITE_BASE (ex. "/telowel-site/") pour un aperçu servi sous un sous-chemin.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
export const TODO = 'À COMPLÉTER';

export function loadConfig(file = path.join(ROOT, 'config', 'site.json')) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

const MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
export const dateFr = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${Number(m[3])} ${MOIS[Number(m[2]) - 1]} ${m[1]}` : String(iso ?? ''); };
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isTodo = (v) => typeof v === 'string' && v.includes(TODO);
// Texte affiché : une valeur à compléter reste visible et repérable (bloque la mise en ligne).
const show = (v) => (isTodo(v) ? `<span class="todo">${esc(v)}</span>` : esc(v));
const mail = (v) => (!isTodo(v) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || '') ? `<a href="mailto:${esc(v)}">${esc(v)}</a>` : show(v));
const tel = (v) => (!isTodo(v) && /\d/.test(v || '') ? `<a href="tel:${esc(String(v).replace(/[^\d+]/g, ''))}">${esc(v)}</a>` : show(v));

export function videoOrigin(cfg) {
  if (cfg.video?.mode !== 'integration') return null;
  const u = new URL(cfg.video.integration.url); // lève une erreur si l'adresse est invalide
  if (u.protocol !== 'https:') throw new Error('video.integration.url doit commencer par https://');
  return u.origin;
}

export function csp(cfg) {
  const frame = videoOrigin(cfg) || "'none'";
  return [
    "default-src 'none'", "style-src 'self'", "img-src 'self'", "font-src 'self'", "media-src 'self'",
    `frame-src ${frame}`, "base-uri 'none'", "form-action 'none'", 'upgrade-insecure-requests',
  ].join('; ');
}

// Bloc vidéo : seul endroit à faire évoluer quand la vidéo définitive arrivera (voir README).
export function videoBlock(cfg, srcDir = SRC) {
  const v = cfg.video || {};
  const title = esc(v.titre || 'Présentation vidéo');
  const exists = (rel) => rel && fs.existsSync(path.join(srcDir, rel));
  let inner;
  if (v.mode === 'attente') {
    inner = `<div class="video-placeholder" role="img" aria-label="Emplacement de la vidéo de présentation">
          <img src="assets/logo-clair.svg" alt="" width="104" height="104">
          <strong>${title}</strong>
          <span>Vidéo disponible très prochainement</span>
        </div>`;
  } else if (v.mode === 'fichier') {
    const f = v.fichier || {};
    if (!exists(f.mp4)) throw new Error(`Mode « fichier » : la vidéo ${f.mp4} est absente de src/.`);
    const poster = exists(f.affiche) ? ` poster="${esc(f.affiche)}"` : '';
    const track = exists(f.sous_titres) ? `\n          <track kind="captions" src="${esc(f.sous_titres)}" srclang="fr" label="Français" default>` : '';
    inner = `<video controls preload="metadata" playsinline${poster} aria-label="${title}">
          <source src="${esc(f.mp4)}" type="video/mp4">${track}
          <p>Votre navigateur ne lit pas la vidéo : <a href="${esc(f.mp4)}">la télécharger (MP4)</a>.</p>
        </video>`;
  } else if (v.mode === 'integration') {
    videoOrigin(cfg);
    inner = `<iframe src="${esc(v.integration.url)}" title="${title}" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  } else {
    throw new Error(`video.mode inconnu : « ${v.mode} » (attente, fichier ou integration).`);
  }
  let transcript = '';
  if (v.mode !== 'attente' && exists(v.transcription)) {
    const txt = fs.readFileSync(path.join(srcDir, v.transcription), 'utf8').trim();
    if (txt) transcript = `\n      <details class="transcript"><summary>Lire le texte de la vidéo</summary><div>${esc(txt)}</div></details>`;
  }
  const extra = v.audio === 'musique' ? 'musique seule, texte à l\'écran' : 'sous-titres disponibles';
  const caption = v.mode === 'attente' ? '' : `\n      <p class="video-caption">${title} · ${esc(v.duree || '')} · ${extra}</p>`;
  return `<div class="video-block" id="video">
      <div class="video-frame">
        ${inner}
      </div>${caption}${transcript}
    </div>`;
}

function head(cfg, { title, description, rel, canonicalPath }) {
  const base = String(cfg.domaine || '').replace(/\/$/, '');
  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${csp(cfg)}">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(base + canonicalPath)}">
  <meta name="theme-color" content="#536e60">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="fr_FR">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(base + canonicalPath)}">
  <meta property="og:image" content="${esc(base)}/assets/icon-512.png">
  <link rel="icon" type="image/svg+xml" href="${rel}assets/favicon.svg">
  <link rel="apple-touch-icon" href="${rel}assets/icon-512.png">
  <link rel="preload" href="${rel}assets/fonts/fraunces.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${rel}assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${rel}assets/styles.css">
</head>`;
}

function header(cfg, rel, withContact = true) {
  return `<a class="skip" href="#contenu">Aller au contenu</a>
<header class="site-header">
  <div class="wrap">
    <a class="brand" href="${rel || './'}" aria-label="${esc(cfg.nom)}, accueil"><picture><source srcset="${rel}assets/logo-clair.svg" media="(prefers-color-scheme: dark)"><img src="${rel}assets/logo.svg" alt="" width="40" height="40"></picture><span>${esc(cfg.nom)}</span></a>
    ${withContact ? `<a class="header-link" href="${rel}#contact">Nous contacter</a>` : ''}
  </div>
</header>`;
}

function footer(cfg, rel) {
  const year = String(cfg.mise_a_jour || '').slice(0, 4) || new Date().getFullYear();
  return `<footer class="site-footer">
  <div class="wrap">
    <span>© ${esc(year)} ${esc(cfg.nom)}</span>
    <nav aria-label="Liens légaux"><a href="${rel}mentions-legales/">Mentions légales</a><a href="${rel}privacy/">Confidentialité de l'application</a><a href="${rel}terms/">Conditions d'utilisation</a></nav>
  </div>
</footer>`;
}

export function renderIndex(cfg, srcDir = SRC) {
  return `${head(cfg, { title: `${cfg.nom} — ${cfg.accroche}`, description: cfg.description, rel: '', canonicalPath: '/' })}
<body>
${header(cfg, '', false)}
<main id="contenu">
  <div class="hero">
    <div class="wrap">
      <p class="eyebrow">Prévention par l'activité physique</p>
      <h1>${esc(cfg.accroche)}</h1>
      <p class="lead">${esc(cfg.description)}</p>
      ${videoBlock(cfg, srcDir)}
    </div>
  </div>

  <section aria-labelledby="t-approche">
    <div class="wrap">
      <div class="rule" aria-hidden="true"></div>
      <h2 class="section-title" id="t-approche">Notre approche</h2>
      <p class="section-intro">Dépasser les programmes standardisés en tenant compte de ce qui rend la pratique possible, ou non, pour chaque personne : sa physiologie, son contexte hormonal, ses contraintes quotidiennes et ses besoins.</p>
      <ul class="pillars">
        <li><span class="num">01</span><h3>Prévention</h3><p>Faire passer de la recommandation à une pratique régulière et durable.</p></li>
        <li><span class="num">02</span><h3>Personnalisation</h3><p>Âge, niveau, contraintes, ressentis et contexte hormonal ajustent chaque semaine.</p></li>
        <li><span class="num">03</span><h3>Science</h3><p>Des publications authentifiées, expliquées et reliées à la pratique.</p></li>
        <li><span class="num">04</span><h3>Accessibilité</h3><p>Un coût technique par personne qui reste bas quand le nombre d'utilisateurs augmente.</p></li>
      </ul>
    </div>
  </section>

  <section class="approach" aria-labelledby="t-ensemble">
    <div class="wrap">
      <div>
        <div class="rule" aria-hidden="true"></div>
        <h2 class="section-title" id="t-ensemble">Construire ensemble de nouvelles perspectives de prévention</h2>
      </div>
      <div>
        <p>Telowel est conçu pour renforcer l'action des acteurs de la prévention, sans s'y substituer. Telowel s'inscrit dans une démarche de promotion de la santé par l'activité physique, sans finalité diagnostique ou thérapeutique ni revendication de prévention d'une maladie spécifique.</p>
        <ul class="contexts">
          <li><strong>ARS et acteurs territoriaux de santé</strong> : des initiatives numériques complémentaires aux politiques de promotion de l'activité physique et de prévention, adaptées aux priorités régionales.</li>
          <li><strong>Maisons Sport-Santé et professionnels</strong> : prolonger l'accompagnement humain dans la vie quotidienne, entre deux rendez-vous, sans jamais s'y substituer.</li>
          <li><strong>Collectivités territoriales</strong> : des dispositifs accessibles à des populations plus larges, ajustés aux besoins et aux ressources du territoire.</li>
          <li><strong>Programmes ciblés</strong> : personnes sédentaires, seniors, femmes en périménopause ou ménopausées, personnes en reprise d'activité.</li>
        </ul>
        <p>Dans le cadre de collaborations institutionnelles, ce modèle pourrait permettre d'envisager un accès gratuit ou financièrement accessible pour les bénéficiaires ; les modalités restent à définir ensemble.</p>
      </div>
    </div>
  </section>

  <section aria-labelledby="t-etat">
    <div class="wrap">
      <div class="rule" aria-hidden="true"></div>
      <h2 class="section-title" id="t-etat">Où en est Telowel aujourd'hui</h2>
      <ul class="pillars status">
        <li><h3>Une application fonctionnelle</h3><p>Sur iPhone en version de test ; Android à partir du même code, à publier.</p></li>
        <li><h3>Une science déployée</h3><p>Veille, collecte et contrôles scientifiques actifs côté serveur, vérifiés en production.</p></li>
        <li><h3>Une démarche d'évaluation</h3><p>Une phase de tests approfondis s'ouvre ; un pilote permettrait de mesurer la régularité de la pratique, l'engagement, l'accessibilité, la satisfaction et le maintien dans le temps.</p></li>
      </ul>
      <p class="note">Aucun résultat clinique ni impact populationnel propre à Telowel n'est encore démontré : c'est précisément ce qu'une évaluation conjointe permettrait d'établir.</p>
    </div>
  </section>

</main>
${footer(cfg, '')}
</body>
</html>
`;
}

export function renderLegal(cfg) {
  const e = cfg.editeur || {}, h = cfg.hebergeur || {};
  const row = (k, v) => (v ? `<dt>${k}</dt><dd>${v}</dd>` : '');
  const thirdParty = cfg.video?.mode === 'integration'
    ? `<p>La vidéo de présentation est diffusée par un lecteur intégré fourni par un prestataire (${esc(videoOrigin(cfg))}). Sa lecture établit une connexion avec ce prestataire, qui reçoit votre adresse IP ; reportez-vous à sa politique de confidentialité.</p>`
    : '';
  return `${head(cfg, { title: `Mentions légales — ${cfg.nom}`, description: `Mentions légales et politique de confidentialité du site ${cfg.nom}.`, rel: '../', canonicalPath: '/mentions-legales/' })}
<body>
${header(cfg, '../', false)}
<main id="contenu" class="page">
  <div class="wrap">
    <h1>Mentions légales</h1>

    <h2>Éditeur du site</h2>
    <dl>
      ${row('Dénomination', show(e.denomination))}
      ${row('Forme juridique', show(e.forme_juridique))}
      ${row('Capital social', show(e.capital))}
      ${row('Siège social', show(e.siege))}
      ${row('Immatriculation', show(e.immatriculation))}
      ${row('TVA intracommunautaire', e.tva ? show(e.tva) : '')}
      ${row('Directeur de la publication', show(e.directeur_publication))}
      ${row('Courriel', mail(e.email))}
      ${row('Téléphone', tel(e.telephone))}
    </dl>

    <h2>Hébergement</h2>
    <dl>
      ${row('Hébergeur', esc(h.nom))}
      ${row('Adresse', esc(h.adresse))}
      ${row('Contact', h.contact ? `<a href="${esc(h.contact)}">${esc(h.contact)}</a>` : '')}
    </dl>

    <h2>Propriété intellectuelle</h2>
    <p>Le nom ${esc(cfg.nom)}, son logo, les textes, images et vidéos de ce site sont protégés. Toute reproduction ou réutilisation sans autorisation écrite de l'éditeur est interdite. Les polices Fraunces et Inter sont distribuées sous licence SIL Open Font License 1.1.</p>

    <h2>Données personnelles et cookies sur ce site</h2>
    <p>Ce site ne dépose aucun cookie, n'utilise aucun outil de mesure d'audience ni de publicité, et ne comporte aucun formulaire : il ne collecte pas de données personnelles.</p>
    <p>Comme tout service web, l'hébergeur peut enregistrer des journaux techniques (dont l'adresse IP des visiteurs) pour assurer la sécurité et le bon fonctionnement du service.</p>
    ${thirdParty}
    <p>Si vous nous écrivez, vos coordonnées sont utilisées uniquement pour vous répondre. Vous pouvez exercer vos droits d'accès, de rectification et d'effacement en écrivant à ${mail(e.email)}, et adresser une réclamation à la CNIL (<a href="https://www.cnil.fr">www.cnil.fr</a>).</p>

    <p>Le traitement des données de l'application mobile Telowel est décrit dans sa <a href="../privacy/">politique de confidentialité</a>.</p>
    <p><small>Dernière mise à jour : ${esc(dateFr(cfg.mise_a_jour))}</small></p>
  </div>
</main>
${footer(cfg, '../')}
</body>
</html>
`;
}

export function renderAppDoc(cfg, slug, titre, contentDir = path.join(ROOT, 'content')) {
  const e = cfg.editeur || {};
  const editeur = `${esc(e.denomination)}, ${esc(e.forme_juridique)} au capital de ${esc(e.capital)}, ${esc(e.immatriculation)}, dont le siège est situé ${esc(e.siege)}`;
  let body = fs.readFileSync(path.join(contentDir, `${slug}.html`), 'utf8')
    .replaceAll('{{EDITEUR}}', editeur).replaceAll('{{EMAIL}}', mail(e.email)).replaceAll('{{MAJ}}', esc(dateFr(cfg.mise_a_jour)));
  if (body.includes('{{')) throw new Error(`content/${slug}.html : marqueur non remplacé`);
  return `${head(cfg, { title: `${titre} — ${cfg.nom}`, description: `${titre} de l'application ${cfg.nom}.`, rel: '../', canonicalPath: `/${slug}/` })}
<body>
${header(cfg, '../', false)}
<main id="contenu" class="page doc">
  <div class="wrap">
    <h1>${esc(titre)}</h1>
    <p class="doc-intro">Ce document concerne l'application mobile ${esc(cfg.nom)}.</p>
${body}
  </div>
</main>
${footer(cfg, '../')}
</body>
</html>
`;
}

export function render404(cfg, base = '/') {
  const b = base.endsWith('/') ? base : base + '/';
  return `${head(cfg, { title: `Page introuvable — ${cfg.nom}`, description: cfg.description, rel: b, canonicalPath: '/' })}
<body>
${header(cfg, b, false)}
<main id="contenu" class="page">
  <div class="wrap">
    <h1>Page introuvable</h1>
    <p>Cette page n'existe pas ou a été déplacée.</p>
    <p><a class="btn" href="${b}">Revenir à l'accueil</a></p>
  </div>
</main>
${footer(cfg, b)}
</body>
</html>
`;
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const ent of fs.readdirSync(from, { withFileTypes: true })) {
    if (ent.name.startsWith('.') || ent.name === 'LISEZ-MOI.txt') continue;
    const a = path.join(from, ent.name), b = path.join(to, ent.name);
    if (ent.isDirectory()) copyDir(a, b); else fs.copyFileSync(a, b);
  }
}

export function build({ cfg = loadConfig(), out = DIST, base = process.env.SITE_BASE || '/' } = {}) {
  fs.rmSync(out, { recursive: true, force: true });
  copyDir(SRC, out);
  // En mode attente ou integration, aucun fichier vidéo n'est publié.
  if (cfg.video?.mode !== 'fichier') fs.rmSync(path.join(out, 'video'), { recursive: true, force: true });
  fs.writeFileSync(path.join(out, 'index.html'), renderIndex(cfg));
  fs.mkdirSync(path.join(out, 'mentions-legales'), { recursive: true });
  fs.writeFileSync(path.join(out, 'mentions-legales', 'index.html'), renderLegal(cfg));
  for (const [slug, titre] of [['privacy', 'Politique de confidentialité'], ['terms', "Conditions d'utilisation"]]) {
    fs.mkdirSync(path.join(out, slug), { recursive: true });
    fs.writeFileSync(path.join(out, slug, 'index.html'), renderAppDoc(cfg, slug, titre));
  }
  fs.writeFileSync(path.join(out, '404.html'), render404(cfg, base));
  const domain = String(cfg.domaine).replace(/\/$/, '');
  fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${domain}/sitemap.xml\n`);
  fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${domain}/</loc><lastmod>${cfg.mise_a_jour}</lastmod></url>\n  <url><loc>${domain}/mentions-legales/</loc><lastmod>${cfg.mise_a_jour}</lastmod></url>\n  <url><loc>${domain}/privacy/</loc><lastmod>${cfg.mise_a_jour}</lastmod></url>\n  <url><loc>${domain}/terms/</loc><lastmod>${cfg.mise_a_jour}</lastmod></url>\n</urlset>\n`);
  fs.writeFileSync(path.join(out, '.nojekyll'), '');
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const out = build();
    console.log(`Site généré dans ${path.relative(ROOT, out)}/ (vidéo : mode « ${loadConfig().video.mode} »)`);
  } catch (err) {
    console.error(`ERREUR : ${err.message}`);
    process.exit(1);
  }
}
