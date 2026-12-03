/**
 * Write the Phaser Editor asset pack from the game's own asset manifest.
 *
 *   node scripts/generate-editor-asset-pack.mjs          write the pack
 *   node scripts/generate-editor-asset-pack.mjs --check  exit 1 if it is stale
 *
 * Phaser Editor v5 only knows a texture if an asset pack names it. The
 * game does not load from packs: it loads from ASSET_MANIFEST
 * (src/game/assets/assetManifest.js), which is built from the generated
 * Act 1 art registry. So the pack is generated from that same manifest,
 * with the same keys and the same public-relative paths. An editor scene
 * that places "act1.props.workbench" is placing the texture the game
 * already has loaded under that key; nothing is loaded twice and no key
 * can mean two different files.
 *
 * Production art only: every entry is a file the game already ships.
 * The pack is an editor file. The game never reads it.
 *
 * The pack lives beside the editor scenes, not under public/, so it is
 * never copied into a build. With no `publicroot` marker above it, the
 * editor resolves its URLs from the project root, which is why each one
 * starts with 'public/'.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ASSET_MANIFEST } from '../src/game/assets/assetManifest.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const PACK_PATH = 'src/renderer/game/editor-scenes/act1-asset-pack.json';

/**
 * The manifest writes paths from the site root ('/assets/...'). The editor
 * resolves a pack URL by walking folder names down from the project
 * root, and a leading slash is an empty first name: every image came
 * back 'not found' at 10x10. So: no leading slash, and 'public/' in
 * front.
 */
const rel = (p) => `public/${String(p).replace(/^\/+/, '')}`;

/** The pack, as the object the editor reads. */
export function buildEditorAssetPack(manifest = ASSET_MANIFEST) {
  const files = [];
  for (const a of manifest.atlases || []) {
    files.push({ type: 'atlas', key: a.key, textureURL: rel(a.image), atlasURL: rel(a.json) });
  }
  for (const t of manifest.tilesets || []) {
    files.push({
      type: 'spritesheet',
      key: t.key,
      url: rel(t.path),
      frameConfig: {
        frameWidth: t.tileWidth,
        frameHeight: t.tileHeight,
        margin: t.margin || 0,
        spacing: t.spacing || 0,
      },
    });
  }
  for (const s of manifest.spritesheets || []) {
    files.push({
      type: 'spritesheet',
      key: s.key,
      url: rel(s.path),
      frameConfig: { frameWidth: s.frameWidth, frameHeight: s.frameHeight },
    });
  }
  for (const i of manifest.images || []) {
    files.push({ type: 'image', key: i.key, url: rel(i.path) });
  }
  const seen = new Set();
  for (const f of files) {
    if (seen.has(f.key)) throw new Error(`duplicate key in the manifest: ${f.key}`);
    seen.add(f.key);
  }
  return {
    act1: { files },
    meta: {
      app: 'Phaser Editor 2D - Asset Pack Editor',
      contentType: 'phasereditor2d.pack.core.AssetContentType',
      url: 'https://phasereditor2d.com',
      version: 2,
      showAllFilesInBlocks: false,
      visible: true,
    },
  };
}

export function packText(manifest = ASSET_MANIFEST) {
  return `${JSON.stringify(buildEditorAssetPack(manifest), null, 2)}\n`;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const target = resolve(ROOT, PACK_PATH);
  const text = packText();
  if (process.argv.includes('--check')) {
    const now = existsSync(target) ? readFileSync(target, 'utf8').replace(/\r/g, '') : '';
    if (now !== text) {
      console.error(`${PACK_PATH} is stale. Run: node scripts/generate-editor-asset-pack.mjs`);
      process.exit(1);
    }
    console.log(`${PACK_PATH} is up to date.`);
  } else {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text);
    const pack = buildEditorAssetPack();
    const count = (type) => pack.act1.files.filter((f) => f.type === type).length;
    console.log(`${PACK_PATH}: ${pack.act1.files.length} files `
      + `(${count('image')} images, ${count('atlas')} atlases, ${count('spritesheet')} spritesheets)`);
  }
}
