#!/usr/bin/env node
// Generates all required PWA icons + iOS splash images from public/icons/icon.svg.
// Run: pnpm gen-assets

import sharp from "sharp";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const publicDir = join(root, "public");
const iconsDir = join(publicDir, "icons");
const splashDir = join(publicDir, "splash");
const sourceSvg = join(iconsDir, "icon.svg");
const BG = "#0b0b0d";

const ICON_SIZES = [192, 384, 512];
const APPLE_TOUCH = 180;
const MASKABLE = 512;

const SPLASHES = [
  // [width, height]
  [1290, 2796],
  [1179, 2556],
  [1170, 2532],
  [1125, 2436],
  [828, 1792],
  [750, 1334],
];

async function main() {
  await mkdir(iconsDir, { recursive: true });
  await mkdir(splashDir, { recursive: true });

  const svg = await readFile(sourceSvg);

  // Standard icons
  for (const size of ICON_SIZES) {
    const out = join(iconsDir, `icon-${size}.png`);
    await sharp(svg, { density: 384 })
      .resize(size, size)
      .png()
      .toFile(out);
    console.log("✓", out);
  }

  // Apple touch icon
  await sharp(svg, { density: 384 })
    .resize(APPLE_TOUCH, APPLE_TOUCH)
    .png()
    .toFile(join(iconsDir, "apple-touch-icon.png"));
  console.log("✓ apple-touch-icon");

  // Maskable: padding so the safe area is filled
  const inner = Math.round(MASKABLE * 0.6);
  const inset = Math.round((MASKABLE - inner) / 2);
  const innerBuf = await sharp(svg, { density: 512 })
    .resize(inner, inner)
    .png()
    .toBuffer();
  await sharp({
    create: {
      width: MASKABLE,
      height: MASKABLE,
      channels: 4,
      background: BG,
    },
  })
    .composite([{ input: innerBuf, top: inset, left: inset }])
    .png()
    .toFile(join(iconsDir, "icon-maskable-512.png"));
  console.log("✓ icon-maskable-512");

  // Favicon
  await sharp(svg, { density: 96 })
    .resize(32, 32)
    .png()
    .toFile(join(publicDir, "favicon.ico"));
  console.log("✓ favicon");

  // iOS splash images: dark background, centered logo at ~40%
  for (const [w, h] of SPLASHES) {
    const logoSize = Math.round(Math.min(w, h) * 0.4);
    const logoBuf = await sharp(svg, { density: 1024 })
      .resize(logoSize, logoSize)
      .png()
      .toBuffer();
    await sharp({
      create: { width: w, height: h, channels: 4, background: BG },
    })
      .composite([
        {
          input: logoBuf,
          top: Math.round(h / 2 - logoSize / 2),
          left: Math.round(w / 2 - logoSize / 2),
        },
      ])
      .png()
      .toFile(join(splashDir, `apple-splash-${w}-${h}.png`));
    console.log(`✓ splash ${w}x${h}`);
  }

  console.log("\nAll PWA assets generated.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
