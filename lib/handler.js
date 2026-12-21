import { database } from './db.js';
import { findAnswer, normalize } from './search.js';

const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (message, status) => json({ error: message }, status);

export function validateContact(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!name || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message || message.length > 4000) return null;
  return { name, email, message };
}

async function readBody(request) {
  if (!request.headers.get('content-type')?.includes('application/json')) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 20000) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return null; }
}

export async function handle(request) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, '');
  const methods = { '/api/portfolio': 'GET', '/api/project': 'GET', '/api/chat': 'POST', '/api/contact': 'POST' };
  if (!Object.hasOwn(methods, path)) return fail('Không tìm thấy API.', 404);
  if (request.method !== methods[path]) return json({ error: 'Phương thức không phù hợp.' }, 405);
  try {
    if (path === '/api/contact') {
      const contact = validateContact(await readBody(request));
      if (!contact) return fail('Vui lòng kiểm tra tên, email và nội dung.', 400);
      const sql = database();
      await sql`INSERT INTO contact_messages (name, email, message) VALUES (${contact.name}, ${contact.email}, ${contact.message})`;
      return json({ ok: true }, 201);
    }
    if (path === '/api/chat') {
      const body = await readBody(request);
      const question = typeof body?.question === 'string' ? body.question.trim() : '';
      if (!question || question.length > 500) return fail('Câu hỏi cần từ 1 đến 500 ký tự.', 400);
      const greeting = /^(hi|hello|hey|xin chao|chao|alo)$/.test(normalize(question));
      if (greeting) return json({ answer: 'Xin chào! Bạn muốn tìm hiểu gì về Đức Toàn?', follow: ['Có những dự án nào?', 'Kỹ năng của Toàn'] });
      const sql = database();
      const entries = await sql`SELECT keywords, answer, follow FROM faq ORDER BY id`;
      const match = findAnswer(question, entries);
      return json(match ? { answer: match.answer, follow: match.follow } : {
        answer: 'Mình chưa có thông tin về câu hỏi này. Bạn có thể hỏi về dự án, kỹ năng hoặc liên hệ.',
        follow: ['Giới thiệu về Toàn', 'Có những dự án nào?', 'Liên hệ thế nào?']
      });
    }
    const sql = database();
    if (path === '/api/project') {
      const slug = url.searchParams.get('slug') ?? '';
      const rows = await sql`SELECT slug, title, category, description, tags, image, status FROM projects WHERE slug = ${slug}`;
      return rows.length ? json(rows[0]) : fail('Không tìm thấy dự án.', 404);
    }
    const [projects, skills, journey] = await Promise.all([
      sql`SELECT slug, title, category, description, tags, image, status FROM projects ORDER BY sort_order, slug`,
      sql`SELECT name, description, level, label FROM skills ORDER BY sort_order, name`,
      sql`SELECT period, title, description FROM journey ORDER BY sort_order, id`
    ]);
    return json({ projects, skills, journey });
  } catch (error) {
    console.error('Portfolio API failed:', error.message);
    return fail('Dịch vụ dữ liệu tạm thời chưa sẵn sàng.', 503);
  }
}
