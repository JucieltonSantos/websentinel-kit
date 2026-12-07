import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'WebSentinelKit',
    description: 'User-authorized local page scan checks storage for JWT-like data and script/resource declarations; results stay on device.',
    icons: {
      16: 'icons/websentinelkit-16.png',
      32: 'icons/websentinelkit-32.png',
      48: 'icons/websentinelkit-48.png',
      128: 'icons/websentinelkit-128.png',
    },
    action: {
      default_title: 'Open WebSentinelKit',
      default_icon: {
        16: 'icons/websentinelkit-16.png',
        32: 'icons/websentinelkit-32.png',
      },
    },
    permissions: ['sidePanel', 'activeTab', 'scripting', 'webNavigation'],
  },
  vite: () => ({
    plugins: [tailwindcss(), {
      name: 'zod-mv3-no-eval',
      enforce: 'pre' as const,
      transform(code: string, id: string) {
        const moduleId = id.replaceAll('\\', '/');
        if (moduleId.endsWith('/zod/v4/core/doc.js')) {
          const compiler = /    compile\(\) \{[\s\S]*?\n    \}\n\}/;
          if (!compiler.test(code)) throw new Error('Zod MV3 compiler transform needs review');
          return { code: code.replace(compiler, '    compile() { throw new Error("Dynamic schema compilation is disabled in MV3"); }\n}'), map: null };
        }
        if (!moduleId.endsWith('/zod/v4/core/util.js')) return;
        // Zod 4.6.7 probes Function even when CSP rejects it. Force its
        // interpreter path at build time; no dependency files are modified.
        const probe = /export const allowsEval =[\s\S]*?(?=export function isPlainObject)/;
        if (!probe.test(code)) throw new Error('Zod MV3 compatibility transform needs review');
        return { code: code.replace(probe, 'export const allowsEval = { value: false };\n'), map: null };
      },
    }],
  }),
});
