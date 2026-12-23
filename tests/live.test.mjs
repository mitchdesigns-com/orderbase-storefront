// node --test tests/
// shared/torta-live.js: the admin's answers become the TortaData the designs read.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../shared/torta-live.js', import.meta.url), 'utf8');
const RECIPES = readFileSync(new URL('../shared/torta-recipes.js', import.meta.url), 'utf8');

const API = {
  'public/store': {
    data: {
      name: 'Torta', tagLine: 'Baked every morning', currency: 'EGP',
      delivery: { fee: 60, freeAbove: 1500 },
      announcement: { text: '10% off with TORTA10', couponCode: 'TORTA10' },
      contacts: { phone: '19000' },
    },
  },
  'public/categories': { data: [{ id: 1, slug: 'cakes', name: 'Cakes', description: 'Whole cakes', image: 'https://m/c.jpg', subcategories: [{ name: 'Classic' }] }] },
  'public/products?perPage=100': {
    data: [
      {
        id: 44, sku: 'TORTA-C02', slug: 'red-velvet', name: 'Red velvet', price: 450, oldPrice: null,
        category: { slug: 'cakes' }, subcategory: { name: 'Classic' }, inStock: false, flashSaleId: 9,
        image: 'https://m/rv.jpg', cutout: '', rating: null, reviewCount: 0,
        sizes: [{ id: 7, label: 'Small', price: 450 }, { id: 8, label: 'Large', price: 900 }],
      },
    ],
  },
  'public/branches': {
    data: [{ id: 3, name: 'Zamalek', city: 'Cairo', area: 'Zamalek', address: '26th of July St', weeklyHours: null, pickup: true, delivery: false, openNow: true }],
  },
  'public/banners': { data: [{ spot: 'hero_slider', banners: [{ image: 'https://m/hero-1.jpg', title: 'Cakes', link: { type: 'category', value: 'cakes' } }] }] },
  'public/flash-sale': { data: null },
};

function load(responses = API, token = null, pathname = '/torta-store/standard/index.html', search = '', saved = {}) {
  const store = new Map([...(token ? [['ob-torta-token', token]] : []), ...Object.entries(saved)]);
  const reloads = [];
  const calls = [];
  const document = {
    currentScript: { src: 'https://shop.test/torta-store/standard/../shared/torta-live.js' },
    readyState: 'complete',
    documentElement: { classList: { add() {}, remove() {} } },
    body: null,
    head: { appendChild() {} },
    createElement: () => ({}),
    addEventListener() {},
    querySelector: () => null,
  };
  const window = {
    TortaData: {
      PRODUCTS: [{ id: 'c02', tone: 'rose', art: { kind: 'cake' }, layers: ['sponge'] }],
      CATEGORIES: [{ slug: 'cakes', tone: 'pink', tint: '#fee' }],
      BANNERS: [{ src: 'img/hero-1.jpg', tone: 'dark', alt: 'A cake' }],
    },
  };
  const ctx = {
    window, document, location: { href: 'https://shop.test' + pathname + search, pathname, search, reload: () => reloads.push(1) },
    URL, URLSearchParams, JSON, Promise, Date, Math, RegExp, String, setTimeout, clearTimeout, console,
    matchMedia: () => ({ matches: false }),
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) },
    sessionStorage: { getItem: () => '{}', setItem() {} },
    DOMParser: class { parseFromString(h) { return { body: { textContent: String(h).replace(/<[^>]+>/g, ' ') } }; } },
    fetch: async (url, init) => {
      const path = url.replace('https://shop.test/torta-store/api/', '');
      calls.push({ path, init });
      if (!(path in responses)) return { ok: false, status: 404, json: async () => ({ message: 'Not found' }) };
      const r = responses[path];
      if (r instanceof Error) return Promise.reject(r);
      if (r.status) return { ok: false, status: r.status, json: async () => ({ message: 'Refused' }) };
      return { ok: true, status: 200, json: async () => r };
    },
  };
  vm.runInNewContext(SRC, ctx);
  return { ctx, window, calls, store, reloads, ready: new Promise((res) => window.TortaLive.ready(res)) };
}

test('a product keeps its design art and takes the admin\'s facts, keyed by the SKU\'s tail', async () => {
  const { window, ready } = load();
  await ready;
  const [p] = window.TortaData.PRODUCTS;
  assert.equal(p.id, 'c02');
  assert.equal(p.apiId, 44);
  assert.equal(p.price, 450);
  assert.equal(p.soldOut, true);
  assert.equal(p.flash, true);
  assert.deepEqual(p.art, { kind: 'cake' });
  assert.deepEqual([...p.sizes], ['Small', 'Large']);
  assert.deepEqual([...p.sizeX], [1, 2]);
  assert.deepEqual([...p.sizeIds], [7, 8]);
});

