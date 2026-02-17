// @ts-nocheck
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';

const __dirname = dirname(fileURLToPath(import.meta.url));

function isRealLanIp(ip: string): boolean {
  if (ip.startsWith('127.') || ip.startsWith('0.')) return false;
  if (ip.startsWith('198.18.') || ip.startsWith('198.19.')) return false;
  return true;
}

function isPreferredLanIp(ip: string): boolean {
  return ip.startsWith('192.168.') || ip.startsWith('10.');
}

function localIpPlugin(): Plugin {
  return {
    name: 'local-ip-api',
    configureServer(server) {
      server.middlewares.use('/__api__/local-ip', (_req, res) => {
        const nets = networkInterfaces();
        let ip: string | null = null;
        let fallback: string | null = null;
        for (const name of Object.keys(nets)) {
          for (const net of nets[name] || []) {
            if ((net.family === 'IPv4' || net.family === 4) && !net.internal) {
              const addr = net.address;
              if (!isRealLanIp(addr)) continue;
              if (isPreferredLanIp(addr)) {
                ip = addr;
                break;
              }
              if (!fallback) fallback = addr;
            }
          }
          if (ip) break;
        }
        const result = ip || fallback;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ip: result || null }));
      });
    }
  };
}

export default defineConfig({
  plugins: [localIpPlugin()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin.html')
      }
    }
  }
});
