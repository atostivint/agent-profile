/* Generation des images sociales du site : img/og-card.png (1200x630, carte
   Open Graph / Twitter Card) et apple-touch-icon.png (180x180, racine).

   Outil du depot, sans dependance : Node 22+ (client WebSocket natif) et un
   Chromium suffisent. Les gabarits sont scripts/og-card.template.html et
   scripts/apple-touch-icon.template.html ; ce script injecte les fontes
   (pro/fonts), le portrait (img/profile.jpg) et le logo AWS officiel
   (pro/visuels/aws-logo-transparent.svg, carte #134) en data URI, puis
   photographie chaque gabarit dans Chromium pilote par CDP, comme
   tests/pro-gate.mjs : port de debogage ephemere, lu dans DevToolsActivePort,
   donc aucune contention avec la plage 9220-9229 de la porte. Les data URI
   evitent le blocage CORS des fontes en file:// et rendent le rendu
   deterministe ; la capture attend document.fonts.ready.

   Usage, depuis la racine du depot :
       node scripts/generate-social-images.mjs
   Chromium est cherche dans CHROME puis aux chemins connus (ceux de
   tests/pro-gate.mjs). Le script verifie les dimensions du PNG produit dans
   l'en-tete IHDR et echoue sinon. Seul le Chromium qu'il lance lui-meme est
   arrete a la fin. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const RACINE = path.resolve(ICI, '..');

const CHROMES = [
  process.env.CHROME,
  'C:/Users/elekt/AppData/Local/ms-playwright/chromium-1228/chrome-win64/chrome.exe',
  process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'ms-playwright', 'chromium-1228', 'chrome-win64', 'chrome.exe') : null,
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
].filter(Boolean);

const dormir = ms => new Promise(r => setTimeout(r, ms));

const dataUri = (fichier, mime) =>
  'data:' + mime + ';base64,' + fs.readFileSync(path.join(RACINE, fichier)).toString('base64');

/* Le logo AWS officiel est injecte tel quel, avec une classe en plus pour que
   la feuille du gabarit repeigne le mot dans la couleur de l'encre (comme le
   fait pro/css/certs-coco.css) et garde le sourire orange de la marque. */
function logoAws() {
  const brut = fs.readFileSync(path.join(RACINE, 'pro/visuels/aws-logo-transparent.svg'), 'utf8');
  if (!brut.includes('<svg ')) throw new Error('logo AWS : balise <svg> introuvable');
  return brut.replace('<svg ', '<svg class="logo-aws" ');
}

function remplir(gabarit) {
  let html = fs.readFileSync(path.join(ICI, gabarit), 'utf8');
  const jetons = {
    '{{FONT_SPACE_GROTESK}}': dataUri('pro/fonts/SpaceGrotesk-var.woff2', 'font/woff2'),
    '{{FONT_OPENMONO_REGULAR}}': dataUri('pro/fonts/OpenMono-Regular.woff2', 'font/woff2'),
    '{{FONT_OPENMONO_SEMIBOLD}}': dataUri('pro/fonts/OpenMono-SemiBold.woff2', 'font/woff2'),
    '{{PORTRAIT}}': dataUri('img/profile.jpg', 'image/jpeg'),
    '{{AWS_LOGO}}': logoAws(),
  };
  for (const [jeton, valeur] of Object.entries(jetons)) {
    /* Un gabarit ne porte que les jetons dont il a besoin : ceux qui sont
       absents sont ignores, et le controle final ci-dessous attrape tout
       jeton qui serait reste en place. */
    html = html.split(jeton).join(valeur);
  }
  if (/\{\{[A-Z_]+\}\}/.test(html)) throw new Error(gabarit + ' : jeton non remplace restant');
  return html;
}

/* Dimensions lues dans l'en-tete IHDR du PNG, pour refuser un rendu qui
   n'aurait pas la taille demandee (metriques, scale factor, etc). */
function dimensionsPng(tampon) {
  if (tampon.length < 24 || tampon.readUInt32BE(0) !== 0x89504e47) throw new Error('pas un PNG');
  return { largeur: tampon.readUInt32BE(16), hauteur: tampon.readUInt32BE(20) };
}

/* ------------------------------------------------------------ CDP, sans dependance */

function lancerChromium(exe) {
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'ap-social-chrome-'));
  const arguments_ = [
    '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu',
    '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb',
    '--force-device-scale-factor=1', '--no-sandbox',
    '--disable-extensions', '--disable-background-networking', '--disable-sync',
    '--disable-component-update', '--no-pings', '--metrics-recording-only',
    '--disable-domain-reliability', '--disable-breakpad', 'about:blank',
  ];
  const enfant = spawn(exe, arguments_, { stdio: ['ignore', 'pipe', 'pipe'] });
  const journal = [];
  enfant.stdout.on('data', morceau => journal.push(String(morceau)));
  enfant.stderr.on('data', morceau => journal.push(String(morceau)));
  return { enfant, profil, journal };
}

async function attendreDevtools(lance) {
  const fichier = path.join(lance.profil, 'DevToolsActivePort');
  const debut = Date.now();
  while (!fs.existsSync(fichier)) {
    if (Date.now() - debut > 25000) {
      throw new Error('Chromium ne repond pas ; journal : ' + lance.journal.join('').slice(-600));
    }
    await dormir(100);
  }
  await dormir(60);
  const lignes = fs.readFileSync(fichier, 'utf8').split('\n');
  return { port: Number(lignes[0]), chemin: (lignes[1] || '').trim() };
}