test('the store, categories, branches and banners are the admin\'s', async () => {
  const { window, ready } = load();
  await ready;
  const D = window.TortaData;
  assert.equal(D.CONFIG.deliveryFee, 60);
  assert.equal(D.CONFIG.freeShippingAt, 1500);
  assert.match(D.CONFIG.announcement, /<b>TORTA10<\/b>/);
  assert.equal(D.CATEGORIES[0].tone, 'pink');
  assert.equal(D.CATEGORIES[0].line, 'Whole cakes');
  assert.equal(D.BRANCHES.Cairo.Zamalek[0].id, 3);
  assert.equal(D.BRANCHES.Cairo.Zamalek[0].pickup, true);
  assert.equal(D.BANNERS[0].link, 'shop.html?cat=cakes');
  assert.equal(D.BANNERS[0].tone, 'dark');
});

test('a shop that cannot be reached never starts the page', async () => {
  const { window } = load({ ...API, 'public/store': new Error('offline') });
  let started = false;
  window.TortaLive.ready(() => { started = true; });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(started, false);
});

test('a token the API refuses leaves a signed-out visitor, not a broken page', async () => {
  const refused = { status: 401 };
  const shop = ['me', 'me/addresses', 'me/favourites', 'me/wallet', 'me/points', 'me/vouchers', 'me/orders?page=1'];
  const { window, ready } = load({ ...API, ...Object.fromEntries(shop.map((p) => ['shop/' + p, refused])) }, 'expired');
  await ready;
  assert.equal(window.TortaLive.signedIn(), false);
});

test('an admin order reads as the account pages expect', async () => {
  const { window, ready } = load();
  await ready;
  const v = window.TortaLive.orderView({
    id: 12, number: 'TRT-1012', statusLabel: 'Preparing', stage: 1, steps: ['Placed', 'Preparing', 'On the way', 'Delivered'],
    placedAt: '2026-12-17T10:00:00Z', paymentMethod: 'card', paymentStatus: 'paid', deliveryType: 'delivery',
    address: { street: '9 Road', area: 'Maadi', city: 'Cairo' }, subtotal: 900, shippingFee: 60, discount: 90, total: 870,
    items: [{ productId: 44, sku: 'TORTA-C02', quantity: 2, name: 'Red velvet', image: 'x', unitPrice: 450, total: 900 }],
  });
  assert.equal(v.id, 'TRT-1012');
  assert.equal(v.step, 1);
  assert.equal(v.payment, 'Card · paid');
  assert.equal(v.items[0][0], 'c02');
  assert.equal(v.totals.total, 870);
  assert.equal(v.ship, 'Delivery — 9 Road, Maadi, Cairo');
});

test('a box built keeps what it was made of on the account\'s order', async () => {
  const { window, ready } = load();
  await ready;
  const build = { builder: 'gift-box', name: { en: 'Gift Box · Box of 12' }, size: { name: { en: 'Box of 12' } }, lines: [{ name: { en: 'French macaron' }, amountText: '12 pieces', price: 300 }], ribbon: null, card: null, note: null, image: null };
  const v = window.TortaLive.orderView({ id: 13, stage: 0, items: [{ productId: 0, quantity: 1, name: 'Gift Box · Box of 12', unitPrice: 375, total: 375, build }] });
  assert.equal(v.items[0][3].build.lines[0].amountText, '12 pieces');
  assert.equal(v.items[0][3].unitPrice, 375);
  const plain = window.TortaLive.orderView({ id: 14, stage: 0, items: [{ productId: 44, sku: 'TORTA-C02', quantity: 1, name: 'Red velvet', unitPrice: 450, total: 450 }] });
  assert.equal(plain.items[0][3].build, null);
});

test('an order line carries its extras, each named once per unit as the cart tags them', async () => {
  const { window, ready } = load();
  await ready;
  const v = window.TortaLive.orderView({ id: 15, stage: 0, items: [
    { productId: 44, sku: 'TORTA-C02', quantity: 2, name: 'Red velvet', unitPrice: 455, total: 930,
      extras: [{ name: { en: 'Candle', ar: 'شمعة' }, quantity: 2, unitPrice: 5 }, { name: { en: 'Knife' }, quantity: 4, unitPrice: 5 }] },
    { productId: 44, sku: 'TORTA-C02', quantity: 1, name: 'Red velvet', unitPrice: 450, total: 450 },
  ] });
  assert.deepEqual(JSON.parse(JSON.stringify(v.items[0][3].x)), [{ n: 'Candle' }, { n: 'Knife x2' }]);
  assert.deepEqual(JSON.parse(JSON.stringify(v.items[1][3].x)), []);
});

test('a basket line carries the admin\'s product, size and cake message', async () => {
  const { window, ready } = load();
  await ready;
  const line = window.TortaLive.lineOf({ id: 'c02', qty: 2, v: 'Large · Message: Happy birthday' });
  assert.equal(line.productId, 44);
  assert.equal(line.variationId, 8);
  assert.equal(line.quantity, 2);
  assert.equal(line.note, 'Cake message: "Happy birthday"');
});

