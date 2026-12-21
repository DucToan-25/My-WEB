import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle } from '../lib/handler.js';
import { login } from '../api/admin/login.js';
import { logout } from '../api/admin/logout.js';
import { getData } from '../api/admin/data.js';
import { saveProject } from '../api/admin/project.js';
import { markRead } from '../api/admin/read.js';
import middleware from '../middleware.js';

const adminApi = {
  '/api/admin/login': login,
  '/api/admin/logout': logout,
  '/api/admin/data': getData,
  '/api/admin/project': saveProject,
  '/api/admin/read': markRead
};
const adminFiles = {
  '/admin': 'admin/index.html',
  '/admin/login': 'admin/login/index.html',
  '/admin/app.js': 'admin/app.js',
  '/admin/style.css': 'admin/style.css'
};

const root = fileURLToPath(new URL('../', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const port = Number(process.env.PORT || 3000);
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${port}`);
    if (url.pathname.startsWith('/api/')) {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const request = new Request(url, { method: req.method, headers: req.headers,
        ...(req.method !== 'GET' && req.method !== 'HEAD' ? { body: Buffer.concat(chunks) } : {}) });
      const cleanPath = url.pathname.replace(/\/$/, '');
      const adminHandler = adminApi[cleanPath];
      const response = adminHandler ? await adminHandler(request) : await handle(request);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
      const mwResponse = await middleware(new Request(url, { method: req.method, headers: req.headers }));
      if (mwResponse && mwResponse.status >= 300 && mwResponse.status < 400) {
        res.writeHead(mwResponse.status, Object.fromEntries(mwResponse.headers));
        res.end();
        return;
      }
      const cleanAdmin = url.pathname.replace(/\/+$/, '');
      const adminFile = adminFiles[cleanAdmin];
      if (!adminFile) throw new Error('not found');
      res.writeHead(200, { 'Content-Type': types[extname(adminFile)] });
      res.end(await readFile(resolve(root, adminFile)));
      return;
    }
    const path = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    if (!/^\/(index\.html$|(?:css|js|image|view|yeu)\/)/.test(path)) throw new Error('not found');
    const file = resolve(root, '.' + path);
    if (!file.startsWith(resolve(root) + sep) || !types[extname(file)]) throw new Error('not found');
    res.writeHead(200, { 'Content-Type': types[extname(file)] });
    res.end(await readFile(file));
  } catch {
    if (!res.headersSent) res.writeHead(404);
    res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`Portfolio: http://localhost:${port}`));
