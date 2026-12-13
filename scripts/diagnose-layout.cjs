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

      const themeChecks = [];
      for (const theme of ['dark', 'light']) {
        const currentTheme = await page.evaluate(() => document.documentElement.dataset.theme || 'dark');
        if (currentTheme !== theme) {
          await page.click('#themeToggle');
          await page.waitForFunction(expected => document.documentElement.dataset.theme === expected, {}, theme);
        }
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const themeCheck = await page.evaluate(expectedTheme => {
          const expected = ['clock', 'teacher', 'hashtag', 'bookshelf', 'lightning', 'ai'];
          const expectedColors = expectedTheme === 'light'
            ? { gold: 'rgb(149, 99, 12)', blue: 'rgb(64, 90, 145)' }
            : { gold: 'rgb(245, 212, 141)', blue: 'rgb(183, 212, 255)' };
          const icons = [...document.querySelectorAll('.logos-satellite .logos-goal-icon')].map(svg => {
            const name = [...svg.classList].find(value => value.startsWith('logos-goal-icon--'))?.replace('logos-goal-icon--', '') || '';
            const face = svg.closest('.logos-satellite-face');
            const faceRect = face?.getBoundingClientRect();
            const rect = svg.getBoundingClientRect();
            const faceLayoutWidth = face?.clientWidth || 0;
            const faceLayoutHeight = face?.clientHeight || 0;
            const iconStyle = getComputedStyle(svg);
            const satellite = svg.closest('.logos-satellite');
            const color = iconStyle.color;
            const tone = satellite?.classList.contains('is-gold') ? 'gold' : 'blue';
            const bbox = svg.getBBox();
            return {
              name,
              tone,
              color,
              // Computed CSS dimensions avoid the visual foreshortening from the 3-D orbit's rotateY.
              widthRatio: faceLayoutWidth ? Math.round(parseFloat(iconStyle.width) / faceLayoutWidth * 100) / 100 : 0,
              heightRatio: faceLayoutHeight ? Math.round(parseFloat(iconStyle.height) / faceLayoutHeight * 100) / 100 : 0,
              visualRect: { width: Math.round(rect.width * 100) / 100, height: Math.round(rect.height * 100) / 100 }, 
              shapeCount: svg.querySelectorAll('path,circle,rect,line,polyline,polygon,text').length,
              visible: !!faceRect && rect.width > 0 && rect.height > 0 && getComputedStyle(svg).visibility === 'visible' && Number(getComputedStyle(svg).opacity) > 0,
              geometry: { width: Math.round(bbox.width * 100) / 100, height: Math.round(bbox.height * 100) / 100 },
              background: getComputedStyle(face).backgroundImage,
              markup: svg.innerHTML
            };
          });
          const cardIcons = [...document.querySelectorAll('.ecosystem-card .card-icon .logos-goal-icon')].map((svg, index) => {
            const name = [...svg.classList].find(value => value.startsWith('logos-goal-icon--'))?.replace('logos-goal-icon--', '') || '';
            const shell = svg.closest('.card-icon');
            const style = getComputedStyle(svg);
            const shellStyle = getComputedStyle(shell);
            const shellWidth = shell?.clientWidth || 0;
            const shellHeight = shell?.clientHeight || 0;
            const tone = shell?.classList.contains('is-gold') ? 'gold' : 'blue';
            return {
              name,
              tone,
              color: style.color,
              widthRatio: shellWidth ? Math.round(parseFloat(style.width) / shellWidth * 100) / 100 : 0,
              heightRatio: shellHeight ? Math.round(parseFloat(style.height) / shellHeight * 100) / 100 : 0,
              background: shellStyle.backgroundColor,
              borderColor: shellStyle.borderTopColor,
              visible: !!shell && shell.getBoundingClientRect().width > 0 && getComputedStyle(svg).visibility === 'visible',
              exactMatch: !!icons[index] && svg.innerHTML === icons[index].markup && name === icons[index].name
            };
          });
          return {
            theme: document.documentElement.dataset.theme || 'dark',
            icons,
            cardIcons,
            countOk: icons.length === 6 && expected.every((name, index) => icons[index]?.name === name),
            scaleOk: icons.every(icon => icon.widthRatio >= .79 && icon.heightRatio >= .79 && icon.widthRatio <= .88 && icon.heightRatio <= .88),
            geometryOk: icons.every(icon => icon.visible && icon.shapeCount > 0 && icon.geometry.width > 0 && icon.geometry.height > 0),
            colorOk: icons.every(icon => icon.color === expectedColors[icon.tone]),
            backgroundOk: icons.every(icon => icon.background && icon.background !== 'none'),
            cardCountOk: cardIcons.length === 6 && expected.every((name, index) => cardIcons[index]?.name === name),
            cardExactMatchOk: cardIcons.length === 6 && cardIcons.every(icon => icon.exactMatch),
            cardScaleOk: cardIcons.length === 6 && cardIcons.every(icon => icon.widthRatio >= .77 && icon.heightRatio >= .77 && icon.widthRatio <= .79 && icon.heightRatio <= .79),
            cardGeometryOk: cardIcons.length === 6 && cardIcons.every(icon => icon.visible && icon.background !== 'rgba(0, 0, 0, 0)'),
            cardColorOk: cardIcons.length === 6 && cardIcons.every(icon => icon.color === expectedColors[icon.tone]),
            viewportWidth: document.documentElement.clientWidth,
            documentScrollWidth: document.documentElement.scrollWidth
          };
        }, theme);
        themeCheck.pass = themeCheck.countOk && themeCheck.scaleOk && themeCheck.geometryOk && themeCheck.colorOk && themeCheck.backgroundOk &&
          themeCheck.cardCountOk && themeCheck.cardExactMatchOk && themeCheck.cardScaleOk && themeCheck.cardGeometryOk && themeCheck.cardColorOk &&
          themeCheck.viewportWidth === themeCheck.documentScrollWidth;
        themeChecks.push(themeCheck);
        if (!themeCheck.pass) throw new Error('Route icon theme check failed: ' + JSON.stringify(themeCheck));
        if (viewport.width === 390) {
          const orbit = await page.$('.logos-orbit-stage');
          if (orbit) await orbit.screenshot({ path: path.join(outDir, `logos-icons-${theme}-390.png`) });
        }
      }
      const reducedMotionCheck = await (async () => {
        await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
        const value = await page.evaluate(() => ({
          rotor: getComputedStyle(document.querySelector('.logos-orbit-rotor')).animationName,
          face: getComputedStyle(document.querySelector('.logos-satellite-face')).animationName,
          icon: getComputedStyle(document.querySelector('.logos-goal-icon')).animationName
        }));
        await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
        return { ...value, pass: value.rotor === 'none' && value.face === 'none' && value.icon === 'none' };
      })();
      if (!reducedMotionCheck.pass) throw new Error('Reduced-motion check failed: ' + JSON.stringify(reducedMotionCheck));
      const lanternCheck = viewport.width === 1440 ? await (async () => {
        const card = await page.$('.ecosystem-card');
        if (!card) return { pass: false, reason: 'No ecosystem glass card found' };
        await card.hover();
        const rect = await card.boundingBox();
        if (!rect) return { pass: false, reason: 'Glass card has no browser bounds' };
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const first = await page.evaluate(() => {
          const beam = document.querySelector('.glass-lantern-beam');
          return {
            exists: !!beam,
            visibleClass: !!beam && beam.classList.contains('is-visible'),
            displayed: !!beam && getComputedStyle(beam).display !== 'none',
            activeSurface: !!document.querySelector('.ecosystem-card.is-lantern-lit'),
            x: beam?.style.getPropertyValue('--spot-x') || '',
            y: beam?.style.getPropertyValue('--spot-y') || '',
            width: parseFloat(beam?.style.width || '0'),
            height: parseFloat(beam?.style.height || '0')
          };
        });
        await page.mouse.move(rect.x + rect.width * .22, rect.y + rect.height * .72);
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const second = await page.evaluate(() => {
          const beam = document.querySelector('.glass-lantern-beam');
          return {
            x: beam?.style.getPropertyValue('--spot-x') || '',
            y: beam?.style.getPropertyValue('--spot-y') || ''
          };
        });
        await page.evaluate(() => document.dispatchEvent(new PointerEvent('pointermove', {
          bubbles: true, pointerType: 'mouse', clientX: -10, clientY: -10
        })));
        const cleared = await page.evaluate(() => ({
          hidden: !document.querySelector('.glass-lantern-beam')?.classList.contains('is-visible'),
          surfaceUnlit: !document.querySelector('.ecosystem-card.is-lantern-lit')
        }));
        const xMoved = Math.abs(parseFloat(first.x) - parseFloat(second.x)) > 8;
        const yMoved = Math.abs(parseFloat(first.y) - parseFloat(second.y)) > 8;
        const sizeMatches = Math.abs(first.width - rect.width) < 2 && Math.abs(first.height - rect.height) < 2;
        const visible = first.exists && first.visibleClass && first.displayed && first.activeSurface;
        return {
          pass: visible && xMoved && yMoved && sizeMatches && cleared.hidden && cleared.surfaceUnlit,
          visible,
          xMoved,
          yMoved,
          sizeMatches,
          cleared,
          first,
          second
        };
      })() : { skipped: true, pass: true };
      if (!lanternCheck.pass) throw new Error('Pointer lantern check failed: ' + JSON.stringify(lanternCheck));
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
        themeChecks,
        reducedMotionCheck,
        lanternCheck,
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
