// The Torta storefront at https://orderbase.mitchdesigns.com/torta-store/.
//
// The repository's static files, and under /torta-store/api/* a proxy to the
// Orderbase prototype API (api.mjs), so the browser only ever talks to its
// own origin and the storefront key never reaches it. The zone sends every
// other path on orderbase.mitchdesigns.com to mitchdesigns.com; this worker
// answers for /torta-store* alone (wrangler.jsonc `routes`).
//
// The files are uploaded from the repository root as they are, so the URL
// prefix is stripped here before asking the assets binding. `html_handling:
// "none"` stops the binding from redirecting `x/index.html` to `x/` itself:
// it would redirect to the stripped path, which is not on this route.

import { proxy } from './api.mjs';
import { loadIcon, withIcon } from './icon.mjs';
import { bridge, feed, headFor, loadHead, productId, redirectFor, withHead } from './seo.mjs';

const PREFIX = '/torta-store';

// Torta is a demo store and must never be indexed. The host's own robots.txt
// is mitchdesigns.com's (the zone redirects it), so the ban is a header on
// every response, redirects and 404s included.
const ROBOTS = 'noindex, nofollow, noarchive';

/** @param {Request} request @param {{ ASSETS: { fetch: typeof fetch }, API_BASE?: string, API_COUNTRY?: string, STOREFRONT_API_KEY?: string }} env */
export async function handle(request, env) {
  const res = await serve(request, env);
  const out = new Response(res.body, res);
  out.headers.set('x-robots-tag', ROBOTS);
  return out;
}

/** @param {Request} request @param {{ ASSETS: { fetch: typeof fetch }, API_BASE?: string, API_COUNTRY?: string, STOREFRONT_API_KEY?: string }} env */
async function serve(request, env) {
  const url = new URL(request.url);
  const { pathname } = url;

  // The site links relatively (`standard/index.html`, `../shared/x.css`), so
  // a page must sit under a URL ending in a slash or every link resolves one
  // level too high.
  if (pathname === PREFIX) return redirect(url, `${PREFIX}/`);
  if (!pathname.startsWith(`${PREFIX}/`)) return notFound();

  let path = pathname.slice(PREFIX.length);

  if (path === '/api' || path.startsWith('/api/')) {
    return proxy(request, env, path.slice('/api'.length), url.search);
  }

  if (path === '/robots.txt') {
    return new Response('User-agent: *\nDisallow: /\n', {
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }

  const base = (env.API_BASE ?? '').replace(/\/+$/, '');
  const cc = env.API_COUNTRY ?? 'eg';

  // Sitemaps and llms.txt, from the admin as they are
  const fed = base && feed(path, cc);
  if (fed) {
    const res = await fetch(`${base}${fed}${path.startsWith('/llms') ? `?locale=${url.searchParams.get('locale') === 'ar' ? 'ar' : 'en'}` : ''}`);
    return new Response(res.body, { status: res.status, headers: { 'content-type': res.headers.get('content-type') || 'text/plain; charset=utf-8', 'cache-control': res.headers.get('cache-control') || 'public, max-age=300' } });
  }
  // The admin's own addresses (/eg-en/products/x) open the page that shows them
  let page = bridge(path, cc);
  if (page) {
    const slug = /product\.html\?id=([^&]+)/.exec(page);
    if (slug && base) page = page.replace(slug[1], encodeURIComponent(await productId(base, cc, decodeURIComponent(slug[1]))));
    return Response.redirect(`${url.origin}${PREFIX}${page}`, 302);
  }

  // `standard` → `standard/`, for the same relative-link reason as the root.
  const last = path.slice(path.lastIndexOf('/') + 1);
  if (last && !last.includes('.')) return redirect(url, `${pathname}/`);
  if (path.endsWith('/')) path += 'index.html';

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', {
      status: 405,
      headers: { allow: 'GET, HEAD' },
    });
  }

  const asset = await env.ASSETS.fetch(
    new Request(new URL(path, url.origin), { method: request.method }),
  );
  if (asset.status === 404) {
    // Ask the admin's redirects before saying the page does not exist
    const moved = base && (await redirectFor(base, cc, path, url.origin, PREFIX).catch(() => null));
    return moved || notFound();
  }
  if (!base || request.method !== 'GET' || !path.endsWith('.html')) return asset;
  const want = headFor(path, url.searchParams);
  const lang = url.searchParams.get('lang') === 'ar' ? 'ar' : 'en';
  const [got, icon] = await Promise.all([
    want ? loadHead(base, cc, want, lang).catch(() => null) : null,
    loadIcon(base, cc).catch(() => null),
  ]);
  return withIcon(withHead(asset, got), icon);
}

/** 301 to another path on this host, query kept. */
function redirect(url, pathname) {
  const to = new URL(url);
  to.pathname = pathname;
  return Response.redirect(to.toString(), 301);
}

function notFound() {
  return new Response('Not found', {
    status: 404,
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
}
