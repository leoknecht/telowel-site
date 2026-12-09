#!/usr/bin/env node
// Change le mode de la vidéo dans config/site.json, puis régénère et contrôle le site.
//   node scripts/video.mjs attente
//   node scripts/video.mjs fichier                      (vidéo déposée dans src/video/telowel.mp4)
//   node scripts/video.mjs integration https://…        (adresse d'intégration fournie par l'hébergeur)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, loadConfig } from './build.mjs';
import { checkDist } from './check.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CFG = path.join(ROOT, 'config', 'site.json');
const [mode, url] = process.argv.slice(2);
if (!['attente', 'fichier', 'integration'].includes(mode)) { console.error('Usage : node scripts/video.mjs attente | fichier | integration <https://…>'); process.exit(1); }
const cfg = loadConfig();
const before = JSON.stringify(cfg);
cfg.video.mode = mode;
if (mode === 'integration') {
  if (!url || !/^https:\/\//.test(url)) { console.error('Mode integration : fournir l\'adresse https:// d\'intégration du lecteur.'); process.exit(1); }
  cfg.video.integration.url = url;
}
try { build({ cfg }); } catch (e) { console.error(`ERREUR : ${e.message} (config inchangée)`); process.exit(1); }
const { errs, warns } = checkDist(undefined, cfg, { strictMode: false });
for (const w of warns) console.log(`AVERTISSEMENT  ${w}`);
if (errs.length) { for (const e of errs) console.log(`ERREUR         ${e}`); build({ cfg: JSON.parse(before) }); console.error('Config inchangée.'); process.exit(1); }
fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2) + '\n');
console.log(`Vidéo : mode « ${mode} » enregistré dans config/site.json, site régénéré dans dist/.`);
