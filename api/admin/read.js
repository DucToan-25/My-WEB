import { database } from '../../lib/db.js';
import { getAdminSession } from '../../lib/admin-auth.js';

const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function markRead(request) {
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
  const id = body?.id;
  if (!/^\d+$/.test(String(id))) {
    return json({ error: 'Mã thư không hợp lệ.' }, 400);
  }
  try {
    const sql = database();
    await sql`UPDATE contact_messages SET read_at = now() WHERE id = ${id}`;
    return json({ ok: true });
  } catch (error) {
    console.error('Admin mark read failed:', error.message);
    return json({ error: 'Không cập nhật được trạng thái thư.' }, 503);
  }
}

export default { fetch: markRead };
