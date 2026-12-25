// Bitta HTML faylga yig'ilgan namuna: node demo/build.mjs <chiqish.html>
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, writeFileSync } from 'fs';
import path from 'path';
const root = path.resolve(import.meta.dirname, '..');
const swap = { name: 'demo-swap', enforce: 'pre', resolveId(s) { const m = s.match(/^\.{1,2}\/(?:.*\/)?(api|supabase)$/); return m && s.startsWith('.') ? path.join(root, 'demo', `${m[1]}.ts`) : null; } };
const { output } = await build({ root, configFile: false, logLevel: 'warn', plugins: [swap, react()], publicDir: false,
  build: { write: false, assetsInlineLimit: 1e8, cssCodeSplit: false, rolldownOptions: { input: path.join(root, 'demo/main.tsx'), output: { format: 'iife', codeSplitting: false } } } });
const js = output.find((o) => o.type === 'chunk').code.replaceAll('</script', '<\\/script');
let css = output.filter((o) => o.fileName.endsWith('.css')).map((o) => o.source).join('\n');
css = css.replace(/,\s*url\("?data:font\/woff;[^)]*\)\s*format\("?woff"?\)/g, '').replace(/@font-face\{[^}]*\}/g, (f) => (/unicode-range:\s*U\+(0370|1F\?\?|1F00|0102|0302|0301)/i.test(f) ? '' : f));
css += `.demo-bar{position:sticky;top:0;z-index:5;display:flex;gap:4px;padding:6px 8px;background:#0b3b25;justify-content:center}.demo-bar button{flex:0 1 150px;min-height:44px;padding:0 4px;border:0;border-radius:10px;background:none;color:#fff;font-weight:600;font-size:14px}.demo-bar button[aria-pressed=true]{background:#fff;color:#0b3b25}.demo-note{padding:12px 18px;background:#0b3b25;color:#c3dccb;font-size:13px;text-align:center}:root{--extra:56px}.demo-bar button{white-space:nowrap}@media(max-width:359px){.demo-bar button{font-size:12px}}@media(max-height:500px){.demo-bar{padding:0}:root{--extra:44px}}`;
writeFileSync(process.argv[2], `<!DOCTYPE html>\n<html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Organic Green konkursi, 3 variant</title><meta name="claude:search" content="Organic Green konkurs saytining ishlaydigan namunasi, uchta o'yin varianti bilan: baraban, uchta sovg'a qutisi va suv quyib o'stiriladigan nihol. Ism va raqam yozilgach o'yin tasodifiy sovg'ani ko'rsatadi. Yorqin barg yashil fon, pushti urg'u, uch til, admin panel. Lucky wheel, pick a gift box, prize draw, giveaway demo."><style>${css}</style></head><body><div id="root"></div><script>${js}</script></body></html>`);
console.log(process.argv[2], Math.round(readFileSync(process.argv[2]).length / 1024) + ' KB');
