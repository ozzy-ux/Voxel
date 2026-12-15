import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    // CrazyGames hosts the build in a subfolder, so every asset URL must be relative.
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'crazygames-sdk-html',
        transformIndexHtml(html: string): string {
          if (process.env.VITE_PLATFORM !== 'crazygames') {
            return html;
          }
          const sdkSnippet = [
            '    <script id="crazygames-sdk-v3" src="https://sdk.crazygames.com/crazygames-sdk-v3.js" async></script>',
            '    <script>',
            '      window.voxelPartyCrazyGames = new Promise(function (resolve) {',
            '        var settled = false;',
            '        var timer = setTimeout(function () { finish(false); }, 4000);',
            '        function finish(available) {',
            '          if (settled) return;',
            '          settled = true;',
            '          clearTimeout(timer);',
            '          resolve({ available: Boolean(available) });',
            '        }',
            '        function initSdk() {',
            '          var sdk = window.CrazyGames && window.CrazyGames.SDK;',
            '          if (!sdk || typeof sdk.init !== "function") { finish(false); return; }',
            '          Promise.resolve(sdk.init()).then(function () {',
            '            try {',
            '              if (sdk.game && typeof sdk.game.loadingStart === "function") {',
            '                sdk.game.loadingStart();',
            '              }',
            '            } catch (_) {}',
            '            finish(true);',
            '          }).catch(function () { finish(false); });',
            '        }',
            '        if (window.CrazyGames && window.CrazyGames.SDK) { initSdk(); return; }',
            '        var el = document.getElementById("crazygames-sdk-v3");',
            '        if (!el) { finish(false); return; }',
            '        el.addEventListener("load", initSdk, { once: true });',
            '        el.addEventListener("error", function () { finish(false); }, { once: true });',
            '      });',
            '    </script>',
          ].join('\n');
          return html.replace(
            /<!--\s*CRAZYGAMES_SDK\s*-->[\s\S]*?<!--\s*\/CRAZYGAMES_SDK\s*-->/,
            sdkSnippet
          );
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
