// Rebuilds app.js from src/. Only needed if you change the source:  npm install && npm run build
import * as es from 'esbuild';
await es.build({ entryPoints: ['src/app.js'], bundle: true, format: 'iife', minify: true, outfile: 'app.js', target: 'chrome110', legalComments: 'none', banner: { js: '/* ChalkTab. Produced by Jack Orville Rose Jr. Readable source is in the src folder. */' }, loader: { '.woff2': 'binary' }, define: { 'import.meta.url': 'document.baseURI' } });
// the page asks for app.js and style.css by version, so browsers never show an old copy
import fs from 'fs'; import { createHash } from 'crypto'; const v = createHash('sha1').update(fs.readFileSync('app.js', 'utf8') + fs.readFileSync('src/style.css')).digest('hex').slice(0, 8); fs.copyFileSync('src/style.css', 'style.css'); fs.writeFileSync('index.html', fs.readFileSync('src/index.html', 'utf8').replaceAll('BUILD', v));
