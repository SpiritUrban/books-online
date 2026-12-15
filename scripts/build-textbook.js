const fs = require('node:fs');
const path = require('node:path');
const slug = 'uchebnik-novoe-programmirovanie-ii';
const dir = path.resolve(__dirname, '../books', slug);
const book = require(path.join(dir,'book.json'));
const pages = book.toc.map(({page, label}) => ({
  page, label,
  content: fs.readFileSync(path.join(dir,'chapters', String(page).padStart(3,'0')+'.html'),'utf8')
}));
require('./render-book')({slug, book, pages, lang:'ru'});
