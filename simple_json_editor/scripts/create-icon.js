#!/usr/bin/env node

/**
 * Icon Generator — SVG → PNG → ICNS
 *
 * Converts build/icon.svg to build/icon.icns for macOS app bundle.
 * Uses qlmanage (Quick Look) to render SVG → PNG, then sips + iconutil to create .icns.
 *
 * Usage: node scripts/create-icon.js
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const BUILD_DIR = path.join(__dirname, '..', 'build');
const SVG_PATH = path.join(BUILD_DIR, 'icon.svg');
const PNG_PATH = path.join(BUILD_DIR, 'icon.png');
const ICNS_PATH = path.join(BUILD_DIR, 'icon.icns');
const ICONSET_DIR = path.join(BUILD_DIR, 'icon.iconset');

if (!fs.existsSync(SVG_PATH)) {
  console.error('Error: build/icon.svg not found');
  process.exit(1);
}

// ── Render SVG to PNG ──

console.log('Rendering SVG to PNG...');
execSync(`qlmanage -t -s 1024 -o "${BUILD_DIR}" "${SVG_PATH}"`, { stdio: 'pipe' });

// qlmanage adds .png suffix to the original filename
const qlOutput = path.join(BUILD_DIR, 'icon.svg.png');
if (fs.existsSync(qlOutput)) {
  fs.renameSync(qlOutput, PNG_PATH);
}

if (!fs.existsSync(PNG_PATH)) {
  console.error('Error: Failed to generate PNG from SVG');
  process.exit(1);
}

// ── Create iconset ──

console.log('Creating iconset...');
if (fs.existsSync(ICONSET_DIR)) {
  fs.rmSync(ICONSET_DIR, { recursive: true });
}
fs.mkdirSync(ICONSET_DIR);

const sizes = [16, 32, 64, 128, 256, 512, 1024];
for (const size of sizes) {
  const filename = size === 1024
    ? 'icon_512x512@2x.png'
    : `icon_${size}x${size}.png`;
  execSync(`sips -z ${size} ${size} "${PNG_PATH}" --out "${path.join(ICONSET_DIR, filename)}"`, { stdio: 'pipe' });

  // @2x variants
  const doubleSize = size * 2;
  if (size <= 512 && size !== 1024) {
    const retinaFilename = `icon_${size}x${size}@2x.png`;
    execSync(`sips -z ${doubleSize} ${doubleSize} "${PNG_PATH}" --out "${path.join(ICONSET_DIR, retinaFilename)}"`, { stdio: 'pipe' });
  }
}

// ── Generate ICNS ──

console.log('Generating ICNS...');
execSync(`iconutil -c icns "${ICONSET_DIR}" -o "${ICNS_PATH}"`, { stdio: 'pipe' });

// ── Cleanup ──

fs.rmSync(ICONSET_DIR, { recursive: true });
console.log(`Icon generated: ${ICNS_PATH}`);
