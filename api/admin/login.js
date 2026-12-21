import bcrypt from 'bcryptjs';
import { database } from '../../lib/db.js';
import { buildAdminSessionCookie, signAdminToken } from '../../lib/admin-auth.js';

const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

export async function login(request) {
  if (request.method !== 'POST') {
    return json({ error: 'Phương thức không phù hợp.' }, 405);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Dữ liệu không hợp lệ.' }, 400);
  }
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!username || !password || username.length > 50 || password.length > 256) {
    return json({ error: 'Vui lòng nhập đầy đủ tài khoản và mật khẩu.' }, 400);
  }
  try {
    const sql = database();
    const rows = await sql`
      SELECT id, username, password_hash
      FROM admins
      WHERE username = ${username}
      LIMIT 1
    `;
    const admin = rows[0];
    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
      return json({ error: 'Tài khoản hoặc mật khẩu không đúng.' }, 401);
    }
    const token = await signAdminToken({ sub: String(admin.id), username: admin.username });
    return json(
      { ok: true, username: admin.username },
      200,
      { 'Set-Cookie': buildAdminSessionCookie(token) }
    );
  } catch (error) {
    console.error('Admin login failed:', error.message);
    return json({ error: 'Không thể xác thực lúc này.' }, 503);
  }
}

export default { fetch: login };
