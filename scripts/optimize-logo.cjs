const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const sharp = require('/tmp/logo-optimize/node_modules/sharp');

const pngPath = path.resolve('logos-brand.png');
const webpPath = path.resolve('logos-brand.webp');
const htmlPath = path.resolve('index.html');
const targetWidth = 372; // 3x the widest 124px presentation on the site.

(async () => {
  if (!fs.existsSync(pngPath) || !fs.existsSync(htmlPath)) {
    throw new Error('Expected source logo PNG and index.html in repository root.');
  }

  let html = fs.readFileSync(htmlPath, 'utf8');
  if (html.includes('./logos-brand.webp') && fs.existsSync(webpPath)) {
    console.log('Brand logo already uses the optimized WebP; no change needed.');
    return;
  }

  const metadata = await sharp(pngPath).metadata();
  if (!metadata.width || !metadata.height) throw new Error('Unable to read logo dimensions.');
  const before = fs.statSync(pngPath).size;
  if (metadata.width <= targetWidth) {
    console.log(`Logo is already ${metadata.width}px wide; keeping source unchanged.`);
    return;
  }

  const resized = await sharp(pngPath)
    .resize({ width: targetWidth, withoutEnlargement: true, fit: 'inside', kernel: sharp.kernel.lanczos3 })
    .webp({ lossless: true, effort: 6, alphaQuality: 100 })
    .toBuffer();

  if (resized.length >= before) {
    throw new Error(`Lossless WebP (${resized.length} bytes) is not smaller than source PNG (${before} bytes).`);
  }

  const srcCount = (html.match(/src="\.\/logos-brand\.png"/g) || []).length;
  if (srcCount !== 2) throw new Error(`Expected exactly two shared logo references, found ${srcCount}.`);
  html = html.replace(/src="\.\/logos-brand\.png"/g, 'src="./logos-brand.webp"');
  const dimensionCount = (html.match(/width="880" height="220"/g) || []).length;
  if (dimensionCount !== 2) throw new Error(`Expected exactly two 880x220 intrinsic dimensions, found ${dimensionCount}.`);
  html = html.replace(/width="880" height="220"/g, `width="${targetWidth}" height="${Math.round(targetWidth * metadata.height / metadata.width)}"`);

  fs.writeFileSync(webpPath, resized);
  fs.writeFileSync(htmlPath, html);

  execFileSync('git', ['config', 'user.name', 'github-actions[bot]']);
  execFileSync('git', ['config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com']);
  execFileSync('git', ['add', 'index.html', 'logos-brand.webp']);
  execFileSync('git', ['commit', '-m', 'Optimize display-sized LOGOS brand image']);
  try {
    execFileSync('git', ['push', 'origin', 'HEAD:main']);
  } catch (pushError) {
    // Another audit run may have committed the same WebP asset first.
    execFileSync('git', ['fetch', 'origin', 'main']);
    const remoteHtml = execFileSync('git', ['show', 'origin/main:index.html'], { encoding: 'utf8' });
    if (remoteHtml.includes('./logos-brand.webp')) {
      console.log('A concurrent audit already published the optimized logo; treating this run as complete.');
      return;
    }
    throw pushError;
  }

  console.log(JSON.stringify({
    optimized: true,
    originalDimensions: [metadata.width, metadata.height],
    newDimensions: [targetWidth, Math.round(targetWidth * metadata.height / metadata.width)],
    originalBytes: before,
    optimizedWebpBytes: resized.length,
    savedBytes: before - resized.length,
    savedPercent: Math.round((1 - resized.length / before) * 100),
    format: 'lossless WebP',
    sourcePngKeptForRollback: true
  }, null, 2));
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
