import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const EXT_DIR = path.join(ROOT_DIR, 'extension');
const ICONS_DIR = path.join(EXT_DIR, 'icons');
const WALLPAPER_SRC_DIR = path.join(ROOT_DIR, 'src', 'assets', 'images');
const OUT_DIR = path.join(ROOT_DIR, 'dist-extension');
const WEB_BUNDLE_DIR = path.join(OUT_DIR, 'web-bundle');

const ICON_SIZES = [16, 32, 48, 128];

// ==================== CRC32 Table (shared by PNG & ZIP) ====================
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

// ==================== Minimal Zero-Dependency PNG Encoder ====================
function makePngChunk(type, data) {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter type None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function sdfRoundedRect(x, y, cx, cy, halfW, halfH, radius) {
  const dx = Math.abs(x - cx) - (halfW - radius);
  const dy = Math.abs(y - cy) - (halfH - radius);
  const ox = Math.max(dx, 0);
  const oy = Math.max(dy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(dx, dy), 0) - radius;
}

function renderClearTabIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const samples = 4;
  const invSamples = 1 / (samples * samples);

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let accR = 0;
      let accG = 0;
      let accB = 0;
      let accA = 0;

      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const u = (px + (sx + 0.5) / samples) / size;
          const v = (py + (sy + 0.5) / samples) / size;

          const outerDist = sdfRoundedRect(u, v, 0.5, 0.5, 0.45, 0.45, 0.22);
          if (outerDist > 0) continue;

          const t = Math.min(1, Math.max(0, u * 0.45 + v * 0.72));
          let r = 14 + (132 - 14) * t;
          let g = 165 + (204 - 165) * t;
          let b = 233 + (22 - 233) * t;

          const sunDist = Math.hypot(u - 0.32, v - 0.3);
          const sunGlow = Math.max(0, 1 - sunDist / 0.55);
          r += (255 - r) * sunGlow * 0.28;
          g += (255 - g) * sunGlow * 0.28;
          b += (255 - b) * sunGlow * 0.2;

          const pillDist = sdfRoundedRect(u, v, 0.5, 0.58, 0.26, 0.085, 0.085);
          const clockCircle = Math.hypot(u - 0.5, v - 0.34) - 0.085;
          const clockRing = Math.abs(Math.hypot(u - 0.5, v - 0.34) - 0.072) - 0.022;

          if (pillDist <= 0) {
            r = 255;
            g = 255;
            b = 255;
          } else if (clockCircle <= 0 || clockRing <= 0) {
            const blend = clockCircle <= 0 ? 0.94 : 0.6;
            r = r + (255 - r) * blend;
            g = g + (255 - g) * blend;
            b = b + (255 - b) * blend;
          }

          accR += r;
          accG += g;
          accB += b;
          accA += 255;
        }
      }

      const idx = (py * size + px) * 4;
      const alpha = Math.round(accA * invSamples);
      if (alpha > 0) {
        const weight = accA > 0 ? 255 / accA : 0;
        rgba[idx] = Math.min(255, Math.round(accR * weight));
        rgba[idx + 1] = Math.min(255, Math.round(accG * weight));
        rgba[idx + 2] = Math.min(255, Math.round(accB * weight));
        rgba[idx + 3] = alpha;
      }
    }
  }

  return encodePng(size, size, rgba);
}

function ensureIcons() {
  fs.mkdirSync(ICONS_DIR, { recursive: true });
  for (const size of ICON_SIZES) {
    const target = path.join(ICONS_DIR, `icon-${size}.png`);
    const png = renderClearTabIcon(size);
    fs.writeFileSync(target, png);
  }
  console.log(`✓ Generated extension icons (${ICON_SIZES.join(', ')}px)`);
}

// ==================== Minimal Zero-Dependency ZIP Packager ====================
function collectFilesRecursive(baseDir, currentDir = baseDir) {
  const entries = [];
  for (const item of fs.readdirSync(currentDir, { withFileTypes: true })) {
    const fullPath = path.join(currentDir, item.name);
    if (item.isDirectory()) {
      entries.push(...collectFilesRecursive(baseDir, fullPath));
    } else if (item.isFile()) {
      const relPath = path.relative(baseDir, fullPath).split(path.sep).join('/');
      entries.push({ relPath, fullPath });
    }
  }
  return entries.sort((a, b) => a.relPath.localeCompare(b.relPath));
}

