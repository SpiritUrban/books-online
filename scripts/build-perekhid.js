const fs = require('node:fs');
const path = require('node:path');
const { marked } = require('marked');

const slug = 'perekhid';
const source = path.resolve(__dirname, '../raw', slug);
const out = path.resolve(__dirname, '../books', slug);
const catalogFile = path.resolve(__dirname, '../data/books.json');
const read = file => fs.readFileSync(file, 'utf8').trim();
const json = data => JSON.stringify(data, null, 2) + '\n';
const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const heading = dir => read(path.join(dir, '00.md')).split('\n')[0].slice(2);
const entries = dir => fs.readdirSync(dir).filter(name => /^\d+-/.test(name)).sort();

const [name, tagline, description] = read(path.join(source, '00-зміст.md')).split('\n\n');
const title = name.slice(2);
const subtitle = tagline.slice(1, -1);
const groups = [];
const pages = [];

// Keep each finished article on its own page. Chapter indexes provide introductions.
for (const part of entries(source)) {
  const dir = path.join(source, part);
  if (!fs.statSync(dir).isDirectory()) continue;
  const intro = part === '00-вступ';
  for (const chapter of intro ? [''] : entries(dir)) {
    const location = path.join(dir, chapter);
    const folder = fs.statSync(location).isDirectory();
    const index = folder && !intro ? read(path.join(location, '00.md')) : '';
    if (index.includes('> Заплановано.')) continue;
    const group = {
      part: intro ? '' : heading(dir),
      label: intro ? 'Вступ' : folder ? heading(location) : read(location).split('\n')[0].slice(2),
      articles: []
    };
    const lead = index.split('## У цьому розділі')[0].split('\n\n').slice(2).join('\n\n').trim();
    const files = folder ? entries(location).map(f => path.join(location, f)) : [location];
    for (const file of files) {
      const md = read(file);
      if (md.includes('> Заплановано.')) continue;
      const [header, ...blocks] = md.split('\n\n');
      // Remove manuscript breadcrumbs and footer, preserving source links in the prose.
      if (/^\[.*\]\(.*\.md\)$/.test(blocks[0])) blocks.shift();
      if (/^\[.*\]\(.*\.md\)$/.test(blocks.at(-1))) blocks.pop();
      if (blocks.at(-1) === '---') blocks.pop();
      const body = blocks.join('\n\n');
      if (!header.startsWith('# ') || !body || /\]\([^)]*\.md\)/.test(body)) throw Error(file);
      const page = pages.length + 1;
      const label = header.slice(2);
      const preface = !group.articles.length && lead ? '<aside class="lead-in">' + marked.parse(lead) + '</aside>' : '';
      const html = marked.parse(body).replaceAll('<table>', '<div class="table-scroll" tabindex="0"><table>').replaceAll('</table>', '</table></div>');
      pages.push({page, label, group, content: preface + html});
      group.articles.push({page, label});
    }
    if (group.articles.length) groups.push(group);
  }
}

const pagesTotal = pages.length;
if (!pagesTotal) throw Error('Немає готових статей');
const author = 'Віталій Дячук';
const tags = ['психологія', 'саморегуляція', 'звички'];
const toc = groups.map(g => ({label: g.label, page: g.articles[0].page, part: g.part, articles: g.articles}));
const book = {title, subtitle, author, description, cover: 'img/cover.svg', pagesTotal, toc,
  keywords: tags, cta: {startPage: 1, continueEnabled: true}};
const catalog = JSON.parse(read(catalogFile)).filter(b => b.slug !== slug);
catalog.unshift({slug, title, subtitle, cover: `books/${slug}/${book.cover}`, tags, year: 2026,
  shortTitle: 'Перехід', status: 'online', pages: pagesTotal, pagesTotal, url: `books/${slug}/`, lang: 'uk'});

fs.mkdirSync(path.join(out, 'pages'), {recursive: true});
fs.writeFileSync(path.join(out,'book.json'), json(book));
fs.writeFileSync(catalogFile, json(catalog));
require('./render-book')({slug, book, pages, lang:'uk'});
