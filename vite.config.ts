/// <reference types="vitest" />
import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
// @ts-expect-error -- server ESM helper runs purely in Node environment
import { gradeWritingWithClaude } from './server/claudeWritingGrader.mjs';

/**
 * Vite Server Plugin gắn endpoint proxy `/api/grade-writing` ngay phía Node server khi chạy `npm run dev` / `npm run preview`.
 * Khóa `ANTHROPIC_API_KEY` được đọc từ `.env` ở phía Node (không có tiền tố `VITE_`), đảm bảo KHÔNG BAO GIỜ lộ ra frontend bundle.
 */
function claudeWritingProxyPlugin(apiKey?: string, model?: string): Plugin {
  const attachMiddleware = (middlewares: {
    use: (
      route: string,
      fn: (
        req: import('node:http').IncomingMessage,
        res: import('node:http').ServerResponse
      ) => void
    ) => void;
  }) => {
    middlewares.use('/api/grade-writing', async (req, res) => {
      if (req.method !== 'POST') {
        res.statusCode = 405;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }

      let raw = '';
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 10_000) break;
      }

      let payload: Record<string, unknown> = {};
      try {
        payload = JSON.parse(raw || '{}');
      } catch {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'JSON không hợp lệ.' }));
        return;
      }

      const result = await gradeWritingWithClaude({
        ...payload,
        apiKey: apiKey || process.env.ANTHROPIC_API_KEY,
        model: model || process.env.ANTHROPIC_MODEL,
      });

      res.statusCode = result.status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(result.body));
    });
  };

  return {
    name: 'claude-writing-proxy',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
      tailwindcss(),
      claudeWritingProxyPlugin(env.ANTHROPIC_API_KEY, env.ANTHROPIC_MODEL),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'apple-touch-icon.svg'],
        manifest: {
          name: 'Từ vựng & Luyện thi Tiếng Anh A2',
          short_name: 'Học A2',
          description:
            'Ứng dụng học từ vựng và luyện tập đầy đủ 4 kỹ năng tiếng Anh trình độ A2 cho người Việt',
          theme_color: '#0f766e',
          background_color: '#f8fafc',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          icons: [
            {
              src: 'favicon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,json,mp3,png}'],
          navigateFallbackDenylist: [/^\/api\//],
        },
      }),
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              return 'vendor';
            }
            if (id.includes('/src/data/reading_')) {
              return 'data-reading';
            }
            if (
              id.includes('/src/data/listening_') ||
              id.includes('/src/data/speaking_') ||
              id.includes('/src/data/writing_')
            ) {
              return 'data-skills';
            }
            if (id.includes('/src/data/part6_vocab')) {
              return 'data-vocab';
            }
            return undefined;
          },
        },
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
    },
  };
});
