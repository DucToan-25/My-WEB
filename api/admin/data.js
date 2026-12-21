import { database } from '../../lib/db.js';
import { getAdminSession } from '../../lib/admin-auth.js';

const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function getData(request) {
  if (request.method !== 'GET') {
    return json({ error: 'Phương thức không phù hợp.' }, 405);
  }
  const session = await getAdminSession(request);
  if (!session) {
    return json({ error: 'Chưa đăng nhập hoặc phiên đã hết hạn.' }, 401);
  }
  try {
    const sql = database();
    const [views, projects, messages] = await Promise.all([
      sql`SELECT day::text, views FROM page_views WHERE day >= (now() AT TIME ZONE 'UTC')::date - 29 ORDER BY day`,
      sql`SELECT slug, title, category, description, tags, image, status FROM projects ORDER BY sort_order, slug`,
      sql`SELECT id::text, name, email, message, created_at, read_at FROM contact_messages ORDER BY created_at DESC LIMIT 200`
    ]);
    return json({ views, projects, messages });
  } catch (error) {
    console.error('Admin data failed:', error.message);
    return json({ error: 'Không tải được dữ liệu. Kiểm tra DATABASE_URL và việc khởi tạo bảng.' }, 503);
  }
}

export default { fetch: getData };
