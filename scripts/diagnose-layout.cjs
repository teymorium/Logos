const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('/tmp/logos-audit/node_modules/puppeteer-core');

const URL = 'https://teymorium.github.io/Logos/';
const VIEWPORTS = [
  { width: 320, height: 740 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 }
];

(async () => {
  const outDir = path.resolve('reports/layout');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });
  const results = [];
  try {
    for (const viewport of VIEWPORTS) {
      const page = await browser.newPage();
      await page.setViewport({ ...viewport, deviceScaleFactor: 1 });
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
      await page.evaluateOnNewDocument(() => {
        window.__logosShiftEntries = [];
        try {
          new PerformanceObserver(list => {
            for (const entry of list.getEntries()) {
              window.__logosShiftEntries.push({
                value: entry.value,
                hadRecentInput: entry.hadRecentInput,
                sources: (entry.sources || []).map(source => ({
                  node: source.node?.tagName?.toLowerCase() || null,
                  id: source.node?.id || null,
                  className: typeof source.node?.className === 'string' ? source.node.className.slice(0, 100) : null,
                  previousRect: source.previousRect,
                  currentRect: source.currentRect
                }))
              });
            }
          }).observe({ type: 'layout-shift', buffered: true });
        } catch (_) {}
      });

      const consoleErrors = [];
      const pageErrors = [];
      page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
      page.on('pageerror', error => pageErrors.push(error.message));
      await page.goto(URL, { waitUntil: 'networkidle0', timeout: 60000 });
      await page.evaluate(() => document.fonts.ready);
      await new Promise(resolve => setTimeout(resolve, 1200));

      const initial = await page.evaluate(() => {
        const root = document.documentElement;
        const body = document.body;
        const width = root.clientWidth;
        const candidates = [...document.querySelectorAll('body *')].map(el => {
          const r = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return {
            tag: el.tagName.toLowerCase(),
            id: el.id || '',
            className: typeof el.className === 'string' ? el.className.slice(0, 110) : '',
            left: Math.round(r.left * 10) / 10,
            right: Math.round(r.right * 10) / 10,
            width: Math.round(r.width * 10) / 10,
            position: style.position,
            overflowX: style.overflowX,
            transform: style.transform === 'none' ? '' : style.transform.slice(0, 100)
          };
        }).filter(x => x.width > 0 && (x.left < -2 || x.right > width + 2))
          .sort((a, b) => Math.max(Math.abs(b.left), Math.abs(b.right - width)) - Math.max(Math.abs(a.left), Math.abs(a.right - width)))
          .slice(0, 25);
        return {
          innerWidth: window.innerWidth,
          clientWidth: root.clientWidth,
          documentScrollWidth: root.scrollWidth,
          bodyScrollWidth: body.scrollWidth,
          scrollX: window.scrollX,
          visualViewportOffsetLeft: window.visualViewport?.offsetLeft ?? null,
          htmlOverflowX: getComputedStyle(root).overflowX,
          bodyOverflowX: getComputedStyle(body).overflowX,
          offenders: candidates,
          shifts: window.__logosShiftEntries || []
        };
      });

      const samples = [];
      const started = Date.now();
      while (Date.now() - started < 2200) {
        samples.push(await page.evaluate(() => ({
          time: Math.round(performance.now()),
          scrollX: window.scrollX,
          rootWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          bodyWidth: document.body.scrollWidth,
          visualOffset: window.visualViewport?.offsetLeft ?? null
        })));
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      const afterMotion = await page.evaluate(() => ({
        scrollX: window.scrollX,
        documentScrollWidth: document.documentElement.scrollWidth,
        bodyScrollWidth: document.body.scrollWidth,
        shifts: window.__logosShiftEntries || []
      }));

      if (viewport.width === 320 || viewport.width === 390 || viewport.width === 1440) {
        await page.screenshot({
          path: path.join(outDir, `logos-${viewport.width}.png`),
          fullPage: true,
          animations: 'disabled'
        });
      }

      const widths = samples.map(x => x.rootWidth);
      const offsets = samples.map(x => x.scrollX);
      const report = {
        viewport,
        initial,
        afterMotion,
        widthRangeDuringAnimation: [Math.min(...widths), Math.max(...widths)],
        scrollXRangeDuringAnimation: [Math.min(...offsets), Math.max(...offsets)],
        consoleErrors,
        pageErrors
      };
      results.push(report);
      console.log(JSON.stringify(report, null, 2));
      await page.close();
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(results, null, 2));
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