function createZipArchive(sourceDir, outputFile) {
  const files = collectFilesRecursive(sourceDir);
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  const dosTime = 0;
  const dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;

  for (const file of files) {
    const rawData = fs.readFileSync(file.fullPath);
    const compressedData = zlib.deflateRawSync(rawData, { level: 9 });
    const useDeflate = compressedData.length < rawData.length;
    const payload = useDeflate ? compressedData : rawData;
    const method = useDeflate ? 8 : 0;
    const checksum = crc32(rawData);
    const nameBuf = Buffer.from(file.relPath, 'utf8');

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(rawData.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, payload);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(rawData.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDirBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  const archive = Buffer.concat([...localParts, centralDirBuf, eocd]);
  fs.writeFileSync(outputFile, archive);
  return archive;
}

// ==================== Build Local Web App Bundle for Extension ====================
function buildBundledWebApp() {
  const viteBin = path.join(ROOT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!fs.existsSync(viteBin)) {
    throw new Error('Vite is not installed. Run "npm install" before building the extension.');
  }

  console.log('→ Compiling ClearTab web app into local extension bundle...');
  execFileSync(
    process.execPath,
    [viteBin, 'build', '--outDir', WEB_BUNDLE_DIR, '--emptyOutDir'],
    {
      cwd: ROOT_DIR,
      stdio: 'inherit',
      env: {
        ...process.env,
        VITE_BASE: './',
        VITE_EXTENSION_BUILD: 'true',
      },
    }
  );

  const builtIndexPath = path.join(WEB_BUNDLE_DIR, 'index.html');
  if (!fs.existsSync(builtIndexPath)) {
    throw new Error('Expected Vite build output index.html not found.');
  }

  let html = fs.readFileSync(builtIndexPath, 'utf8');

  // Remove external Google Fonts links so local New Tab boots 100% offline with zero network wait
  html = html.replace(/<link[^>]*fonts\.(?:googleapis|gstatic)\.com[^>]*>\s*/gi, '');

  // Inject boot.js right after <head> so mode/pause checks execute synchronously on tick 0
  html = html.replace(
    /<head([^>]*)>/i,
    '<head$1>\n    <script src="./boot.js"></script>'
  );

  return html;
}

// ==================== Validation & Packaging ====================
function validateHtmlCsp(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const inlineScriptPattern = /<script(?![^>]*\bsrc=)[^>]*>/i;
  if (inlineScriptPattern.test(content)) {
    throw new Error(`MV3 CSP violation: inline <script> detected in ${filePath}`);
  }
}

function validateManifests() {
  const chromeManifest = JSON.parse(
    fs.readFileSync(path.join(EXT_DIR, 'manifest.json'), 'utf8')
  );
  const firefoxManifest = JSON.parse(
    fs.readFileSync(path.join(EXT_DIR, 'manifest.firefox.json'), 'utf8')
  );

  if (chromeManifest.manifest_version !== 3 || firefoxManifest.manifest_version !== 3) {
    throw new Error('Both manifests must use manifest_version: 3');
  }
  if (chromeManifest.version !== firefoxManifest.version) {
    throw new Error(
      `Manifest version mismatch: chrome=${chromeManifest.version}, firefox=${firefoxManifest.version}`
    );
  }

  return chromeManifest.version;
}

function copyCommonFiles(destDir, bundledNewTabHtml) {
  fs.mkdirSync(path.join(destDir, 'icons'), { recursive: true });

  // 1. Extension shell scripts & popup UI
  for (const file of ['boot.js', 'paused.html', 'paused.js', 'popup.html', 'popup.css', 'popup.js']) {
    fs.copyFileSync(path.join(EXT_DIR, file), path.join(destDir, file));
  }

  // 2. Icons
  for (const size of ICON_SIZES) {
    const iconName = `icon-${size}.png`;
    fs.copyFileSync(path.join(ICONS_DIR, iconName), path.join(destDir, 'icons', iconName));
  }

  // 3. Built local ClearTab HTML & JS/CSS chunks
  const newtabPath = path.join(destDir, 'newtab.html');
  fs.writeFileSync(newtabPath, bundledNewTabHtml, 'utf8');

  const webAssetsDir = path.join(WEB_BUNDLE_DIR, 'assets');
  if (fs.existsSync(webAssetsDir)) {
    fs.cpSync(webAssetsDir, path.join(destDir, 'assets'), { recursive: true });
  }

  // 4. Built-in minimalist wallpapers (copied directly so offline local mode loads instantaneously)
  if (fs.existsSync(WALLPAPER_SRC_DIR)) {
    fs.cpSync(WALLPAPER_SRC_DIR, path.join(destDir, 'src', 'assets', 'images'), {
      recursive: true,
    });
  }

  // 5. MV3 CSP audit on all final HTML pages
  for (const htmlFile of ['newtab.html', 'paused.html', 'popup.html']) {
    validateHtmlCsp(path.join(destDir, htmlFile));
  }
}

function sha256Hex(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function resolveBuildVersion(manifestVersion) {
  const override = (process.env.EXT_VERSION || '').trim().replace(/^v/i, '');
  if (!override) return manifestVersion;
  if (!/^\d+(\.\d+){0,3}$/.test(override)) {
    throw new Error(
      `Invalid EXT_VERSION "${override}". Browser extensions require 1 to 4 dot-separated integers (e.g. 1.1.0).`
    );
  }
  return override;
}

function main() {
  ensureIcons();
  const manifestVersion = validateManifests();
  const version = resolveBuildVersion(manifestVersion);

  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const bundledNewTabHtml = buildBundledWebApp();

  // 1. Chrome / Edge package
  const chromeStage = path.join(OUT_DIR, 'chrome');
  copyCommonFiles(chromeStage, bundledNewTabHtml);
  const chromeManifest = JSON.parse(
    fs.readFileSync(path.join(EXT_DIR, 'manifest.json'), 'utf8')
  );
  chromeManifest.version = version;
  fs.writeFileSync(
    path.join(chromeStage, 'manifest.json'),
    `${JSON.stringify(chromeManifest, null, 2)}\n`,
    'utf8'
  );
  const chromeZipName = `cleartab-extension-chrome-v${version}.zip`;
  const chromeBuf = createZipArchive(chromeStage, path.join(OUT_DIR, chromeZipName));

  // 2. Firefox package (.xpi)
  const firefoxStage = path.join(OUT_DIR, 'firefox');
  copyCommonFiles(firefoxStage, bundledNewTabHtml);
  const firefoxManifest = JSON.parse(
    fs.readFileSync(path.join(EXT_DIR, 'manifest.firefox.json'), 'utf8')
  );
  firefoxManifest.version = version;
  fs.writeFileSync(
    path.join(firefoxStage, 'manifest.json'),
    `${JSON.stringify(firefoxManifest, null, 2)}\n`,
    'utf8'
  );
  const firefoxXpiName = `cleartab-extension-firefox-v${version}.xpi`;
  const firefoxBuf = createZipArchive(firefoxStage, path.join(OUT_DIR, firefoxXpiName));

  // Clean temporary web-bundle staging folder
  fs.rmSync(WEB_BUNDLE_DIR, { recursive: true, force: true });

  // 3. Checksums file
  const checksums = [
    `${sha256Hex(chromeBuf)}  ${chromeZipName}`,
    `${sha256Hex(firefoxBuf)}  ${firefoxXpiName}`,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(OUT_DIR, 'SHA256SUMS.txt'), checksums, 'utf8');

  console.log(`✓ Built ${chromeZipName} (${(chromeBuf.length / 1024).toFixed(1)} KB)`);
  console.log(`✓ Built ${firefoxXpiName} (${(firefoxBuf.length / 1024).toFixed(1)} KB)`);
  console.log('✓ Wrote SHA256SUMS.txt to dist-extension/');
}

main();
