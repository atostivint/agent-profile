/* Reprise des captures du skin Pro.
   Outil du depot, pas une dependance du site : rien de ce fichier n'est charge
   par index.html (la page Pro, servie a la racine depuis #152).

   Prerequis : Node 20 ou plus, et puppeteer-core installe quelque part hors du
   depot (le depot n'a pas de package.json et n'en aura pas pour ceci).
       npm install --prefix "$TEMP/ap-outils" puppeteer-core@23
   Puis, avec un serveur local ouvert sur la racine du depot :
       BASE=http://127.0.0.1:8973/index.html \
       CHROME=/chemin/vers/chrome.exe \
       NODE_PATH="$TEMP/ap-outils/node_modules" \
       OUT=./captures node pro/tools/captures.mjs

   Chaque prise attend document.fonts.ready avant de fotografier : Space Grotesk
   et OpenMono ne sont pas des fontes systeme, et une capture prise trop tot
   montre un repli. Le script ecrit un manifeste a cote des images, avec le
   poids et le sha256 de chacune, et refuse de continuer si une des trois faces
   n'est pas chargee. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const puppeteer = require('puppeteer-core');

const BASE = process.env.BASE || 'http://127.0.0.1:8973/index.html';
const OUT = process.env.OUT || './captures';
const CHROME = process.env.CHROME || '';

/* Les vingt-cinq prises. clip: 'hero' cadre l'entete, 'explorer' la fenetre de
   l'explorateur, 'dialog' la boite du mode, full la page entiere. */
const SHOTS = [
  { name: 'skinpro-hero-fr-1440-clair', width: 1440, scheme: 'light', lang: 'fr', mode: 'humain', clip: 'hero' },
  { name: 'skinpro-hero-fr-360-clair', width: 360, scheme: 'light', lang: 'fr', mode: 'humain', clip: 'hero' },
  { name: 'skinpro-hero-fr-1440-sombre', width: 1440, scheme: 'dark', lang: 'fr', mode: 'humain', clip: 'hero' },
  { name: 'skinpro-hero-fr-1440-admin', width: 1440, scheme: 'dark', lang: 'fr', mode: 'xray', clip: 'hero' },
  { name: 'skinpro-hero-en-360-sombre', width: 360, scheme: 'dark', lang: 'en', mode: 'humain', clip: 'hero' },
  { name: 'skinpro-page-fr-1440-clair', width: 1440, scheme: 'light', lang: 'fr', mode: 'humain', full: true },
  { name: 'skinpro-page-en-1440-clair', width: 1440, scheme: 'light', lang: 'en', mode: 'humain', full: true },
  { name: 'skinpro-page-fr-360-clair', width: 360, scheme: 'light', lang: 'fr', mode: 'humain', full: true },
  { name: 'skinpro-page-en-360-clair', width: 360, scheme: 'light', lang: 'en', mode: 'humain', full: true },
  { name: 'skinpro-page-fr-1440-sombre', width: 1440, scheme: 'dark', lang: 'fr', mode: 'humain', full: true },
  { name: 'skinpro-page-en-1440-sombre', width: 1440, scheme: 'dark', lang: 'en', mode: 'humain', full: true },
  { name: 'skinpro-page-fr-360-sombre', width: 360, scheme: 'dark', lang: 'fr', mode: 'humain', full: true },
  { name: 'skinpro-page-en-360-sombre', width: 360, scheme: 'dark', lang: 'en', mode: 'humain', full: true },
  { name: 'skinpro-modale-uac-fr-1440-sombre', width: 1440, scheme: 'dark', lang: 'fr', mode: 'humain', open: true },
  { name: 'skinpro-modale-uac-fr-360-clair', width: 360, scheme: 'light', lang: 'fr', mode: 'humain', open: true },
  { name: 'skinpro-modale-uac-en-1440-clair', width: 1440, scheme: 'light', lang: 'en', mode: 'humain', open: true },
  { name: 'skinpro-modale-uac-fr-detail', width: 1440, scheme: 'light', lang: 'fr', mode: 'humain', open: true, clip: 'dialog' },
  { name: 'skinpro-modale-uac-en-360-detail', width: 360, scheme: 'dark', lang: 'en', mode: 'humain', open: true },
  { name: 'skinpro-admin-fr-1440', width: 1440, scheme: 'dark', lang: 'fr', mode: 'xray', full: true },
  { name: 'skinpro-admin-en-1440', width: 1440, scheme: 'dark', lang: 'en', mode: 'xray', full: true },
  { name: 'skinpro-admin-fr-360', width: 360, scheme: 'dark', lang: 'fr', mode: 'xray', full: true },
  { name: 'skinpro-explorateur-fr-1440', width: 1440, scheme: 'light', lang: 'fr', mode: 'humain', clip: 'explorer' },
  { name: 'skinpro-explorateur-en-360-clair', width: 360, scheme: 'light', lang: 'en', mode: 'humain', clip: 'explorer' },
  { name: 'skinpro-explorateur-fr-1440-admin', width: 1440, scheme: 'dark', lang: 'fr', mode: 'xray', clip: 'explorer' },
  { name: 'skinpro-explorateur-fr-768-clair', width: 768, scheme: 'light', lang: 'fr', mode: 'humain', clip: 'explorer' },
];

