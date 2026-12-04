import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const V = require('../validation.js');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');

const VALID = {
  name: 'Priya Raman',
  email: 'priya@northwind.com',
  subject: 'Automating onboarding',
  message: 'We run a 12-person support team and hand out tasks in a spreadsheet every Monday.'
};

test('empty submit flags all four fields and names the first one', () => {
  const result = V.validateAll({ name: '', email: '', subject: '', message: '' });
  assert.equal(result.valid, false);
  assert.equal(result.count, 4);
  assert.equal(result.firstInvalid, 'name');
  for (const field of V.FIELDS) {
    assert.ok(result.errors[field] && result.errors[field].length > 10, `${field} should explain itself`);
  }
});

test('email format matrix', () => {
  const cases = [
    ['priya@northwind', false],
    ['priya@', false],
    ['@northwind.com', false],
    ['priya northwind@test.com', false],
    ['priya@@northwind.com', false],
    ['priya@northwind.', false],
    ['priya@northwind.c', false],
    ['priya@northwind.com', true],
    ['priya.raman+labs@sub.northwind.co.uk', true],
    ['PRIYA@NORTHWIND.COM', true]
  ];
  for (const [email, shouldPass] of cases) {
    const message = V.validateField('email', email);
    assert.equal(message === '', shouldPass, `"${email}" should be ${shouldPass ? 'valid' : 'invalid'} (got "${message}")`);
  }
});

test('spaces inside an email get their own hint', () => {
  assert.match(V.validateField('email', 'priya northwind@test.com'), /spaces/i);
});

test('whitespace-only values count as empty', () => {
  for (const field of ['name', 'subject', 'message']) {
    assert.notEqual(V.validateField(field, '   \n\t  '), '', `${field} should be required`);
  }
  assert.match(V.validateField('email', '   '), /required|enter/i);
});

test('required minimum lengths', () => {
  assert.notEqual(V.validateField('name', 'A'), '');
  assert.equal(V.validateField('name', 'Al'), '');

  assert.notEqual(V.validateField('subject', 'Hi'), '');
  assert.equal(V.validateField('subject', 'Hi!'), '');

  const nineteen = 'x'.repeat(V.MIN.message - 1);
  const twenty = 'x'.repeat(V.MIN.message);
  assert.match(V.validateField('message', nineteen), /more detail/);
  assert.equal(V.validateField('message', twenty), '');
  assert.match(V.validateField('message', `   ${nineteen}   `), /more detail/, 'padding must not count');
});

test('valid values clear every field', () => {
  assert.deepEqual(V.validateAll(VALID), { errors: {}, valid: true, count: 0, firstInvalid: null });
});

test('summary sentence lists the failing fields by label', () => {
  const one = V.validateAll({ ...VALID, email: 'priya@' });
  assert.equal(V.summary(one.errors), 'Please fix Work email before sending.');

  const two = V.validateAll({ ...VALID, email: 'priya@', message: 'too short' });
  assert.equal(V.summary(two.errors), 'Please fix 2 fields: Work email and Message.');

  assert.equal(V.summary({}), '');
});

test('every price card has consistent monthly and annual figures', () => {
  const cards = [...html.matchAll(/data-monthly="(\d+)" data-annual="(\d+)">\$(\d+)</g)];
  assert.equal(cards.length, 3, 'three tiers expected');

  const billed = [...html.matchAll(/data-billed-monthly="([^"]+)" data-billed-annual="([^"]+)"/g)];
  assert.equal(billed.length, 3, 'each tier needs both billing labels');

  cards.forEach((card, index) => {
    const monthly = Number(card[1]);
    const annual = Number(card[2]);
    const shown = Number(card[3]);

    assert.equal(shown, monthly, 'the markup should render the monthly price by default');
    assert.ok(annual < monthly, 'annual per-month price must be cheaper');

    const discount = (1 - annual / monthly) * 100;
    assert.ok(discount > 15 && discount < 25, `annual discount should be about 20%, got ${discount.toFixed(1)}%`);

    const yearlyTotal = annual * 12;
    assert.equal(
      billed[index][2],
      `Billed $${yearlyTotal.toLocaleString('en-US')} once a year`,
      'yearly total must equal 12 x the annual per-month price'
    );
    assert.equal(billed[index][1], 'Billed monthly');
  });
});

test('page structure: landmarks, one h1, anchors and form labels', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, 'exactly one h1');
  for (const landmark of ['<header', '<nav', '<main', '<footer']) {
    assert.ok(html.includes(landmark), `${landmark}> landmark missing`);
  }
  for (const id of ['features', 'pricing', 'contact']) {
    assert.ok(html.includes(`id="${id}"`), `section #${id} missing`);
    assert.ok(html.includes(`href="#${id}"`), `no link points at #${id}`);
  }
  for (const field of ['name', 'email', 'subject', 'message']) {
    assert.ok(html.includes(`<label for="${field}">`), `label for ${field} missing`);
    assert.ok(html.includes(`aria-describedby="${field}-error`), `${field} should describe its error`);
    assert.ok(html.includes(`id="${field}-error"`), `${field}-error target missing`);
  }
  assert.ok(html.includes('aria-expanded="false"') && html.includes('aria-controls="site-nav"'), 'burger menu state missing');
  assert.ok(html.includes('role="status"') || html.includes('aria-live'), 'no live region for announcements');
  assert.ok(html.includes('aria-live="polite"'), 'errors should be announced politely');
});

test('no third-party fonts or scripts are loaded', () => {
  for (const file of ['index.html', 'styles.css', 'app.js']) {
    const source = readFileSync(join(root, file), 'utf8');
    assert.ok(!/fonts\.googleapis|fonts\.gstatic|googleapis\.com|@import\s+url\(/i.test(source), `${file} pulls an external font`);
    assert.ok(!/<script[^>]+src="https?:/i.test(source), `${file} pulls a remote script`);
  }
});

test('netlify config: publish root, catch-all rewrite, security headers', () => {
  const toml = readFileSync(join(root, 'netlify.toml'), 'utf8');
  assert.match(toml, /publish\s*=\s*"\."/, 'publish directory should be the root');
  assert.match(toml, /from\s*=\s*"\/\*"[\s\S]*?to\s*=\s*"\/index\.html"[\s\S]*?status\s*=\s*200/, 'catch-all rewrite missing');
  for (const header of ['Content-Security-Policy', 'X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy']) {
    assert.ok(toml.includes(header), `${header} missing from netlify.toml`);
  }
});
