// Card #207: headless Chromium draws WebGL on the CPU (SwiftShader), which
// costs several cores per suite. BB_E2E_GPU=1 moves it to the NVIDIA GPU;
// anything else leaves the Playwright projects exactly as they were.
//
// `channel: 'chromium'` is required: the default headless shell stays on
// SwiftShader on Windows. ANGLE backend is per platform: d3d11 on Windows,
// Vulkan on Linux (the Spark), where d3d11 silently falls back to SwiftShader.
export function gpuLaunch(env = process.env, platform = process.platform) {
  if (env.BB_E2E_GPU !== '1') return {};
  const backend = platform === 'win32'
    ? ['--use-angle=d3d11', '--force_high_performance_gpu']
    : ['--use-angle=vulkan', '--enable-features=Vulkan'];
  return {
    channel: 'chromium',
    launchOptions: { args: [...backend, '--ignore-gpu-blocklist', '--enable-gpu'] },
  };
}
