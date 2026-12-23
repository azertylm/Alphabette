/** Portraits des objets 3D (rendus/<clé>.webp). À relancer après une modification des formes :
 *  node lidarsol/rendus/photographier.mjs  (demande playwright, sharp et Chrome ; les images sont gardées dans le dépôt). */
import http from 'node:http'; import path from 'node:path'; import { readFile, writeFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
import { cuire } from '../modeles/cuire.mjs'; import { FORMES } from '../modeles/formes.mjs';
const req = createRequire(process.env.OUTILS ? path.join(process.env.OUTILS, 'x.js') : import.meta.url), { chromium } = req('playwright'), sharp = req('sharp');
const ici = path.dirname(new URL(import.meta.url).pathname), cles = process.argv.slice(2).length ? process.argv.slice(2) : [...Object.keys(FORMES), 'generique'];
const srv = http.createServer(async (q, r) => { if (q.url === '/m.js') { r.setHeader('Content-Type', 'text/javascript'); return r.end(await readFile(path.join(ici, '../habit/moteur.js'))); } if (q.url.startsWith('/b/')) return r.end(cuire(q.url.slice(3))); r.setHeader('Content-Type', 'text/html'); r.end('<canvas id=c width=640 height=640></canvas><script type=module>import {moteur} from "/m.js";const c=document.getElementById("c"),m=moteur(c,{sol:false,conserver:true});window.photo=async k=>{m.charger(await (await fetch("/b/"+k)).arrayBuffer());m.dessiner({oeil:[0,0,5.4],fov:.43,taille:1,rx:.32,ry:-.55,force:1});return c.toDataURL("image/png")};window.pret=1</script>'); }).listen(8123);
const nav = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await nav.newPage(); p.on('console', (m) => console.log(m.text())); await p.goto('http://127.0.0.1:8123/'); await p.waitForFunction('window.pret');
for (const k of cles) { const u = await p.evaluate((x) => window.photo(x), k); await writeFile(path.join(ici, `${k}.webp`), await sharp(Buffer.from(u.split(',')[1], 'base64')).resize(400).webp({ quality: 82, alphaQuality: 85 }).toBuffer()); }
await nav.close(); srv.close(); console.log(cles.length, 'portraits');
