// Copies the text-recognition engine and its English model into public/ocr so
// photos are read on the device. Nothing is fetched from a CDN at run time.
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
const out = 'public/ocr';
mkdirSync(out, { recursive: true });
cpSync('node_modules/tesseract.js/dist/worker.min.js', `${out}/worker.min.js`);
const core = 'node_modules/tesseract.js-core';
for (const f of readdirSync(core)) if (/lstm\.wasm\.js$/.test(f)) cpSync(`${core}/${f}`, `${out}/${f}`);
cpSync('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', `${out}/eng.traineddata.gz`);
