// The browser-tab icon, from Settings → General → FavIcon in the admin.
//
// Set here, in the page as it is sent, and not only by the browser once the
// store has loaded: many browsers keep the first icon a page names. When the
// admin has none, or does not answer in time, the page keeps its own files
// (shared/icons).

/** How long a page waits for the admin's answer before keeping its own icon. */
const WAIT = 1500;

/** The favicon saved in the admin, or null. */
export async function loadIcon(base, cc) {
  const res = await fetch(`${base}/public/${cc}/store`, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(WAIT),
    // One answer a minute serves every page view
    cf: { cacheTtl: 60, cacheEverything: true },
  });
  if (!res.ok) return null;
  const icon = (await res.json()).data?.favicon;
  return /^https:\/\//.test(icon ?? '') ? icon : null;
}

/** Points a page's icon links at `icon`: the first one stays, its other sizes go. */
export function iconLinks(icon) {
  let done = false;
  return {
    icon(el) {
      if (done) return el.remove();
      done = true;
      el.setAttribute('href', icon);
      // They describe the file that was there
      el.removeAttribute('sizes');
      el.removeAttribute('type');
    },
    // iOS draws no SVG on the home screen, so then its own picture stays
    touch(el) {
      if (!/\.svg(\?|$)/i.test(icon)) el.setAttribute('href', icon);
    },
  };
}

/** The page with the admin's icon in place of its own. */
export function withIcon(res, icon) {
  if (typeof HTMLRewriter === 'undefined' || !icon) return res;
  const links = iconLinks(icon);
  const out = new HTMLRewriter()
    .on('link[rel="icon"]', { element: links.icon })
    .on('link[rel="apple-touch-icon"]', { element: links.touch })
    .transform(res);
  // The file's own tag would call yesterday's icon unchanged
  const page = new Response(out.body, out);
  page.headers.delete('etag');
  return page;
}
