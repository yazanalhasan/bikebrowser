import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gpuLaunch } from './helpers/gpuLaunch.mjs';

async function projects(config, gpu) {
  const before = process.env.BB_E2E_GPU;
  if (gpu === undefined) delete process.env.BB_E2E_GPU;
  else process.env.BB_E2E_GPU = gpu;
  try {
    // The query string forces a fresh evaluation under this environment.
    const mod = await import(`../${config}?gpu=${gpu}`);
    return mod.default.projects;
  } finally {
    if (before === undefined) delete process.env.BB_E2E_GPU;
    else process.env.BB_E2E_GPU = before;
  }
}

for (const config of ['playwright.config.js', 'playwright.preview.config.js']) {
  test(`${config}: BB_E2E_GPU=1 puts every project on the GPU`, async () => {
    for (const { name, use } of await projects(config, '1')) {
      assert.equal(use.channel, 'chromium', name);
      assert.ok(use.launchOptions.args.includes('--enable-gpu'), name);
    }
  });

  test(`${config}: without BB_E2E_GPU=1 the launch is untouched`, async () => {
    for (const gpu of [undefined, '0']) {
      for (const { name, use } of await projects(config, gpu)) {
        assert.equal(use.channel, undefined, name);
        assert.equal(use.launchOptions, undefined, name);
      }
    }
  });
}

test('each platform gets a backend that reaches its GPU', () => {
  const args = (platform) => gpuLaunch({ BB_E2E_GPU: '1' }, platform).launchOptions.args;
  assert.ok(args('win32').includes('--use-angle=d3d11'));
  assert.ok(args('linux').includes('--use-angle=vulkan'));
  assert.ok(!args('linux').includes('--use-angle=d3d11'));
});
