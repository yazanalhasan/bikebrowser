// Board 629: the capture script must not photograph parts before the preview has
// sized them. Runs it twice in scratch copies, once with image onload delayed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../', import.meta.url));
const preview = 'docs/repair-rig-evidence/index.html';
const slowLoad = `<script>
const d=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'onload')
Object.defineProperty(HTMLImageElement.prototype,'onload',{set(f){d.set.call(this,e=>setTimeout(()=>f.call(this,e),3000))}})
</script>
<script>`;

function capture(dir, edit) {
  for (const path of [preview, 'public/game/rigs', 'public/assets/game/act1/props/toolbox.png']) {
    cpSync(join(root, path), join(dir, path), { recursive: true });
  }
  writeFileSync(join(dir, preview), edit(readFileSync(join(dir, preview), 'utf8')));
  execFileSync(process.execPath, [join(root, 'scripts/art/rigs/capture.mjs')], { cwd: dir, stdio: 'pipe' });
  return join(dir, 'docs/repair-rig-evidence');
}

test('repair rig captures do not depend on how quickly image onload runs',
  { skip: !existsSync(chromium.executablePath()) && 'Playwright Chromium is not installed' }, () => {
    const scratch = mkdtempSync(join(tmpdir(), 'rig-capture-'));
    try {
      const normal = capture(join(scratch, 'normal'), html => html);
      const slow = capture(join(scratch, 'slow'), html => html.replace('<script>', slowLoad));
      const shots = readdirSync(normal).filter(f => f.endsWith('.png'));
      assert.equal(shots.length, 25);
      const differ = shots.filter(f => !readFileSync(join(normal, f)).equals(readFileSync(join(slow, f))));
      assert.deepEqual(differ, []);
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  });
