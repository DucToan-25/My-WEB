import { database } from './db.js';
import { findAnswer, normalize } from './search.js';
import { modelAnswer, notifyContact } from './integrations.js';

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
  const methods = { '/api/portfolio': 'GET', '/api/project': 'GET', '/api/chat': 'POST', '/api/contact': 'POST', '/api/visit': 'POST' };
  if (!Object.hasOwn(methods, path)) return fail('Không tìm thấy API.', 404);
  if (request.method !== methods[path]) return json({ error: 'Phương thức không phù hợp.' }, 405);
  try {
    if (path === '/api/visit') {
      const sql = database();
      await sql`INSERT INTO page_views (day, views) VALUES ((now() AT TIME ZONE 'UTC')::date, 1)
        ON CONFLICT (day) DO UPDATE SET views = page_views.views + 1`;
      return json({ ok: true }, 201);
    }
    if (path === '/api/contact') {
      const contact = validateContact(await readBody(request));
      if (!contact) return fail('Vui lòng kiểm tra tên, email và nội dung.', 400);
      const sql = database();
      await sql`INSERT INTO contact_messages (name, email, message) VALUES (${contact.name}, ${contact.email}, ${contact.message})`;
      await notifyContact(contact);
      return json({ ok: true }, 201);
    }
    if (path === '/api/chat') {
      const body = await readBody(request);
      const question = typeof body?.question === 'string' ? body.question.trim() : '';
      if (!question || question.length > 500) return fail('Câu hỏi cần từ 1 đến 500 ký tự.', 400);
      if (process.env.GEMINI_API_KEY) {
        const sql = database();
        const configured = Number(process.env.AI_DAILY_LIMIT || 100);
        const limit = Number.isInteger(configured) ? Math.max(1, Math.min(configured, 10000)) : 100;
        const usage = await sql`INSERT INTO ai_usage (day, calls) VALUES ((now() AT TIME ZONE 'UTC')::date, 1)
          ON CONFLICT (day) DO UPDATE SET calls = ai_usage.calls + 1 WHERE ai_usage.calls < ${limit} RETURNING calls`;
        if (usage.length) {
        const [projects, skills, journey, faq] = await Promise.all([
          sql`SELECT title, category, description, tags, status FROM projects ORDER BY sort_order`,
          sql`SELECT name, description FROM skills ORDER BY sort_order`,
          sql`SELECT period, title, description FROM journey ORDER BY sort_order`,
          sql`SELECT keywords, answer FROM faq ORDER BY id`
        ]);
        const answer = await modelAnswer(question, { projects, skills, journey, faq });
        if (answer) return json({ answer, mode: 'ai', follow: ['Có những dự án nào?', 'Kỹ năng của Toàn'] });
        }
      }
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