test('a sized product added without a size is sold in its first size', async () => {
  const { window, ready } = load();
  await ready;
  assert.equal(window.TortaLive.lineOf({ id: 'c02', qty: 1, v: '' }).variationId, 7);
});

test('a checkout line sends its extras, one each per unit, and pays with points when asked', async () => {
  const { window, ready } = load({
    ...API,
    loyalty: { data: { model: 'points_price', tiers: [] } },
    'loyalty/products': { data: [{ productId: 44, points: 900, variations: [{ variationId: 8, points: 1800 }] }] },
  });
  await ready;
  const L = window.TortaLive;
  const line = L.quoteLine({ id: 'c02', qty: 2, v: 'Large', x: [{ id: 4, n: 'Candles', p: 15 }], pts: true });
  assert.deepEqual(JSON.parse(JSON.stringify(line)), { productId: 44, variationId: 8, quantity: 2, extras: [{ extraId: 4, quantity: 1 }], payWith: 'points' });
  assert.equal(L.pointsOf({ apiId: 44, sizes: ['Small', 'Large'], sizeIds: [7, 8] }, 'Large'), 1800);
  // A size without a points price cannot be paid with points
  assert.equal(L.pointsOf({ apiId: 44, sizes: ['Small', 'Large'], sizeIds: [7, 8] }, 'Small'), 0);
});

test('bundles and gift-card designs are read with the catalogue; a failure only hides them', async () => {
  const { window, ready } = load({ ...API, 'public/bundles': { data: [{ id: 1, slug: 'trio', items: [{ id: 7, name: 'Tiramisu Jar (TORTA-J01-1)' }, { id: 8, name: 'Opera Slice' }] }] }, 'public/gift-cards': new Error('offline') });
  await ready;
  assert.equal(window.TortaData.BUNDLES.length, 1);
  assert.deepEqual(window.TortaData.BUNDLES[0].items.map((i) => i.name), ['Tiramisu Jar', 'Opera Slice']);
  assert.deepEqual(JSON.parse(JSON.stringify(window.TortaData.GIFT_CARDS)), []);
});

test('the logos, header menu and footer are the admin\'s, and nothing of the store\'s own stands in', async () => {
  const store = { data: { ...API['public/store'].data, logo: 'https://m/logo.svg', logoDark: null,
    menu: [{ label: 'Shop', url: 'shop.html', children: [{ label: 'Cakes', url: 'shop.html?cat=cakes' }] }, { label: '', url: 'x.html' }],
    footer: { about: 'A Cairo pâtisserie', logo: null, columns: [{ title: 'Help', links: [{ label: 'FAQs', url: 'faqs.html' }] }], social: [{ platform: 'instagram', url: 'https://instagram.com/t' }] } } };
  const { window, ready } = load({ ...API, 'public/store': store });
  await ready;
  const C = window.TortaData.CONFIG;
  assert.equal(C.logo, 'https://m/logo.svg');
  assert.equal(C.logoDark, null);
  assert.deepEqual(JSON.parse(JSON.stringify(C.menu)), [store.data.menu[0]]);
  assert.equal(C.footer.columns[0].links[0].url, 'faqs.html');
  // An admin with no menu set gets no menu, not the store's old fixed links
  const bare = load();
  await bare.ready;
  assert.deepEqual(JSON.parse(JSON.stringify(bare.window.TortaData.CONFIG.menu)), []);
  assert.equal(bare.window.TortaData.CONFIG.logo, null);
});

test('the popup is read with the catalogue; when it cannot be read there is none', async () => {
  const popup = { image: 'https://m/p.jpg', text: 'Gift boxes', link: 'shop.html?cat=gifts', startsAt: '2026-12-18 00:00:00', endsAt: '2027-01-17 23:59:59' };
  const one = load({ ...API, 'public/popups': { data: [popup] } });
  await one.ready;
  assert.equal(one.window.TortaData.POPUPS[0].link, 'shop.html?cat=gifts');
  const none = load({ ...API, 'public/popups': new Error('offline') });
  await none.ready;
  assert.equal(none.window.TortaData.POPUPS.length, 0);
});

test('the cake builder is linked only while it has something to build', async () => {
  const open = load({ ...API, 'public/custom-cake/options': { data: { leadTimeHours: 48, shapes: [{ id: 1 }], prices: [{ sizeId: 1, typeId: 1, heightId: 1, price: 800 }], styles: [{ image: 'https://m/s.png' }] } } });
  await open.ready;
  assert.equal(open.window.TortaData.CAKE.leadTimeHours, 48);
  assert.equal(open.window.TortaData.CAKE.image, 'https://m/s.png');
  const empty = load({ ...API, 'public/custom-cake/options': { data: { shapes: [], prices: [] } } });
  await empty.ready;
  assert.equal(empty.window.TortaData.CAKE, null);
  const down = load({ ...API, 'public/custom-cake/options': new Error('offline') });
  await down.ready;
  assert.equal(down.window.TortaData.CAKE, null);
});

