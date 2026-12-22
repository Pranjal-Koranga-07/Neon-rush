import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';

const rootDir = process.cwd();
const outDir = path.join(rootDir, 'dist-standalone');

await build({
  configFile: false,
  root: rootDir,
  base: './',
  build: {
    outDir,
    emptyOutDir: true,
    sourcemap: false,
    target: 'es2020',
    assetsInlineLimit: 10000000,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true
      }
    }
  }
});

const htmlPath = path.join(outDir, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

// Inline CSS directly from src/styles.css (guaranteed present regardless of Rollup output format)
const cssContent = fs.readFileSync(path.join(rootDir, 'src', 'styles.css'), 'utf8');
const linkRegex = /<link[^>]+rel="stylesheet"[^>]*>/i;
if (linkRegex.test(html)) {
  html = html.replace(linkRegex, () => `<style>\n${cssContent}\n</style>`);
} else {
  html = html.replace('</head>', () => `<style>\n${cssContent}\n</style>\n</head>`);
}

// Inline compiled IIFE JS bundle safely before the final </body>
const jsMatch = html.match(/<script[^>]+src="([^"]+)"[^>]*><\/script>/i);
if (!jsMatch) {
  throw new Error('Could not find compiled script tag in dist-standalone/index.html');
}
const jsFile = path.join(outDir, jsMatch[1].replace(/^\.\//, ''));
const jsContent = fs.readFileSync(jsFile, 'utf8').replace(/<\/script>/gi, '<\\/script>');
html = html.replace(jsMatch[0], () => '');

const bodyCloseIdx = html.lastIndexOf('</body>');
if (bodyCloseIdx === -1) {
  throw new Error('Could not find closing </body> tag');
}
html = `${html.slice(0, bodyCloseIdx)}<script>\n${jsContent}\n</script>\n${html.slice(bodyCloseIdx)}`;

// Inline favicon SVG as a data URI
const favPath = path.join(rootDir, 'public', 'favicon.svg');
if (fs.existsSync(favPath)) {
  const svg = fs.readFileSync(favPath, 'utf8');
  const encoded = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  html = html.replace(/href="\.\/favicon\.svg"/, () => `href="${encoded}"`);
}

const finalPath = path.join(rootDir, 'NEON-RUSH.html');
fs.writeFileSync(finalPath, html, 'utf8');
fs.rmSync(outDir, { recursive: true, force: true });

const sizeKB = (fs.statSync(finalPath).size / 1024).toFixed(1);
console.log(`Standalone permanent build created: ${finalPath} (${sizeKB} kB)`);
