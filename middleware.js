import { getAdminSession } from './lib/admin-auth.js';

export const config = {
  matcher: ['/admin', '/admin/:path*']
};

export default async function middleware(request) {
  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, '') || '/';
  if (pathname === '/admin/login') {
    return new Response(null, { headers: { 'x-middleware-next': '1' } });
  }
  const session = await getAdminSession(request);
  if (!session) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: new URL('/admin/login', request.url).toString(),
        'Cache-Control': 'no-store'
      }
    });
  }
  return new Response(null, { headers: { 'x-middleware-next': '1' } });
}
