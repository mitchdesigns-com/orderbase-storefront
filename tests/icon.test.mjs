// node --test tests/
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { handle } from '../worker/handler.mjs';
import { iconLinks, loadIcon } from '../worker/icon.mjs';

const real = globalThis.fetch;
afterEach(() => { globalThis.fetch = real; });
const answer = (body, status = 200) => { globalThis.fetch = async () => new Response(JSON.stringify(body), { status }); };

/** A <link> as HTMLRewriter hands it over. */
function link(attrs) {
  return {
    attrs: { ...attrs }, gone: false,
    setAttribute(k, v) { this.attrs[k] = v; },
    removeAttribute(k) { delete this.attrs[k]; },
    remove() { this.gone = true; },
  };
}

test('the first icon link becomes the admin\'s, and the old sizes go', () => {
  const links = iconLinks('https://api/x.png');
  const svg = link({ rel: 'icon', href: '../shared/icons/favicon.svg', type: 'image/svg+xml' });
  const png = link({ rel: 'icon', href: '../shared/icons/favicon-32.png', sizes: '32x32' });
  links.icon(svg); links.icon(png);
  assert.deepEqual(svg.attrs, { rel: 'icon', href: 'https://api/x.png' });
  assert.equal(svg.gone, false);
  assert.equal(png.gone, true);
});

test('the phone home-screen icon follows, except to an SVG iOS cannot draw', () => {
  const a = link({ href: 'own.png' }), b = link({ href: 'own.png' });
  iconLinks('https://api/x.png').touch(a);
  iconLinks('https://api/x.svg').touch(b);
  assert.equal(a.attrs.href, 'https://api/x.png');
  assert.equal(b.attrs.href, 'own.png');
});

test('no icon when the admin has none, fails, or names something that is not a web address', async () => {
  answer({ data: { favicon: 'https://api/x.png' } });
  assert.equal(await loadIcon('https://api', 'eg'), 'https://api/x.png');
  for (const favicon of [null, '', 'javascript:alert(1)']) {
    answer({ data: { favicon } });
    assert.equal(await loadIcon('https://api', 'eg'), null);
  }
  answer({}, 500);
  assert.equal(await loadIcon('https://api', 'eg'), null);
});

test('a page still opens when the admin does not answer', async () => {
  globalThis.fetch = async () => { throw new Error('down'); };
  const env = { API_BASE: 'https://api', ASSETS: { fetch: async () => new Response('page') } };
  const res = await handle(new Request('https://orderbase.mitchdesigns.com/torta-store/standard/cart.html'), env);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'page');
});
