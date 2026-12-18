// Rebuilds app.js from src/. Only needed if you change the source:  npm install && npm run build
import * as es from 'esbuild';
await es.build({ entryPoints: ['src/app.js'], bundle: true, format: 'iife', minify: true, outfile: 'app.js', target: 'chrome110', legalComments: 'none', banner: { js: '/* ChalkTab. Produced by Jack Orville Rose Jr. Readable source is in the src folder. */' }, loader: { '.woff2': 'binary' }, define: { 'import.meta.url': 'document.baseURI' } });
