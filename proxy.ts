import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Routes that don't require any auth
const PUBLIC_ROUTES = [
  '/client/login',
  '/client/register',
  '/login',           // admin login
  '/register',        // admin registration
  '/setup',           // first-run admin setup (self-locks after first admin created)
];

const CLIENT_ALLOWED_ROUTES = ['/client/chat', '/client/history', '/client/inbox'];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublicRoute = PUBLIC_ROUTES.some(r => pathname === r || pathname.startsWith(r + '/'));

  // Static assets & API routes — skip
  if (pathname.startsWith('/api') || pathname.startsWith('/_next')) {
    return NextResponse.next();
  }

  const response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll()             { return request.cookies.getAll(); },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  // ── Not logged in ──────────────────────────────────────────────
  if (!user) {
    if (isPublicRoute) return response;

    const url = request.nextUrl.clone();
    // Client portal → client login
    if (pathname.startsWith('/client')) {
      url.pathname = '/client/login';
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }
    // Admin portal → admin login
    url.pathname = '/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  // ── Logged in: get role ────────────────────────────────────────
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  const role = profile?.role ?? 'client';
  const isAdmin = role === 'admin';

  // Logged users should not stay on auth/setup pages
  if (isPublicRoute) {
    const url = request.nextUrl.clone();
    url.pathname = isAdmin ? '/admin/users' : '/client/chat';
    return NextResponse.redirect(url);
  }

  // Explicit assistant route gate (admin only)
  if (pathname.startsWith('/admin/assistant') && !isAdmin) {
    const url = request.nextUrl.clone();
    url.pathname = '/client/chat';
    return NextResponse.redirect(url);
  }

  // ── Any non-admin user is treated as client (legacy roles included) ──
  if (!isAdmin) {
    const isAllowedClientRoute = CLIENT_ALLOWED_ROUTES.some(
      route => pathname === route || pathname.startsWith(route + '/')
    );

    if (!isAllowedClientRoute) {
      const url = request.nextUrl.clone();
      url.pathname = '/client/chat';
      return NextResponse.redirect(url);
    }
  }

  // ── Admin accessing /client routes → allow (admins can preview) ─
  // No restriction needed

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};