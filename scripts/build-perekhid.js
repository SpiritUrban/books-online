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
const fileName = n => String(n).padStart(3, '0') + '.html';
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
  status: 'online', pages: pagesTotal, pagesTotal, url: `books/${slug}/`, lang: 'uk'});

function layout(label, main, page = 0) {
  const root = page ? '../../../' : '../../';
  return `<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(label)} · ${page ? title : 'VITALIK BOOKS'}</title>
<meta name="description" content="${esc(page ? label + ' — ' + subtitle : description)}">
<link rel="stylesheet" href="${root}assets/css/base.css">
<link rel="stylesheet" href="${page ? '../' : ''}book.css">
<script defer src="${root}assets/js/app.js"></script>
${page ? '<script defer src="../../../assets/js/reader.js"></script>' : ''}
</head>
<body data-slug="${slug}" data-page="${page || 'book-landing'}" data-static-book data-total="${pagesTotal}">
<header class="site-header"><div class="container header-inner">
<div class="brand"><a id="homeLink" href="${root}">VITALIK BOOKS</a></div>
<nav class="actions">${page ? '<a class="btn btn-ghost" href="../#toc">Зміст</a><button id="fontMinus" class="btn btn-ghost" aria-label="Зменшити шрифт">A−</button><button id="fontPlus" class="btn btn-ghost" aria-label="Збільшити шрифт">A+</button>' : '<a href="../../#catalog" class="btn btn-ghost">Каталог</a>'}
<button id="themeToggle" class="btn btn-ghost" aria-label="Змінити тему">◐</button></nav>
</div></header>
${main}
<footer class="container footer-inner"><span>${author} · ${title}</span><a id="toTop" href="#">Нагору ↑</a></footer>
</body>
</html>
`;
}

const contents = toc.map((g,i) => `${g.part && g.part !== toc[i-1]?.part ? '<h3>'+esc(g.part)+'</h3>' : ''}
<details id="section-${g.page}">
<summary>${esc(g.label)} <small>${g.page}–${g.articles.at(-1).page}</small></summary>
<ol start="${g.page}">${g.articles.map(a => `<li><a href="pages/${fileName(a.page)}">${esc(a.label)}</a></li>`).join('\n')}</ol>
</details>`).join('\n');

fs.mkdirSync(path.join(out, 'pages'), {recursive: true});
fs.writeFileSync(path.join(out,'book.json'), json(book));
fs.writeFileSync(catalogFile, json(catalog));
fs.writeFileSync(path.join(out,'index.html'), layout(title, `<main class="container">
<section class="book-intro">
<img src="${book.cover}" width="600" height="900" alt="Обкладинка книги «${title}»">
<div><div class="eyebrow">Книга в роботі · Українською</div>
<h1>${title}</h1><p class="subtitle">${esc(subtitle)}</p><p>${esc(description)}</p>
<p class="small">${author} · Доступно сторінок — ${pagesTotal}</p>
<div class="buttons"><a class="btn" href="pages/001.html">Читати з початку</a>
<a id="continueReading" class="btn btn-ghost" hidden>Продовжити</a><a href="#toc">До змісту ↓</a></div></div>
</section>
<section id="toc"><h2>Зміст</h2>${contents}</section></main>`));

for (const {page,label,group,content} of pages) {
  const prev = page > 1 ? `<a id="prevBtn" class="btn btn-ghost" href="${fileName(page-1)}">← Назад</a>` : '';
  const next = page < pagesTotal ? `<a id="nextBtn" class="btn" href="${fileName(page+1)}">Далі →</a>` : '<a class="btn" href="../#toc">До змісту</a>';
  const article = `<main class="container reading">
<a class="eyebrow" href="../">${title}</a> · ${esc(group.label)}
<div class="meter">Сторінка <span id="readerPage">${page}</span> із ${pagesTotal}
<progress value="${page}" max="${pagesTotal}" aria-label="Прогрес читання"></progress></div>
<article class="reader-article"><h1>${esc(label)}</h1>
${content}</article>
${page === pagesTotal ? '<p>Ви прочитали всі доступні сторінки. Книга ще пишеться.</p>' : ''}
<nav class="reader-nav">${prev}${next}</nav>
${page < pagesTotal ? '<p class="small">Далі — '+esc(pages[page].label)+'</p>' : ''}</main>`;
  fs.writeFileSync(path.join(out,'pages',fileName(page)),layout(label,article,page));
}
console.log(`${title} · ${pagesTotal} сторінок`);
