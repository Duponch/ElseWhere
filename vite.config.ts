import { defineConfig } from 'vitest/config';
import { buildInputs } from './src/ui/developer-pages.ts';
import { devAudioGainOffsets } from './scripts/vite-dev-audio-gain-offsets.ts';
import { threeBindingKey } from './scripts/vite-three-binding-key.ts';

// Keep a comparable baseline available for WebGPU profiling.
const bindingKeyPlugins=()=>process.env.LISIERE_THREE_BINDING_KEY==='0'?[]:[threeBindingKey()];

export default defineConfig(({ mode }) => ({
  // Temporary test output and the relocated host cache contain tens of thousands
  // of files. None is a client dependency, so do not traverse them for HMR.
  // The agent worktrees under .claude/ are complete copies of the repository
  // (dozens of them, hundreds of thousands of files): watching them cost the
  // dev server gigabytes of memory and CPU bursts beside the running game.
  server: { port: 5173, strictPort: true, watch: { ignored: ['**/tmp/**', '**/test-results/**', '**/test-results-*/**', '**/dist/**', '**/.claude/**', '**/livrables/**', '**/artifacts/**', '**/bugs/**', '**/references_UI/**'] } },
  // The game and its developer pages (src/ui/developer-pages.ts decides which are published).
  build: { target: 'es2023', rolldownOptions: { input: buildInputs(mode) } },
  // Dev server only: « Enregistrer » of the sounds page writes the gain offsets file.
  plugins: [devAudioGainOffsets(), ...bindingKeyPlugins()],
  worker: { plugins: bindingKeyPlugins },
  optimizeDeps: { rolldownOptions: { plugins: bindingKeyPlugins() } },
  resolve: { alias: [{ find: /^three$/, replacement: 'three/webgpu' }] },
  test: {
    include: ['tests/**/*.test.ts'],
    // The deep colony scenarios are CPU-bound; avoid oversubscribing local cores.
    maxWorkers: 2,
    testTimeout: 60_000, // a guard against a hang; migration chains take 30 to 45 s
  },
}));
