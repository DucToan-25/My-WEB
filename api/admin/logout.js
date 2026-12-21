import { buildAdminLogoutCookie } from '../../lib/admin-auth.js';

export async function logout(request) {
  if (request.method !== 'POST') {
    return Response.json(
      { error: 'Phương thức không phù hợp.' },
      { status: 405, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  return Response.json(
    { ok: true },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'Set-Cookie': buildAdminLogoutCookie()
      }
    }
  );
}

export default { fetch: logout };
