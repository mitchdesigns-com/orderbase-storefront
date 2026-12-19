// shared/torta-i18n.js: what the Arabic store says for the store's own words.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

function load(stored, search = '') {
  const store = { 'ob-torta-lang': stored };
  const link = (h) => ({ h, nodeName: 'LINK', rel: 'stylesheet', getAttribute() { return this.h; }, setAttribute(_, v) { this.h = v; } });
  const links = [link('assets/styles.css'), link('https://fonts.googleapis.com/css2?x')];
  const seen = [];
  const ctx = { window: {}, location: { search, href: 'https://x/a' + search },
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    document: { documentElement: {}, readyState: 'loading', addEventListener() {}, querySelectorAll: () => links }, URL,
    MutationObserver: class { constructor(fn) { seen.push(fn); } observe() {} } };
  vm.createContext(ctx);
  for (const f of ['shared/torta-ar.js', 'shared/torta-i18n.js']) vm.runInContext(readFileSync(f, 'utf8'), ctx);
  return { ...ctx, links, store, seen, link };
}

test('English by default: nothing changes', () => {
  const c = load(null);
  assert.equal(c.document.documentElement.dir, 'ltr');
  assert.equal(c.window.TortaI18n.t('Add to cart'), 'Add to cart');
  assert.equal(c.links[0].h, 'assets/styles.css');
});

test('?lang=ar is remembered, turns the page right-to-left and loads the mirrored sheets', () => {
  const c = load(null, '?lang=ar');
  assert.equal(c.store['ob-torta-lang'], 'ar');
  assert.equal(c.document.documentElement.lang, 'ar');
  assert.equal(c.document.documentElement.dir, 'rtl');
  assert.equal(c.links[0].h, 'assets/styles.rtl.css');
  assert.equal(c.links[1].h, 'https://fonts.googleapis.com/css2?x');
  // a stylesheet the parser reaches after this script is mirrored too
  const later = c.link('assets/torta-premium.css');
  c.seen[0]([{ addedNodes: [later] }]);
  assert.equal(later.h, 'assets/torta-premium.rtl.css');
});

test('words, prices, counts and names inside sentences all translate; unknown words stay', () => {
  const { t } = load('ar').window.TortaI18n;
  assert.equal(t('Add to cart'), load('ar').window.TortaAR['Add to cart']);
  assert.equal(t('EGP 1,100'), '1,100 ج.م');
  assert.equal(t('Shop all تورت'), 'تسوّق كل تورت');
  assert.equal(t('4.2 · 17 reviews'), '4.2 · 17 تقييمات');
  assert.equal(t('Something nobody wrote down'), 'Something nobody wrote down');
});

test('the most specific pattern wins: "Prep 20 min" is not read as "{} min"', () => {
  const { t } = load('ar').window.TortaI18n;
  assert.equal(t('Prep 20 min'), 'التحضير 20 دقيقة');
  assert.equal(t('Total 25 min'), 'الإجمالي 25 دقيقة');
  assert.equal(t('25 min'), '25 دقيقة');
});

test('the gift labels at checkout: a gift name, how many to pick, and why a gift is not given', () => {
  const { t } = load('ar').window.TortaI18n;
  assert.equal(t('هدية عيد الميلاد: pick your gift'), 'هدية عيد الميلاد: اختر هديتك');
  assert.equal(t('هدية عيد الميلاد: pick 3 gifts'), 'هدية عيد الميلاد: اختر 3 من الهدايا');
  assert.equal(t('شموع: Out of stock.'), 'شموع: غير متوفر حاليًا.');
  assert.equal(t('Pick up to 3'), 'اختر حتى 3');
  assert.equal(t('Your order gets'), 'طلبك يحصل على');
  // a pattern with two blanks fills both, in order
  assert.equal(t('This card has EGP 100, not enough for this order (EGP 350). Choose another way to pay.'),
    'رصيد هذه البطاقة 100 ج.م، وهو لا يكفي لهذا الطلب (350 ج.م). اختر طريقة دفع أخرى.');
});

test('the promo box and the reasons an offer does not apply', () => {
  const { t } = load('ar').window.TortaI18n;
  assert.equal(t('Code applied — you save EGP 1,250.'), 'تم تطبيق الكود — وفّرت 1,250 ج.م.');
  assert.equal(t('Needs a basket of at least 750.00.'), 'يشترط ألا تقل السلة عن 750.00.');
  assert.equal(t('“TORTA10” isn’t a valid code.'), '“TORTA10” ليس كودًا صالحًا.');
});
