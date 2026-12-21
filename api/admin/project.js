import { randomUUID } from 'node:crypto';
import { database } from '../../lib/db.js';
import { normalize } from '../../lib/search.js';
import { getAdminSession } from '../../lib/admin-auth.js';

const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

function projectInput(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const clean = (key, max) => typeof data[key] === 'string' ? data[key].trim().slice(0, max) : '';
  const title = clean('title', 120);
  const category = clean('category', 80);
  const description = clean('description', 2000);
  const status = clean('status', 80);
  const image = clean('image', 500) || '/image/project.jpg';
  const tags = clean('tags', 300).split(',').map(t => t.trim()).filter(Boolean).slice(0, 12);
  const slug = clean('slug', 150) || `${normalize(title).replace(/ /g, '-').slice(0, 100)}-${randomUUID().slice(0, 8)}`;
  if (!title || !category || !description || !status || !/^\/[\w./-]+$/.test(image)) return null;
  return { slug, title, category, description, status, image, tags };
}

export async function saveProject(request) {
  if (request.method !== 'POST') {
    return json({ error: 'Phương thức không phù hợp.' }, 405);
  }
  const session = await getAdminSession(request);
  if (!session) {
    return json({ error: 'Chưa đăng nhập hoặc phiên đã hết hạn.' }, 401);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Dữ liệu không hợp lệ.' }, 400);
  }
  const p = projectInput(body);
  if (!p) {
    return json({ error: 'Kiểm tra thông tin dự án.' }, 400);
  }
  try {
    const sql = database();
    await sql`INSERT INTO projects (slug, title, category, description, tags, image, status, sort_order)
      VALUES (${p.slug}, ${p.title}, ${p.category}, ${p.description}, ${p.tags}, ${p.image}, ${p.status}, 100)
      ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, category = EXCLUDED.category,
      description = EXCLUDED.description, tags = EXCLUDED.tags, image = EXCLUDED.image, status = EXCLUDED.status`;
    return json({ ok: true });
  } catch (error) {
    console.error('Admin save project failed:', error.message);
    return json({ error: 'Không lưu được dự án.' }, 503);
  }
}

export default { fetch: saveProject };
