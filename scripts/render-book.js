const fs = require('node:fs');
const path = require('node:path');
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fileName = n => String(n).padStart(3,'0')+'.html';

module.exports = function renderBook({slug, book, pages, lang}) {
  const {title, subtitle, description, cover, author, toc, pagesTotal} = book;
  if (pages.length !== pagesTotal) throw Error('Кількість сторінок не збігається зі змістом');
  const dir = path.resolve(__dirname, '../books', slug);
  const tracks = pages.filter(({page}) =>
    fs.existsSync(path.join(dir, 'audio', fileName(page).replace('.html', '.mp3'))));
  function player(current = 0) {
    if (!tracks.length || (current && !tracks.some(t => t.page === current))) return '';
    const groups = toc.map(group => ({
      label: group.label,
      items: tracks.filter(t => group.articles?.some(a => a.page === t.page) || (!group.articles && group.page === t.page))
    })).filter(g => g.items.length);
    const option = ({page,label}) =>
      `<option value="${page}"${current===page?' selected':''}>${page}. ${esc(label)}</option>`;
    const options = groups.length ? groups.map(({label,items}) =>
      `<optgroup label="${esc(label)}">${items.map(option).join('')}</optgroup>`).join('') : tracks.map(option).join('');
    const shortcuts = current ? '' : groups.map(({label,items}) => {
      const name = label.split('.')[0].toLowerCase();
      return `<button type="button" data-start="${items[0].page}">Слухати ${esc(name)}</button>`;
    }).join('');
    const scope = tracks.length === pagesTotal ? 'Слухати книгу' : 'Аудіокнига';
    return `
<section class="narration" aria-label="Аудіокнига">
<strong>${current?'Слухати сторінку':scope}</strong>
<small>Емілі · ШІ-озвучення · ${tracks.length} стор.</small>
${shortcuts && groups.length > 4 ? `<details class="audio-chapters"><summary>Слухати з розділу</summary><div>${shortcuts}</div></details>` : shortcuts}<select aria-label="Сторінка для прослуховування">${options}</select>
<audio controls preload="metadata" aria-label="Відтворення аудіокниги"></audio>
<label><input type="checkbox"${current?'':' checked'}> Слухати далі автоматично</label>
<a hidden>Читати сторінку</a>
<button type="button" data-restart>З початку ${current?'сторінки':'аудіокниги'}</button>
<span role="status"></span>
</section>
<script defer src="${current?'../../../':'../../'}assets/js/audio.js"></script>`;
  }
  const save = `<button class="icon" data-save="${slug}" data-name="${esc(title)}" aria-label="Зберегти книгу"></button>`;
  const contents = toc.map((g,i) => {
    if (!g.articles) return `<a class="chapter" lang="${lang}" href="pages/${fileName(g.page)}">${esc(g.label)} →</a>`;
    const part = g.part && g.part!==toc[i-1]?.part ? '<h3>'+esc(g.part)+'</h3>' : '';
    return `${part}
<details>
<summary>${esc(g.label)} <small>${g.page}–${g.articles.at(-1).page}</small></summary>
<ol start="${g.page}">${g.articles.map(a=>`<li><a href="pages/${fileName(a.page)}">${esc(a.label)}</a></li>`).join('\n')}</ol>
</details>`;
  }).join('\n');

  function layout(label, main, page=0) {
    const root=page?'../../../':'../../';
    const controls=page?`<a class="toc-link" href="../#toc">Зміст</a>
<button id="fontMinus" aria-label="Зменшити шрифт">A−</button>
<button id="fontPlus" aria-label="Збільшити шрифт">A+</button>`:'<a href="../../#catalog">Усі книги</a>'+save;
    return `<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(label)} · ${page?esc(title):'Vitalik Books'}</title>
<meta name="description" content="${esc(page? label+' — '+subtitle:description)}">
<link rel="icon" href="${root}assets/img/mark.svg">
<link rel="stylesheet" href="${root}assets/css/base.css">
<link rel="stylesheet" href="${root}assets/css/book.css">
<script defer src="${root}assets/js/app.js"></script>
${page?'<script defer src="../../../assets/js/reader.js"></script>':''}
</head>
<body data-slug="${slug}" data-page="${page||'book-landing'}" data-total="${pagesTotal}">
<header class="site-header"><div class="container header-inner">
<a class="brand" href="${root}" aria-label="Vitalik Books"><img src="${root}assets/img/mark.svg" alt=""><span>Vitalik Books</span></a>
<nav class="actions">${controls}
<button id="themeToggle" class="icon" aria-label="Змінити тему"></button></nav>
</div></header>
${main}
<footer class="container footer-inner"><span>© ${author}</span><a href="#">Нагору ↑</a></footer>
</body>
</html>
`;
  }

  const intro=`<main class="container landing">
<section class="book-intro">
<div class="cover"><img src="${cover}" width="600" height="900" alt="${esc(title)}"></div>
<div>
<div class="meta">Книга в роботі · ${lang==='uk'?'Українська':'Російська'} · ${pagesTotal} стор.</div>
<h1 lang="${lang}">${esc(title)}</h1>
<p class="subtitle" lang="${lang}">${esc(subtitle)}</p>
<p lang="${lang}">${esc(description)}</p>
<div class="buttons"><a id="continueReading" class="btn" hidden>Продовжити</a>
<a class="btn" href="pages/001.html">Читати з початку <span data-icon="arrow"></span></a><a href="#toc">До змісту ↓</a></div>${player()}
</div></section>
<section id="toc"><h2>Зміст</h2>${contents}</section>
</main>`;
  fs.writeFileSync(path.join(dir,'index.html'),layout(title,intro));
  for(const {page,label,group,content} of pages){
    const prev=page>1?`<a id="prevBtn" class="btn btn-ghost" href="${fileName(page-1)}">← Назад</a>`:'';
    const next=page<pagesTotal?`<a id="nextBtn" class="btn" href="${fileName(page+1)}">Далі →</a>`:'<a class="btn" href="../#toc">До змісту</a>';
    const article=`<main class="container reading">
<a class="kicker" href="../" lang="${lang}">${esc(title)}</a>${group?' · '+esc(group.label):''}
<div class="meter">Сторінка ${page} із ${pagesTotal}
<progress value="${page}" max="${pagesTotal}" aria-label="Прогрес читання"></progress></div>${player(page)}
<article class="reader-article" lang="${lang}"><h1>${esc(label)}</h1>
${content}</article>
${page===pagesTotal?'<p>Ви прочитали всі доступні сторінки. Книга ще пишеться.</p>':''}
<nav class="reader-nav">${prev}${next}</nav>
${page<pagesTotal?'<p class="small">Далі — '+esc(pages[page].label)+'</p>':''}
</main>
<dialog aria-labelledby="drawer-title">
<div class="drawer-header"><h2 id="drawer-title">Зміст</h2><form method="dialog"><button class="icon" aria-label="Закрити">×</button></form></div>
<nav id="toc">${contents.replaceAll('href="pages/','href="')}</nav>
</dialog>`;
    fs.writeFileSync(path.join(dir,'pages',fileName(page)),layout(label,article,page));
  }
  console.log(`${title} · Сторінок — ${pagesTotal}`);
};
