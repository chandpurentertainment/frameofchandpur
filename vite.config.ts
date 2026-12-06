import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage } from 'node:http';
import {defineConfig, type Plugin} from 'vite';
import {
  DEFAULT_PUBLIC_ORIGIN,
  getAllPrerenderRoutes,
  injectSeoMetaIntoHtml,
  resolveSeoMetaFromUrl,
} from './src/utils/seoCatalog';

function isHtmlPageRequest(req: IncomingMessage, pathname: string): boolean {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  if (
    pathname.startsWith('/@') ||
    pathname.startsWith('/src/') ||
    pathname.startsWith('/node_modules/') ||
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/media/') ||
    pathname.startsWith('/og/') ||
    pathname.startsWith('/fonts/') ||
    pathname === '/favicon.ico'
  ) {
    return false;
  }
  if (/\.[a-z0-9]{1,8}$/i.test(pathname) && !pathname.endsWith('.html')) {
    return false;
  }
  const accept = String(req.headers.accept || '*/*');
  return accept.includes('text/html') || accept.includes('*/*');
}

function getRequestOrigin(req: IncomingMessage): string {
  const protoHeader = req.headers['x-forwarded-proto'];
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  const proto =
    (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader)
      ?.split(',')[0]
      ?.trim() || 'http';
  const host =
    (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader)
      ?.split(',')[0]
      ?.trim() || 'localhost:3000';
  return `${proto}://${host}`;
}

function ogSocialPreviewPlugin(): Plugin {
  return {
    name: 'foc-og-social-preview',

    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || '/';
        const pathname = rawUrl.split('?')[0] || '/';
        if (!isHtmlPageRequest(req, pathname)) {
          return next();
        }

        try {
          const indexPath = path.resolve(__dirname, 'index.html');
          const rawHtml = fs.readFileSync(indexPath, 'utf-8');
          const transformedHtml = await server.transformIndexHtml(rawUrl, rawHtml);
          const origin = getRequestOrigin(req);
          const meta = resolveSeoMetaFromUrl(rawUrl);
          const finalHtml = injectSeoMetaIntoHtml(transformedHtml, origin, meta);

          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(finalHtml);
        } catch {
          next();
        }
      });
    },

    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = req.url || '/';
        const pathname = rawUrl.split('?')[0] || '/';
        if (!isHtmlPageRequest(req, pathname)) {
          return next();
        }

        try {
          const distIndex = path.resolve(__dirname, 'dist', 'index.html');
          if (!fs.existsSync(distIndex)) return next();
          const rawHtml = fs.readFileSync(distIndex, 'utf-8');
          const origin = getRequestOrigin(req);
          const meta = resolveSeoMetaFromUrl(rawUrl);
          const finalHtml = injectSeoMetaIntoHtml(rawHtml, origin, meta);

          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(finalHtml);
        } catch {
          next();
        }
      });
    },

    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const distIndex = path.join(distDir, 'index.html');
      if (!fs.existsSync(distIndex)) return;

      const templateHtml = fs.readFileSync(distIndex, 'utf-8');
      const buildOrigin = (
        process.env.URL ||
        process.env.DEPLOY_PRIME_URL ||
        DEFAULT_PUBLIC_ORIGIN
      ).replace(/\/+$/, '');

      const routes = getAllPrerenderRoutes();
      for (const routePath of routes) {
        const meta = resolveSeoMetaFromUrl(routePath);
        const rendered = injectSeoMetaIntoHtml(templateHtml, buildOrigin, meta);

        if (routePath === '/') {
          fs.writeFileSync(distIndex, rendered, 'utf-8');
        } else {
          const cleanSubdir = routePath.replace(/^\/+|\/+$/g, '');
          const targetDir = path.join(distDir, cleanSubdir);
          fs.mkdirSync(targetDir, {recursive: true});
          fs.writeFileSync(path.join(targetDir, 'index.html'), rendered, 'utf-8');
        }
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), ogSocialPreviewPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
