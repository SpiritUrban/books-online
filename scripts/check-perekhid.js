const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'books/perekhid');
const book = require('../books/perekhid/book.json');
const [catalog, ...duplicates] = require('../data/books.json').filter(b => b.slug === 'perekhid');
assert.equal(duplicates.length, 0);
assert.equal(catalog.pages, book.pagesTotal);
assert.equal(catalog.pagesTotal, book.pagesTotal);
assert.equal(catalog.cover, catalog.url + book.cover);
const pages = book.toc.flatMap(g => g.articles);
assert.equal(pages.length, book.pagesTotal);
const files = fs.readdirSync(path.join(dir, 'pages')).filter(f => f.endsWith('.html')).sort();
assert.equal(files.length, pages.length);

function checkFile(file) {
  const html = fs.readFileSync(file, 'utf8');
  assert.doesNotMatch(html, /Заплановано\.|\.md["')]/, file);
  for (const [,href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^https?:/.test(href) || href.startsWith('#')) continue;
    const target = path.resolve(path.dirname(file), href.split('#')[0]);
    assert.ok(fs.existsSync(target), file + ' → ' + href);
  }
  return html;
}

const landing = checkFile(path.join(dir, 'index.html'));
for (const [i, entry] of pages.entries()) {
  const file = files[i];
  assert.equal(entry.page, i + 1);
  assert.equal(file, String(i + 1).padStart(3, '0') + '.html');
  assert.ok(landing.includes('href="pages/' + file + '"'), file);
  const html = checkFile(path.join(dir, 'pages', file));
  assert.ok(html.includes('data-page="' + entry.page + '"'));
  assert.equal(html.match(/id="prevBtn"[^>]*href="([^"]+)"/)?.[1], files[i - 1]);
  assert.equal(html.match(/id="nextBtn"[^>]*href="([^"]+)"/)?.[1], files[i + 1]);
}
console.log('ПЕРЕХІД · Сторінок перевірено — ' + pages.length);
