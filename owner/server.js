import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { database } from '../lib/db.js';
import { normalize } from '../lib/search.js';

const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']]
]);
const json = (res, status, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
};
async function body(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk.toString();
    if (text.length > 20000) throw new Error('Dữ liệu quá dài.');
  }
  return JSON.parse(text);
}
function projectInput(data) {
  const clean = (key, max) => typeof data[key] === 'string' ? data[key].trim().slice(0, max) : '';
  const title = clean('title', 120), category = clean('category', 80), description = clean('description', 2000);
  const status = clean('status', 80), image = clean('image', 500) || '/image/project.jpg';
  const tags = clean('tags', 300).split(',').map(t => t.trim()).filter(Boolean).slice(0, 12);
  const slug = clean('slug', 150) || `${normalize(title).replace(/ /g, '-').slice(0, 100)}-${randomUUID().slice(0, 8)}`;
  if (!title || !category || !description || !status || !/^\/[\w./-]+$/.test(image)) return null;
  return { slug, title, category, description, status, image, tags };
}

const port = Number(process.env.OWNER_PORT || 3100);
createServer(async (req, res) => {
  const path = new URL(req.url, `http://localhost:${port}`).pathname;
  try {
    if (req.method === 'GET' && files.has(path)) {
      const [file, type] = files.get(path);
      const content = await readFile(new URL(file, import.meta.url));
      res.writeHead(200, { 'Content-Type': type }); res.end(content); return;
    }
    if (path === '/data' && req.method === 'GET') {
      const sql = database();
      const [views, projects, messages] = await Promise.all([
        sql`SELECT day::text, views FROM page_views WHERE day >= (now() AT TIME ZONE 'UTC')::date - 29 ORDER BY day`,
        sql`SELECT slug, title, category, description, tags, image, status FROM projects ORDER BY sort_order, slug`,
        sql`SELECT id::text, name, email, message, created_at, read_at FROM contact_messages ORDER BY created_at DESC LIMIT 200`
      ]);
      return json(res, 200, { views, projects, messages });
    }
    if (path === '/project' && req.method === 'POST') {
      const p = projectInput(await body(req));
      if (!p) return json(res, 400, { error: 'Kiểm tra thông tin dự án.' });
      const sql = database();
      await sql`INSERT INTO projects (slug, title, category, description, tags, image, status, sort_order)
        VALUES (${p.slug}, ${p.title}, ${p.category}, ${p.description}, ${p.tags}, ${p.image}, ${p.status}, 100)
        ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category,
        description = EXCLUDED.description, tags = EXCLUDED.tags, image = EXCLUDED.image, status = EXCLUDED.status`;
      return json(res, 200, { ok: true });
    }
    if (path === '/read' && req.method === 'POST') {
      const { id } = await body(req);
      if (!/^\d+$/.test(String(id))) return json(res, 400, { error: 'Mã thư không hợp lệ.' });
      const sql = database();
      await sql`UPDATE contact_messages SET read_at = now() WHERE id = ${id}`;
      return json(res, 200, { ok: true });
    }
    json(res, 404, { error: 'Không tìm thấy.' });
  } catch {
    json(res, 503, { error: 'Không tải được dữ liệu. Kiểm tra DATABASE_URL và việc khởi tạo bảng.' });
  }
}).listen(port, '127.0.0.1', () => console.log(`Trang quản trị: http://localhost:${port}`));