const ATTENDUES = ['Space Grotesk 300 700', 'OpenMono 400', 'OpenMono 600'];

const dormir = ms => new Promise(r => setTimeout(r, ms));

async function attendre(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  await dormir(120);
}

async function cadre(page, quoi, largeur) {
  if (quoi === 'hero') {
    const r = await page.$eval('header.hero', el => {
      const b = el.getBoundingClientRect();
      return { h: Math.ceil(b.height + window.scrollY + 8) };
    });
    return { x: 0, y: 0, width: largeur, height: r.h };
  }
  if (quoi === 'explorer' || quoi === 'dialog') {
    const selecteur = quoi === 'explorer' ? '.win' : '.uac';
    if (quoi === 'explorer') {
      await page.$eval('#projets', el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
      await dormir(80);
    }
    const marge = quoi === 'explorer' ? 8 : 24;
    return page.$eval(selecteur, (el, m) => {
      const b = el.getBoundingClientRect();
      return {
        x: Math.max(0, Math.floor(b.x - m)),
        y: Math.max(0, Math.floor(b.y + window.scrollY - m)),
        width: Math.ceil(b.width + 2 * m),
        height: Math.ceil(b.height + 2 * m),
      };
    }, marge);
  }
  return null;
}

fs.mkdirSync(OUT, { recursive: true });
const navigateur = await puppeteer.launch({
  executablePath: CHROME || undefined,
  headless: true,
  args: ['--force-color-profile=srgb', '--disable-lcd-text', '--hide-scrollbars',
         '--font-render-hinting=none', '--disable-dev-shm-usage'],
});

const manifeste = [];
const seulement = process.argv[2] || null;
for (const prise of SHOTS) {
  if (seulement && !prise.name.includes(seulement)) continue;
  const page = await navigateur.newPage();
  await page.setViewport({ width: prise.width, height: 900, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: prise.scheme }]);
  await page.goto(BASE, { waitUntil: 'load' });
  await page.evaluate((l, m) => {
    localStorage.setItem('ap-pro-lang', l);
    localStorage.setItem('ap-pro-mode', m);
  }, prise.lang, prise.mode);
  await page.reload({ waitUntil: 'load' });
  await attendre(page);

  const faces = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + ' ' + f.weight);
  });
  const manquantes = ATTENDUES.filter(a => !faces.includes(a));
  if (manquantes.length) {
    await page.close();
    await navigateur.close();
    console.error('faces non chargees pour ' + prise.name + ' : ' + manquantes.join(', '));
    process.exit(1);
  }

  if (prise.open) {
    await page.click('#mode-trigger');
    await dormir(120);
  }

  const options = { encoding: 'base64' };
  const clip = await cadre(page, prise.clip, prise.width);
  if (clip) {
    options.clip = clip;
    options.captureBeyondViewport = true;
  } else if (prise.full) {
    options.fullPage = true;
  }

  const buf = Buffer.from(await page.screenshot(options), 'base64');
  const fichier = path.join(OUT, prise.name + '.png');
  fs.writeFileSync(fichier, buf);
  manifeste.push({
    name: prise.name,
    bytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
    fonts: faces,
  });
  console.log(prise.name.padEnd(42) + String(buf.length).padStart(9));
  await page.close();
}

await navigateur.close();
const cheminManifeste = path.join(OUT, 'skinpro-captures.json');
fs.writeFileSync(cheminManifeste, JSON.stringify(manifeste, null, 1) + '\n', 'utf8');
console.log('manifeste : ' + cheminManifeste + ' (' + manifeste.length + ' prises)');