class Bureau {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.attente = new Map(); this.ecouteurs = [];
  }
  static async ouvrir(url) {
    const ws = new WebSocket(url);
    const bureau = new Bureau(ws);
    ws.onmessage = evenement => {
      const message = JSON.parse(evenement.data);
      if (message.id && bureau.attente.has(message.id)) {
        const { resolve, reject } = bureau.attente.get(message.id);
        bureau.attente.delete(message.id);
        if (message.error) reject(new Error(JSON.stringify(message.error)));
        else resolve(message.result);
      } else if (message.method) {
        for (const ecouteur of bureau.ecouteurs.slice()) ecouteur(message);
      }
    };
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = () => reject(new Error('WebSocket de debogage refuse'));
    });
    return bureau;
  }
  envoyer(methode, params = {}) {
    const id = (this.id += 1);
    return new Promise((resolve, reject) => {
      this.attente.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method: methode, params }));
    });
  }
  attendre(predicat, timeout = 30000) {
    return new Promise((resolve, reject) => {
      const minuteur = setTimeout(() => reject(new Error('evenement absent apres ' + timeout + ' ms')), timeout);
      const ecouteur = message => {
        if (!predicat(message)) return;
        clearTimeout(minuteur);
        this.ecouteurs = this.ecouteurs.filter(x => x !== ecouteur);
        resolve(message);
      };
      this.ecouteurs.push(ecouteur);
    });
  }
  fermer() { try { this.ws.close(); } catch (erreur) { /* deja ferme */ } }
}

async function rendre(chrome, html, sortie, largeur, hauteur) {
  const temporaire = fs.mkdtempSync(path.join(os.tmpdir(), 'ap-social-'));
  const page = path.join(temporaire, 'gabarit.html');
  fs.writeFileSync(page, html);
  const lance = lancerChromium(chrome);
  let bureau = null;
  try {
    const devtools = await attendreDevtools(lance);
    /* La cible page est jointe par son URL WebSocket, lue sur /json/list. */
    const cibles = await (await fetch('http://127.0.0.1:' + devtools.port + '/json/list')).json();
    const cible = cibles.find(c => c.type === 'page');
    if (!cible) throw new Error('aucune cible page dans Chromium');
    bureau = await Bureau.ouvrir(cible.webSocketDebuggerUrl);
    await bureau.envoyer('Page.enable');
    await bureau.envoyer('Emulation.setDeviceMetricsOverride', {
      width: largeur, height: hauteur, deviceScaleFactor: 1, mobile: false,
    });
    const chargee = bureau.attendre(m => m.method === 'Page.loadEventFired');
    await bureau.envoyer('Page.navigate', { url: 'file:///' + page.replace(/\\/g, '/') });
    await chargee;
    /* Les fontes sont des data URI mais la capture doit quand meme attendre
       qu'elles soient decodees et peintes, comme pro/tools/captures.mjs. */
    await bureau.envoyer('Runtime.evaluate', {
      expression: 'document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))',
      awaitPromise: true,
    });
    const capture = await bureau.envoyer('Page.captureScreenshot', { format: 'png' });
    const tampon = Buffer.from(capture.data, 'base64');
    const dimensions = dimensionsPng(tampon);
    if (dimensions.largeur !== largeur || dimensions.hauteur !== hauteur) {
      throw new Error('capture ' + dimensions.largeur + 'x' + dimensions.hauteur
        + ' au lieu de ' + largeur + 'x' + hauteur);
    }
    fs.writeFileSync(sortie, tampon);
    return dimensions;
  } finally {
    if (bureau) bureau.fermer();
    /* Seul le Chromium lance par ce script est arrete, par son handle. On
       attend sa sortie avant de retirer le profil, sinon Windows refuse la
       suppression de fichiers encore tenus. */
    lance.enfant.kill();
    await new Promise(resolve => {
      const minuteur = setTimeout(resolve, 5000);
      lance.enfant.once('exit', () => { clearTimeout(minuteur); resolve(); });
    });
    fs.rmSync(temporaire, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    fs.rmSync(lance.profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

async function main() {
  const chrome = CHROMES.find(candidat => fs.existsSync(candidat));
  if (!chrome) {
    console.error('Chromium introuvable. Chemins testes : ' + CHROMES.join(', ')
      + ' ; poser CHROME=/chemin/vers/chrome');
    process.exit(1);
  }
  const cibles = [
    { gabarit: 'og-card.template.html', sortie: path.join(RACINE, 'img/og-card.png'), largeur: 1200, hauteur: 630 },
    { gabarit: 'apple-touch-icon.template.html', sortie: path.join(RACINE, 'apple-touch-icon.png'), largeur: 180, hauteur: 180 },
  ];
  for (const cible of cibles) {
    const dimensions = await rendre(chrome, remplir(cible.gabarit), cible.sortie, cible.largeur, cible.hauteur);
    const poids = fs.statSync(cible.sortie).size;
    console.log(path.relative(RACINE, cible.sortie) + ' : '
      + dimensions.largeur + 'x' + dimensions.hauteur + ', ' + poids + ' octets');
  }
}

main().catch(erreur => { console.error(erreur.message); process.exit(1); });
