import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const rootDir = process.cwd();
const rulesText = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf8');

function readText(relativePath) {
  return fs.readFileSync(path.join(rootDir, relativePath), 'utf8');
}

function getAllFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...getAllFiles(fullPath));
    } else {
      results.push(fullPath);
    }
  }
  return results;
}

test('firestore.rules matches all required permissions from the task brief', () => {
  assert.match(rulesText, /function\s+isAdmin\(\)\s*\{/);
  assert.match(rulesText, /request\.auth\s*!=\s*null/);
  assert.match(
    rulesText,
    /exists\(\/databases\/\$\(database\)\/documents\/admins\/\$\(request\.auth\.uid\)\)/,
  );

  // properties: public read published only; admin read/write all
  assert.match(rulesText, /match\s+\/properties\/\{propertyId\}/);
  assert.match(rulesText, /allow\s+read:\s*if\s+resource\.data\.published\s*==\s*true\s*\|\|\s*isAdmin\(\);/);
  assert.match(rulesText, /allow\s+create,\s*update:\s*if\s+isAdmin\(\)\s*&&\s*isValidProperty\(\);/);
  assert.match(rulesText, /allow\s+delete:\s*if\s+isAdmin\(\);/);

  // enquiries: public create validated (including empty propertyId for general enquiries); admin read/delete
  assert.match(rulesText, /match\s+\/enquiries\/\{enquiryId\}/);
  assert.match(rulesText, /allow\s+create:\s*if\s+isValidEnquiry\(\);/);
  assert.match(rulesText, /allow\s+read,\s*delete:\s*if\s+isAdmin\(\);/);
  assert.match(rulesText, /allow\s+update:\s*if\s+false;/);
  assert.match(rulesText, /data\.propertyId\.size\(\)\s*>=\s*0\s*&&\s*data\.propertyId\.size\(\)\s*<=\s*120/);

  // admins: read own document only; no client writes
  assert.match(rulesText, /match\s+\/admins\/\{uid\}/);
  assert.match(rulesText, /allow\s+read:\s*if\s+request\.auth\s*!=\s*null\s*&&\s*request\.auth\.uid\s*==\s*uid;/);
  assert.match(rulesText, /allow\s+write:\s*if\s+false;/);
});

test('public queries include published == true and admin page clears private data on sign-out', () => {
  const propertiesLib = readText('src/lib/properties.ts');
  assert.match(propertiesLib, /where\(\s*'published'\s*,\s*'=='\s*,\s*true\s*\)/);
  assert.match(propertiesLib, /permission-denied/);

  const adminPage = readText('src/pages/admin.astro');
  assert.match(adminPage, /function\s+clearPrivateData\(\)/);
  assert.match(adminPage, /showSignedOutView\(\)/);
  assert.match(adminPage, /checkIsAdmin\(user\.uid\)/);
  assert.match(adminPage, /runNonAdminRuleCheck\(\)/);
});

test('Indian price formatting, email/phone validation, and safe image path checks work', async () => {
  const format = await import('../src/lib/format.ts');
  assert.equal(format.formatIndianPrice(8500000, 'sale'), 'Rs 85,00,000');
  assert.equal(format.formatIndianPrice(38000, 'rent'), 'Rs 38,000 / month');
  assert.equal(format.formatSize(1840), '1,840 sq ft');

  assert.equal(format.isValidEmail('buyer@example.com'), true);
  assert.equal(format.isValidEmail('invalid-email'), false);
  assert.equal(format.isValidEmail(''), false);

  assert.equal(format.isValidPhone('+91 98765 43210'), true);
  assert.equal(format.isValidPhone('123'), false);

  assert.equal(format.getSafeImagePath('/images/villa-exterior.svg'), '/images/villa-exterior.svg');
  assert.equal(format.getSafeImagePath('//evil.example/x.jpg'), '/images/property-placeholder.svg');
  assert.equal(format.getSafeImagePath('javascript:alert(1)'), '/images/property-placeholder.svg');
});

test('all 12 sample properties satisfy firestore.rules constraints and local image paths exist', async () => {
  const { SAMPLE_PROPERTIES } = await import('../src/lib/sampleData.ts');
  assert.ok(SAMPLE_PROPERTIES.length >= 12, 'Expected at least 12 sample properties');

  const saleCount = SAMPLE_PROPERTIES.filter((p) => p.purpose === 'sale').length;
  const rentCount = SAMPLE_PROPERTIES.filter((p) => p.purpose === 'rent').length;
  assert.ok(saleCount > 0, 'Expected sale listings');
  assert.ok(rentCount > 0, 'Expected rent listings');

  const validTypes = new Set(['apartment', 'villa', 'house', 'plot', 'studio']);

  for (const item of SAMPLE_PROPERTIES) {
    assert.ok(item.title.length >= 3 && item.title.length <= 120, `Bad title: ${item.title}`);
    assert.ok(item.purpose === 'sale' || item.purpose === 'rent');
    assert.ok(validTypes.has(item.type));
    assert.ok(item.city.length >= 2 && item.city.length <= 60);
    assert.ok(item.area.length >= 2 && item.area.length <= 80);
    assert.ok(Number.isFinite(item.price) && item.price > 0);
    assert.ok(item.bedrooms >= 0 && item.bedrooms <= 20);
    assert.ok(item.bathrooms >= 0 && item.bathrooms <= 20);
    assert.ok(item.sizeSqft > 0);
    assert.ok(item.amenities.length <= 30);
    assert.ok(item.images.length >= 1 && item.images.length <= 12);
    assert.ok(item.description.length >= 10 && item.description.length <= 3000);
    assert.equal(typeof item.featured, 'boolean');
    assert.equal(typeof item.published, 'boolean');

    for (const imagePath of item.images) {
      assert.ok(imagePath.startsWith('/images/'), `Expected local /images/ path: ${imagePath}`);
      const diskPath = path.join(rootDir, 'public', imagePath.slice(1));
      assert.ok(fs.existsSync(diskPath), `Missing image asset on disk: ${diskPath}`);
    }
  }
});

test('combining three filters produces deterministic matching results', async () => {
  const { SAMPLE_PROPERTIES } = await import('../src/lib/sampleData.ts');
  const { filterAndSortProperties } = await import('../src/lib/filters.ts');

  const withIds = SAMPLE_PROPERTIES.map((item, idx) => ({
    ...item,
    id: `sample-${idx + 1}`,
    createdAt: new Date(2026, 0, idx + 1),
  }));

  const matches = filterAndSortProperties(withIds, {
    purpose: 'sale',
    city: 'Bengaluru',
    type: 'apartment',
    minPrice: null,
    maxPrice: 20000000,
    bedrooms: 3,
    sort: 'price-asc',
  });

  assert.equal(matches.length, 1);
  assert.equal(matches[0]?.city, 'Bengaluru');
  assert.equal(matches[0]?.purpose, 'sale');
  assert.equal(matches[0]?.type, 'apartment');
});

test('built dist pages have unique titles, descriptions, favicon, labels, and valid links', () => {
  const distDir = path.join(rootDir, 'dist');
  assert.ok(fs.existsSync(distDir), 'dist directory must exist (run npx astro build first)');

  const htmlFiles = getAllFiles(distDir).filter((file) => file.endsWith('.html'));
  assert.equal(htmlFiles.length, 7, 'Expected 7 built static HTML pages');

  const titles = new Set();
  const descriptions = new Set();

  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    const rel = path.relative(distDir, file);

    assert.match(html, /<html lang="en">/, `${rel}: missing lang="en"`);
    assert.match(html, /rel="icon"[^>]*href="\/favicon\.svg"/, `${rel}: missing favicon link`);
    assert.match(html, /Training project:/, `${rel}: missing training project footer label`);

    const titleMatch = html.match(/<title>([^<]+)<\/title>/);
    assert.ok(titleMatch?.[1], `${rel}: missing title`);
    assert.ok(!titles.has(titleMatch[1]), `${rel}: duplicate title "${titleMatch[1]}"`);
    titles.add(titleMatch[1]);

    const descMatch = html.match(/<meta name="description" content="([^"]+)"/);
    assert.ok(descMatch?.[1], `${rel}: missing meta description`);
    assert.ok(!descriptions.has(descMatch[1]), `${rel}: duplicate description`);
    descriptions.add(descMatch[1]);

    // Every non-hidden form control must have a matching <label for="...">
    const labelFors = new Set([...html.matchAll(/<label[^>]*for="([^"]+)"/g)].map((m) => m[1]));
    for (const tagMatch of html.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) {
      const attrs = tagMatch[2] ?? '';
      if (/type="hidden"/.test(attrs)) {
        continue;
      }
      const idMatch = attrs.match(/\bid="([^"]+)"/);
      assert.ok(idMatch?.[1], `${rel}: form control missing id: ${tagMatch[0]}`);
      assert.ok(labelFors.has(idMatch[1]), `${rel}: form control #${idMatch[1]} missing label`);
    }

    // Every static img tag must have an alt attribute
    for (const imgMatch of html.matchAll(/<img\b([^>]*)>/g)) {
      assert.match(imgMatch[1] ?? '', /\balt="/, `${rel}: img missing alt attribute`);
    }

    // Internal root-relative hrefs must resolve to built pages or public assets
    for (const hrefMatch of html.matchAll(/href="(\/[^"#?]*)/g)) {
      const href = hrefMatch[1];
      if (!href || href === '/') {
        continue;
      }
      const asFile = path.join(distDir, href.slice(1));
      const asPage = path.join(distDir, href.slice(1), 'index.html');
      assert.ok(
        fs.existsSync(asFile) || fs.existsSync(asPage),
        `${rel}: broken internal link ${href}`,
      );
    }
  }
});

test('source files avoid explicit any and never use Firebase Storage', () => {
  const srcFiles = getAllFiles(path.join(rootDir, 'src')).filter((file) =>
    /\.(ts|astro)$/.test(file),
  );
  for (const file of srcFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const rel = path.relative(rootDir, file);
    assert.doesNotMatch(content, /:\s*any\b|\bas\s+any\b|<any>/, `${rel}: contains explicit any`);
    assert.doesNotMatch(content, /firebase\/storage/, `${rel}: must not use Firebase Storage`);
  }
});

test('wrangler config, robots.txt, and clean repository files are ready', () => {
  const wrangler = readText('wrangler.jsonc');
  assert.match(wrangler, /"directory":\s*"\.\/dist"/);
  assert.match(wrangler, /"not_found_handling":\s*"404-page"/);
  assert.ok(fs.existsSync(path.join(rootDir, 'dist', 'robots.txt')), 'dist/robots.txt must exist');
  assert.ok(fs.existsSync(path.join(rootDir, '.env.example')), '.env.example must exist');
  const envExample = readText('.env.example');
  for (const line of envExample.trim().split(/\r?\n/)) {
    assert.match(line, /^PUBLIC_FIREBASE_[A-Z_]+=$/, `Expected empty value in .env.example: ${line}`);
  }
});
