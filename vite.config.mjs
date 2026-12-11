import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { rgcGameVitePlugin } from '@rgc/game-kit/vite';
import rgcConfig from './rgc.config.mjs';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

function injectRgcBootstrap() {
  return {
    name: 'chrono-hop-inject-rgc-sdk',
    transformIndexHtml() {
      return [
        {
          tag: 'script',
          attrs: { type: 'module' },
          children: `import { sdk } from 'virtual:rgc-sdk'; globalThis.__RGC_SDK__ = sdk; void sdk.init().then(() => sdk.platform.signalGameReady());`,
          injectTo: 'head',
        },
      ];
    },
  };
}

export default defineConfig({
  root: path.join(rootDir, 'public'),
  base: './',
  plugins: [rgcGameVitePlugin(rgcConfig), injectRgcBootstrap()],
  build: {
    target: 'es2022',
    outDir: path.join(rootDir, 'dist'),
    emptyOutDir: true,
  },
});
