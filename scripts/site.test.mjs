// Tests du générateur : node --test scripts/site.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build, loadConfig, videoBlock, csp, renderIndex, renderLegal, TODO } from './build.mjs';
import { checkDist } from './check.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'telowel-site-'));
const base = () => structuredClone(loadConfig());
function filled() {
  const c = base();
  c.contact = { nom: 'Prénom Nom', fonction: 'Fondateur', email: 'contact@telowel.com', telephone: '+33 6 00 00 00 00' };
  c.editeur = { denomination: 'Telowel (exemple)', forme_juridique: 'SAS', capital: '1 000 €', siege: '1 rue Exemple, 97400 Saint-Denis',
    immatriculation: 'RCS Saint-Denis 000 000 000', tva: '', directeur_publication: 'Prénom Nom', email: 'contact@telowel.com', telephone: '+33 6 00 00 00 00' };
  return c;
}

test('mode attente : emplacement provisoire, aucun lecteur, aucun cadre externe autorisé', () => {
  const c = base(); c.video.mode = 'attente';
  const html = renderIndex(c);
  assert.match(html, /video-placeholder/);
  assert.doesNotMatch(html, /<video|<iframe/);
  assert.match(csp(c), /frame-src 'none'/);
  const out = build({ cfg: c, out: path.join(tmp(), 'dist') });
  assert.equal(fs.existsSync(path.join(out, 'video')), false);
});

test('mode fichier : refuse une vidéo absente, produit un lecteur sous-titré quand les fichiers existent', () => {
  const c = base(); c.video.mode = 'fichier';
  const src = tmp();
  assert.throws(() => videoBlock(c, src), /absente/);
  fs.mkdirSync(path.join(src, 'video'));
  for (const f of ['telowel.mp4', 'affiche.jpg', 'telowel-fr.vtt']) fs.writeFileSync(path.join(src, 'video', f), 'x');
  fs.writeFileSync(path.join(src, 'video', 'transcription.txt'), 'Bonjour <test>');
  const html = videoBlock(c, src);
  assert.match(html, /<video controls preload="metadata" playsinline poster="video\/affiche.jpg"/);
  assert.match(html, /<track kind="captions" src="video\/telowel-fr.vtt" srclang="fr"/);
  assert.match(html, /Bonjour &lt;test&gt;/);
});

test('mode integration : iframe https seulement, origine ajoutée à la CSP et aux mentions légales', () => {
  const c = base(); c.video.mode = 'integration'; c.video.integration.url = 'https://player.exemple.eu/embed/abc?x=1';
  assert.match(videoBlock(c), /<iframe src="https:\/\/player.exemple.eu\/embed\/abc\?x=1"/);
  assert.match(csp(c), /frame-src https:\/\/player.exemple.eu/);
  assert.match(renderLegal(c), /https:\/\/player.exemple.eu/);
  c.video.integration.url = 'http://player.exemple.eu/embed/abc';
  assert.throws(() => videoBlock(c), /https/);
});

test('les textes de la configuration sont échappés', () => {
  const c = base(); c.accroche = '<script>alert(1)</script>';
  const html = renderIndex(c);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
});

test('contrôle strict : bloque les valeurs à compléter, accepte une configuration remplie', () => {
  const d1 = build({ cfg: base(), out: path.join(tmp(), 'dist') });
  const r1 = checkDist(d1, base(), { strictMode: true });
  assert.ok(r1.errs.some((e) => e.includes(TODO)), 'les valeurs à compléter doivent bloquer');
  const c = filled();
  const d2 = build({ cfg: c, out: path.join(tmp(), 'dist') });
  const r2 = checkDist(d2, c, { strictMode: true });
  assert.deepEqual(r2.errs, []);
  assert.match(fs.readFileSync(path.join(d2, 'index.html'), 'utf8'), /href="mailto:contact@telowel.com"/);
});

test('aucune ressource externe ni JavaScript dans le site généré', () => {
  const c = filled();
  const d = build({ cfg: c, out: path.join(tmp(), 'dist') });
  for (const p of ['index.html', 'mentions-legales/index.html', '404.html']) {
    const html = fs.readFileSync(path.join(d, p), 'utf8');
    assert.doesNotMatch(html, /<script/i);
    assert.doesNotMatch(html, /fonts\.googleapis|cdn\.|youtube|vimeo/);
  }
});
