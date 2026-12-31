import { NextRequest, NextResponse } from 'next/server';

// The Render deployment only serves community routes. The main site stays on Pages.
export function proxy(req: NextRequest) {
  if (!process.env.RENDER && process.env.HOSPITAL_HOSTED !== 'true') return NextResponse.next();
  const path = req.nextUrl.pathname;
  const open = process.env.HOSPITAL_OPEN === 'true';
  if (!open && !process.env.HOSPITAL_DATABASE_URL && !/^\/api\/health\/?$/.test(path))
    return new NextResponse('山甲医生服务尚未开放。', {
      status: 503,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex',
      },
    });
  if (/^\/en(?:\/|$)/.test(path)) {
    return NextResponse.redirect('https://www.shanjialab.com' + path + req.nextUrl.search);
  }
  const api = /^\/api\/(?:health|community|hospital|hospital-example)\/?$/.test(path);
  const common = /^\/hospital\/(?:review|terms)\/?$/.test(path);
  const asset =
    /^\/(?:_next\/static\/|hospital\/media\/|assets\/(?:shanjia-logo|pangolin-|vincent-wechat)|favicon|hospital-example\.html)/.test(
      path,
    );
  const community =
    /^\/(?:doctors|hospital(?:\/(?:join|profile|compose|drafts|submit|tool|tools\/[a-z0-9-]+))?)\/?$/.test(
      path,
    );
  if (!api && !common && !asset && !(open && community)) {
    if (/^\/(?:en\/)?(?:about|blog|evaluations|pharma)(?:\/|$)/.test(path) || path === '/' || community)
      return NextResponse.redirect('https://www.shanjialab.com' + (community ? '/doctors/' : path + req.nextUrl.search));
    return new NextResponse(null, { status: 404 });
  }
  const res = NextResponse.next();
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  res.headers.set('Content-Security-Policy', "frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
  res.headers.set('Referrer-Policy', 'no-referrer');
  res.headers.set('X-Content-Type-Options', 'nosniff');
  return res;
}
