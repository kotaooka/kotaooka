const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [dir, outDir, scale, ...variants] = process.argv.slice(2);
  const b = await chromium.launch();
  for (const V of variants) for (const mode of ['light', 'dark']) for (const w of [1280, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: +scale, colorScheme: mode });
    await p.goto('file://' + path.resolve(dir, `page-${V}-${mode}.html`));
    await p.waitForTimeout(2600);
    await p.screenshot({ path: path.join(outDir, `${V}-${mode}-${w}.png`), fullPage: true });
    await p.close();
  }
  await b.close();
})();
