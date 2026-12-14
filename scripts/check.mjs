#!/usr/bin/env node
// Contrôle du site généré (dist/).  node scripts/check.mjs [--strict]
// --strict : exigé avant toute mise en ligne (aucune valeur « À COMPLÉTER », sous-titres présents en mode fichier).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig, TODO, videoOrigin } from './build.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const strict = process.argv.includes('--strict');
const errors = [], warnings = [];
const ALLOWED_LINKS = ['https://www.cnil.fr', 'https://support.github.com'];
const MAX_VIDEO = 95 * 1024 * 1024; // GitHub refuse les fichiers de plus de 100 Mo
const MAX_PAGE_WEIGHT = 400 * 1024; // tout le site hors vidéo

export function checkDist(dist = DIST, cfg = loadConfig(), { strictMode = strict } = {}) {
  const errs = [], warns = [];
  if (!fs.existsSync(dist)) return { errs: ['dist/ absent : lancer d\'abord node scripts/build.mjs'], warns };
  const files = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : files.push(p); } })(dist);
  const rel = (p) => path.relative(dist, p).split(path.sep).join('/');
  for (const need of ['index.html', 'mentions-legales/index.html', '404.html', 'assets/styles.css', 'assets/logo.svg', 'robots.txt', 'sitemap.xml', 'privacy/index.html', 'terms/index.html'])
    if (!fs.existsSync(path.join(dist, need))) errs.push(`fichier manquant : ${need}`);

  let embedOrigin = null;
  try { embedOrigin = videoOrigin(cfg); } catch (e) { errs.push(e.message); }

  let weight = 0;
  for (const f of files) {
    const size = fs.statSync(f).size;
    if (/\.pdf$/i.test(f)) { if (size > 10 * 1048576) errs.push(`${rel(f)} : PDF de plus de 10 Mo`); continue; }
    if (/\.(mp4|webm|mov)$/i.test(f)) { if (size > MAX_VIDEO) errs.push(`${rel(f)} : ${(size / 1048576).toFixed(0)} Mo, au-delà de 95 Mo (limite GitHub de 100 Mo par fichier) : recompresser ou passer en mode integration`); continue; }
    weight += size;
    if (!f.endsWith('.html')) continue;
    const html = fs.readFileSync(f, 'utf8');
    const page = rel(f);
    if (!/<html lang="fr">/.test(html)) errs.push(`${page} : attribut lang="fr" absent`);
    if (!/http-equiv="Content-Security-Policy"/.test(html)) errs.push(`${page} : politique de sécurité (CSP) absente`);
    if ((html.match(/<h1[\s>]/g) || []).length !== 1) errs.push(`${page} : il faut exactement un titre h1`);
    if (/<script[\s>]/i.test(html)) errs.push(`${page} : script présent (le site doit rester sans JavaScript)`);
    for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt="/.test(m[0])) errs.push(`${page} : image sans attribut alt`);
    if (html.includes(TODO)) (strictMode ? errs : warns).push(`${page} : contient encore « ${TODO} »`);
    // Ressources et liens
    for (const m of html.matchAll(/\b(href|src|srcset|poster)="([^"]*)"/g)) {
      const [, attr, url] = m;
      if (!url || url.startsWith('#') || url.startsWith('mailto:') || url.startsWith('tel:')) continue;
      const tag = html.lastIndexOf('<', m.index);
      const tagName = html.slice(tag + 1, tag + 10).split(/[\s>]/)[0];
      if (/^https?:\/\//.test(url)) {
        if (tagName === 'iframe') { if (!embedOrigin || !url.startsWith(embedOrigin)) errs.push(`${page} : lecteur intégré non autorisé ${url}`); continue; }
        if (tagName === 'link' && /rel="canonical"/.test(html.slice(tag, tag + 200))) continue;
        if (tagName === 'meta') continue;
        if (tagName === 'a' && ALLOWED_LINKS.some((a) => url.startsWith(a))) continue;
        errs.push(`${page} : ressource ou lien externe non prévu (${url})`);
        continue;
      }
      if (page === '404.html') continue; // liens absolus selon SITE_BASE
      const clean = url.split('#')[0].split('?')[0];
      if (!clean) continue;
      let target = path.resolve(path.dirname(f), clean);
      if (clean.endsWith('/') || (fs.existsSync(target) && fs.statSync(target).isDirectory())) target = path.join(target, 'index.html');
      if (!fs.existsSync(target)) errs.push(`${page} : lien cassé ${attr}="${url}"`);
    }
  }
  if (weight > MAX_PAGE_WEIGHT) errs.push(`poids du site hors vidéo : ${(weight / 1024).toFixed(0)} Ko (> 400 Ko)`);

  if (cfg.publication_validee !== true) (strictMode ? errs : warns).push('publication_validee est à false : validation visuelle de Samuel attendue avant la mise en ligne');
  const v = cfg.video || {};
  if (v.mode === 'attente') warns.push('vidéo : emplacement provisoire (mode « attente »)');
  if (v.mode === 'fichier' && v.audio !== 'musique' && !fs.existsSync(path.join(dist, v.fichier?.sous_titres || '_'))) (strictMode ? errs : warns).push('vidéo : fichier de sous-titres absent (accessibilité)');
  if (v.mode !== 'attente' && !fs.existsSync(path.join(dist, '..', 'src', v.transcription || '_'))) warns.push('vidéo : transcription absente (recommandée)');
  return { errs, warns, weight };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { errs, warns, weight } = checkDist();
  errors.push(...errs); warnings.push(...warns);
  for (const w of warnings) console.log(`AVERTISSEMENT  ${w}`);
  for (const e of errors) console.log(`ERREUR         ${e}`);
  console.log(`${errors.length ? 'ÉCHEC' : 'OK'} — ${errors.length} erreur(s), ${warnings.length} avertissement(s)${weight ? `, ${(weight / 1024).toFixed(0)} Ko hors vidéo` : ''}${strict ? ' [strict]' : ''}`);
  process.exit(errors.length ? 1 : 0);
}