test('only builders with sizes are offered; when the list cannot be read there are none', async () => {
  const some = load({ ...API, 'public/builders': { data: [{ key: 'gift-box', name: 'Gift Box', sizeCount: 3 }, { key: 'empty-tray', name: 'Empty', sizeCount: 0 }] } });
  await some.ready;
  assert.deepEqual(some.window.TortaData.BUILDERS.map((b) => b.key), ['gift-box']);
  const down = load({ ...API, 'public/builders': new Error('offline') });
  await down.ready;
  assert.equal(down.window.TortaData.BUILDERS.length, 0);
});

async function detailOf(description, more = {}) {
  const responses = { ...API, 'public/products/TORTA-C02': { data: { ...API['public/products?perPage=100'].data[0], description, ...more } } };
  const { window, ready } = load(responses, null, '/torta-store/standard/product.html', '?id=c02');
  await ready;
  return window.TortaData.PRODUCTS[0];
}

test('a product page keeps the description\'s headings, paragraphs and lists', async () => {
  const p = await detailOf('<p>Plain Kahk is the cookie.</p><h2>What\'s inside</h2><ul><li><strong>Ghee dough:</strong> flour and ghee.</li></ul><ol><li><em>One</em><br/>two</li></ol><h3>A</h3><h4>B</h4>');
  assert.equal(p.descHtml, '<p>Plain Kahk is the cookie.</p><h2>What\'s inside</h2><ul><li><strong>Ghee dough:</strong> flour and ghee.</li></ul><ol><li><em>One</em><br>two</li></ol><h3>A</h3><h4>B</h4>');
  assert.match(p.desc, /cookie\. +What's inside/);
});

test('the description keeps no other tag, no attribute and nothing a script could run', async () => {
  const p = await detailOf('<div class="x"><p style="color:red" onclick="steal()">Hi <a href="javascript:alert(1)">there</a></p></div>'
    + '<script>alert(1)</script><style>p{}</style><!-- note --><img src=x onerror=alert(1)><h1>Big</h1><iframe src="//evil"></iframe>'
    + '<p>&lt;script&gt; stays text</p><p>a <scr<script>ipt>b</p>');
  assert.equal(p.descHtml, '<p>Hi there</p>Big<p>&lt;script&gt; stays text</p><p>a &lt;scr</p>');
});

test('unclosed and stray tags in the description come out balanced', async () => {
  const p = await detailOf('<ul><li>One<li>Two</ul></strong><p>Open');
  assert.equal(p.descHtml, '<ul><li>One<li>Two</li></li></ul><p>Open</p>');
});

const plainJson = (x) => JSON.parse(JSON.stringify(x));

test('a product page has every photo, the main one first, and knows which AI made', async () => {
  const p = await detailOf('<p>x</p>', {
    gallery: ['https://m/k01.png', 'https://m/k01-tray.png', 'https://m/k01-box.png', 'https://m/k01-close.png'],
    aiImageUrls: ['https://m/k01-tray.png', 'https://m/k01-close.png'],
  });
  assert.deepEqual(plainJson(p.images), ['https://m/k01.png', 'https://m/k01-tray.png', 'https://m/k01-box.png', 'https://m/k01-close.png']);
  assert.deepEqual(plainJson(p.aiImages), ['https://m/k01-tray.png', 'https://m/k01-close.png']);
});

test('without a gallery the page still has its main photo, and none is called AI', async () => {
  const p = await detailOf('<p>x</p>');
  assert.deepEqual(plainJson(p.images), ['https://m/rv.jpg']);
  assert.deepEqual(plainJson(p.aiImages), []);
  assert.deepEqual(plainJson([p.benefits, p.howToStore, p.faqs, p.facts]), [[], [], [], []]);
});

test('benefits, storage bullets and the product\'s own FAQs come through in the admin\'s order', async () => {
  const p = await detailOf('<p>x</p>', {
    benefits: [{ title: 'Pure ghee', tagline: null, icon: 'https://m/heart.svg' }, { title: 'Hand-stamped', tagline: 'Each piece by hand', icon: null }, { title: '', tagline: 'no title' }],
    howToStore: ['Keep in its tin', '  ', 'Eat within 3 weeks'],
    faqs: [{ question: 'Can I freeze it?', answer: 'Up to a month.' }, { question: 'Rich?', answer: '<p>Yes <b onclick="x()">very</b></p><ul><li>One</li></ul>' }, { question: 'No answer', answer: '' }],
  });
  assert.deepEqual(plainJson(p.benefits), [{ title: 'Pure ghee', tagline: '', icon: 'https://m/heart.svg' }, { title: 'Hand-stamped', tagline: 'Each piece by hand', icon: '' }]);
  assert.deepEqual(plainJson(p.howToStore), ['Keep in its tin', 'Eat within 3 weeks']);
  assert.deepEqual(plainJson(p.faqs), [
    { question: 'Can I freeze it?', answerHtml: 'Up to a month.' },
    { question: 'Rich?', answerHtml: '<p>Yes very</p><ul><li>One</li></ul>' },
  ]);
});

test('facts are told by name and value, and never become a choice', async () => {
  const p = await detailOf('<p>x</p>', {
    options: [{ name: 'Size', values: [{ id: 11, label: 'Small' }] }],
    facts: [{ name: 'Flavour', values: [{ id: 21, label: 'Orange' }, { id: 22, label: 'Lemon' }] }, { name: 'Empty', values: [] }],
  });
  assert.deepEqual(plainJson(p.facts), [{ name: 'Flavour', values: ['Orange', 'Lemon'] }]);
  assert.deepEqual(plainJson(p.options).map((o) => o.name), ['Size']);
});

test('the admin’s payment methods and plugins overrule the store’s own switches', async () => {
  const store = { data: { ...API['public/store'].data, payments: [{ code: 'cod', name: 'Cash on delivery' }],
    plugins: { gifting: false, 'gift-cards': false, 'food-labels': true, recipes: false } } };
  const { window, ready } = load({ ...API, 'public/store': store, 'public/gift-cards': { data: [{ id: 1 }] } });
  const told = [];
  window.TortaCtl = { adminFeatures: (map) => told.push(JSON.parse(JSON.stringify(map))) };
  await ready;
  assert.deepEqual(told, [{ card: false, giftOrder: false }]);
  assert.deepEqual(JSON.parse(JSON.stringify(window.TortaData.GIFT_CARDS)), []);
  assert.equal(window.TortaData.PLUGINS.gifting, false);
});

test('an API without the payments and plugins fields switches nothing off', async () => {
  const { window, ready } = load();
  const told = [];
  window.TortaCtl = { adminFeatures: (map) => told.push(map) };
  await ready;
  assert.deepEqual(told.map((m) => Object.keys(m)), [[]]);
});

test('the shopper’s country rides on every call; one the admin no longer has is forgotten', async () => {
  const chosen = load(API, null, undefined, '', { 'ob-torta-country': 'sa' });
  await chosen.ready;
  assert.ok(chosen.calls.every((c) => c.init.headers['x-store-country'] === 'sa'));
  const own = load();
  await own.ready;
  assert.ok(own.calls.every((c) => !('x-store-country' in c.init.headers)));
  const gone = load({ ...API, 'public/store': { status: 404 } }, null, undefined, '', { 'ob-torta-country': 'kw' });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(gone.store.has('ob-torta-country'), false);
  assert.equal(gone.reloads.length, 1);
});

test('a badge carries the colours the admin gave it; one with none keeps the store\'s look', async () => {
  const rv = API['public/products?perPage=100'].data[0];
  const responses = { ...API, 'public/products?perPage=100': { data: [{ ...rv, badge: { name: 'New', textColor: '#ffffff', backgroundColor: '#e11d48' } }] } };
  const { window, ready } = load(responses);
  await ready;
  assert.equal(window.TortaData.PRODUCTS[0].badge, 'New');
  assert.deepEqual(plainJson(window.TortaData.PRODUCTS[0].badgeStyle), { bg: '#e11d48', text: '#ffffff' });
  const plain = load({ ...API, 'public/products?perPage=100': { data: [{ ...rv, badge: { name: 'New' } }] } });
  await plain.ready;
  assert.equal(plain.window.TortaData.PRODUCTS[0].badgeStyle, null);
});

test('a product page carries its dietary flags, nutrition and star counts', async () => {
  const nutrition = { complete: true, servingSizeG: 80, servingsPerPack: 4, rows: [{ slug: 'energy', name: 'Energy', unit: 'kcal', per100: 410, perServing: 328 }] };
  const ratingCounts = { 5: 3, 4: 1, 3: 0, 2: 0, 1: 1 };
  const p = await detailOf('<p>x</p>', { dietary: [{ slug: 'halal', name: 'Halal', icon: null }], nutrition, ratingCounts });
  assert.deepEqual(plainJson(p.dietary), [{ slug: 'halal', name: 'Halal', icon: null }]);
  assert.deepEqual(plainJson(p.nutrition), nutrition);
  assert.deepEqual(plainJson(p.ratingCounts), ratingCounts);
});

const HOME = {
  ...API,
  'public/testimonials': { data: [{ id: 1, name: 'Sara A.', handle: '@sara', platform: 'instagram', rating: 5, comment: 'Best kahk in Cairo', image: null }] },
  'public/collections': {
    data: [
      { id: 2, slug: 'eid', name: 'Eid', description: 'For the feast', productCount: 2, productIds: [44, 999] },
      { id: 3, slug: 'gone', name: 'Gone', description: null, productCount: 1, productIds: [999] },
    ],
  },
};

test('the home page reads testimonials from UGC Reviews and nothing made up stands in', async () => {
  const { window, ready } = load(HOME);
  await ready;
  assert.deepEqual(plainJson(window.TortaData.REVIEWS), [{ name: 'Sara A.', text: 'Best kahk in Cairo', rating: 5, meta: '@sara' }]);
  const none = load({ ...HOME, 'public/testimonials': new Error('down') });
  await none.ready;
  assert.deepEqual(plainJson(none.window.TortaData.REVIEWS), []);
});

test('a collection shelves the products the catalogue holds; one with none of them is left out', async () => {
  const { window, ready } = load(HOME);
  await ready;
  assert.deepEqual(plainJson(window.TortaData.COLLECTIONS), [{ id: 2, slug: 'eid', name: 'Eid', description: 'For the feast', products: ['c02'] }]);
});

test('testimonials and collections are read on the home page only', async () => {
  const { calls, ready } = load(HOME, null, '/torta-store/standard/shop.html');
  await ready;
  assert.ok(!calls.some((c) => c.path === 'public/testimonials' || c.path === 'public/collections'));
});

// POST /integrations/{cc}/attribution reads `last` (or `first`) and takes the UTM and click id
// off its landing_page; a body without either is a 422 (orderbase-prototype
// apps/api/src/features/marketing/http/attribution-intake.ts). Every checkout sent a flat
// { landingPage } until 2026-12-19 and was refused.
test('an order that came from an ad sends the tagged landing page as the last touch', async () => {
  const search = '?utm_source=facebook&utm_campaign=eid&fbclid=abc123';
  const { window, calls, store, ready } = load(API, null, '/torta-store/standard/index.html', search);
  await ready;
  await window.TortaLive.attribute(2540);
  const call = calls.find((c) => c.path === 'attribution');
  assert.equal(call.init.method, 'POST');
  const body = JSON.parse(call.init.body);
  assert.deepEqual(Object.keys(body).sort(), ['last', 'orderId']);
  assert.equal(body.orderId, 2540);
  assert.equal(body.last.landing_page, 'https://shop.test/torta-store/standard/index.html' + search);
  assert.ok(!Number.isNaN(Date.parse(body.last.clicked_at)));
  assert.ok(store.has('ob-torta-landing'), 'kept beyond the tab the ad opened');
});

test('a later untagged page keeps the ad click; an order with no ad click sends nothing', async () => {
  const saved = { 'ob-torta-landing': JSON.stringify({ landing_page: 'https://shop.test/x?gclid=g1', clicked_at: '2026-12-19T10:00:00.000Z' }) };
  const kept = load(API, null, '/torta-store/standard/checkout.html', '', saved);
  await kept.ready;
  await kept.window.TortaLive.attribute(7);
  assert.equal(JSON.parse(kept.calls.find((c) => c.path === 'attribution').init.body).last.landing_page, 'https://shop.test/x?gclid=g1');

  const organic = load(API, null, '/torta-store/standard/index.html', '?ref=newsletter');
  await organic.ready;
  await organic.window.TortaLive.attribute(8);
  assert.equal(organic.calls.filter((c) => c.path === 'attribution').length, 0);
});

// shared/torta-recipes.js draws the admin's recipes with the blog's own markup
function recipesIn(ctx) {
  vm.runInContext(RECIPES, ctx);
  return ctx.window.TortaRecipes;
}
const BASBOUSA = {
  slug: 'basbousa', title: 'Basbousa <3', image: 'https://m/b.jpg', servings: '8-10', totalTime: 40,
  preparationTime: 10, cookingTime: 30,
  description: '<p onclick="x()">Syrup cake</p><script>alert(1)</script>',
  ingredients: '<ul><li><strong>Semolina</strong></li></ul>',
  steps: ['Mix <b>well</b>', 'Bake'],
  gallery: ['https://m/g1.jpg'],
};

test('a recipe page is a blog article: filtered description, ingredients, numbered method and gallery', async () => {
  const { ctx, ready } = load();
  await ready;
  const html = recipesIn(ctx).page(BASBOUSA);
  assert.match(html, /<span>Prep 10 min<\/span><span>·<\/span><span>Cook 30 min<\/span><span>·<\/span><span>Total 40 min<\/span><span>·<\/span><span>Serves 8-10<\/span>/);
  assert.match(html, /<h1>Basbousa &lt;3<\/h1>/);
  assert.match(html, /<div class="article__body"><p>Syrup cake<\/p><h2>Ingredients<\/h2><ul><li><strong>Semolina<\/strong><\/li><\/ul><h2>Method<\/h2><ol><li>Mix &lt;b&gt;well&lt;\/b&gt;<\/li><li>Bake<\/li><\/ol><\/div>/);
  assert.ok(!/script|onclick/.test(html));
  assert.match(html, /<img class="is-loaded" src="https:\/\/m\/g1.jpg"/);
});

test('a recipe with no times, servings, ingredients, steps or photos leaves each of them out', async () => {
  const { ctx, ready } = load();
  await ready;
  const html = recipesIn(ctx).page({ slug: 'plain', title: 'Plain', image: null, description: '<p>Just this</p>', ingredients: '', steps: [], gallery: [] });
  assert.ok(!/ min|Serves|Ingredients|Method|<img|grid g-3/.test(html));
  assert.match(html, /<div class="article__body"><p>Just this<\/p><\/div>/);
});

test('a recipe card and the feature link to the recipe by its slug', async () => {
  const { ctx, ready } = load();
  await ready;
  const r = recipesIn(ctx);
  assert.match(r.card(BASBOUSA), /^<a class="post-card" href="recipe\.html\?slug=basbousa">.*<h3>Basbousa &lt;3<\/h3>/);
  assert.match(r.feature(BASBOUSA), /^<a class="blog-feature" href="recipe\.html\?slug=basbousa">.*<h2>Basbousa &lt;3<\/h2>/);
});


const PLACES = {
  'public/places': { data: [{ id: 1, name: 'Cairo', areas: [{ id: 5, name: 'New Cairo', districts: [{ id: 27, name: 'Al Narges' }, { id: 35, name: 'Rehab' }] }, { id: 3, name: 'Heliopolis', districts: [{ id: 16, name: 'Almaza' }] }] }] },
  'public/places?lang=ar': { data: [{ id: 1, name: 'القاهرة', areas: [{ id: 5, name: 'القاهرة الجديدة', districts: [{ id: 27, name: 'النرجس' }, { id: 35, name: 'Rehab' }] }, { id: 3, name: 'مصر الجديدة', districts: [{ id: 16, name: 'الماظة' }] }] }] },
};

test('a map pin finds the admin\'s district by its English or its Arabic name', async () => {
  const { window } = load({ ...API, ...PLACES }, null, undefined, '', { 'ob-torta-lang': 'ar' });
  const L = window.TortaLive;
  assert.equal(await L.placesFor({ city: 'Cairo', area: 'Heliopolis', district: 'Almaza' }), 16);
  assert.equal(await L.placesFor({ city: 'القاهرة', area: 'مصر الجديدة', district: 'الماظة' }), 16);
  // Hamza on the alef, short vowels and tatweel don't count; the area's first district stands in
  assert.equal(await L.placesFor({ city: 'القاهـرة', area: 'القاهرة الجَديدة', district: 'Fifth Settlement' }), 27);
  // Arabic names no longer all read as the same empty name
  assert.equal(await L.placesFor({ city: 'الإسكندرية', area: 'سموحة', district: 'سموحة' }), null);
  assert.equal(L.placeKey('أبو الفدا'), L.placeKey('ابو  الفدا'));
  assert.equal(L.placeKey('٦ أكتوبر'), L.placeKey('6 اكتوبر'));
  assert.notEqual(L.placeKey('Maadi'), L.placeKey('Zamalek'));
});

test('on the Arabic store each place is shown by its Arabic name, the English where it has none', async () => {
  const { window, calls } = load({ ...API, ...PLACES }, null, undefined, '', { 'ob-torta-lang': 'ar' });
  const L = window.TortaLive;
  const cities = await L.places();
  assert.deepEqual(JSON.parse(JSON.stringify(cities[0].areas[0])), {
    id: 5, name: 'New Cairo', label: 'القاهرة الجديدة',
    districts: [{ id: 27, name: 'Al Narges', label: 'النرجس' }, { id: 35, name: 'Rehab', label: 'Rehab' }],
  });
  assert.deepEqual({ ...L.placeLabels({ city: 'Cairo', area: 'Heliopolis', district: 'Almaza' }, cities) }, { city: 'القاهرة', area: 'مصر الجديدة', district: 'الماظة' });
  assert.deepEqual({ ...L.placeLabels({ city: 'Cairo', area: 'New Cairo', district: 'Fifth Settlement' }, cities) }, { city: 'القاهرة', area: 'القاهرة الجديدة', district: 'Fifth Settlement' });
  assert.equal(calls.filter((c) => c.path.startsWith('public/places')).length, 2);
});

test('the English store reads the places once, in English, and its labels are the English names', async () => {
  const { window, calls } = load({ ...API, ...PLACES });
  const cities = await window.TortaLive.places();
  await window.TortaLive.places();
  assert.equal(cities[0].label, 'Cairo');
  assert.deepEqual(calls.filter((c) => c.path.startsWith('public/places')).map((c) => c.path), ['public/places']);
});

test('the category menu is the admin\'s: tabs in order, a group with its categories', async () => {
  const menu = [
    { kind: 'group', label: 'Cakes', url: null, category: null, page: null, children: [
      { label: 'Cakes', url: 'shop.html?cat=cakes', category: 'cakes' },
      { label: 'Special cakes', url: 'shop.html?cat=special-cakes', category: 'special-cakes' },
    ] },
    { kind: 'category', label: 'Dessert Jars', url: 'shop.html?cat=jars', category: 'jars', page: null, children: [] },
    { kind: 'page', label: 'Bundles', url: 'bundles.html', category: null, page: 'bundles', children: [] },
    { kind: 'group', label: 'Empty', url: null, children: [] },
    { kind: 'category', label: '', url: 'shop.html?cat=x' },
  ];
  const { window, ready } = load({ ...API, 'public/store': { data: { ...API['public/store'].data, categoryMenu: menu } } });
  await ready;
  const tabs = window.TortaData.CATEGORY_MENU;
  assert.deepEqual(tabs.map((t) => t.label), ['Cakes', 'Dessert Jars', 'Bundles']);
  assert.deepEqual(tabs[0].children.map((c) => c.url), ['shop.html?cat=cakes', 'shop.html?cat=special-cakes']);
  assert.equal(tabs[2].page, 'bundles');
});

test('an API with no category menu, or an empty one, leaves the header to the categories', async () => {
  const older = load();
  await older.ready;
  assert.equal(older.window.TortaData.CATEGORY_MENU, null);
  const empty = load({ ...API, 'public/store': { data: { ...API['public/store'].data, categoryMenu: [] } } });
  await empty.ready;
  assert.equal(empty.window.TortaData.CATEGORY_MENU, null);
});

test('the header row is All products, then the menu; a page shows only while it has something to offer', async () => {
  const menu = [
    { kind: 'group', label: 'Cakes', url: null, children: [{ label: 'Cakes', url: 'shop.html?cat=cakes', category: 'cakes' }] },
    { kind: 'page', label: 'Bundles', url: 'bundles.html', page: 'bundles', children: [] },
    { kind: 'page', label: 'Gift cards', url: 'gift-card.html', page: 'gift-cards', children: [] },
    ...Array.from({ length: 9 }, (_, i) => ({ kind: 'category', label: 'C' + i, url: 'shop.html?cat=c' + i, category: 'c' + i, children: [] })),
  ];
  const { window, ready } = load({ ...API, 'public/store': { data: { ...API['public/store'].data, categoryMenu: menu } } });
  await ready;
  window.TortaData.GIFT_CARDS = [{ id: 1 }];
  const tabs = JSON.parse(JSON.stringify(window.TortaLive.categoryTabs([])));
  assert.deepEqual(tabs.map((t) => t.label), ['All products', 'Cakes', 'Gift cards', 'C0', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6']);
  assert.deepEqual(tabs[1], { href: '', label: 'Cakes', cat: null, children: [{ href: 'shop.html?cat=cakes', label: 'Cakes', cat: 'cakes', children: [] }] });
});

test('with no menu the header row is All products and the first nine categories, and no pages', async () => {
  const { window, ready } = load();
  await ready;
  window.TortaData.GIFT_CARDS = [{ id: 1 }];
  const categories = Array.from({ length: 12 }, (_, i) => ({ slug: 's' + i, name: 'N' + i }));
  const tabs = JSON.parse(JSON.stringify(window.TortaLive.categoryTabs(categories)));
  assert.deepEqual(tabs.map((t) => t.href), ['shop.html', ...categories.slice(0, 9).map((c) => 'shop.html?cat=' + c.slug)]);
});

test('the preparation time is the admin\'s; an API without it, or with it off, promises nothing', async () => {
  const on = load({ ...API, 'public/store': { data: { ...API['public/store'].data, preparationMinutes: 45 } } });
  await on.ready;
  assert.equal(on.window.TortaData.CONFIG.prepMinutes, 45);
  const off = load();
  await off.ready;
  assert.equal(off.window.TortaData.CONFIG.prepMinutes, null);
});

test('a product lists the ingredients the admin gave it, never the design\'s own', async () => {
  const page = async (ingredients) => {
    const { window, ready } = load({ ...API, 'public/products/TORTA-C02': { data: { ...API['public/products?perPage=100'].data[0], ingredients } } }, null, '/torta-store/standard/product.html', '?id=c02');
    await ready;
    return JSON.parse(JSON.stringify(window.TortaData.PRODUCTS.find((p) => p.id === 'c02').layers));
  };
  assert.deepEqual(await page(['Cocoa', 'Butter']), ['Cocoa', 'Butter']);
  assert.deepEqual(await page(undefined), []);
});

test('"New in" is the order the admin sorts newest in, on the home page', async () => {
  const { window, ready } = load({ ...API, 'public/products?sort=newest&perPage=12': { data: [{ id: 999 }, { id: 44 }] } });
  await ready;
  assert.deepEqual(JSON.parse(JSON.stringify(window.TortaData.NEWEST)), ['c02']);
});
