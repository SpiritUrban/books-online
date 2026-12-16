const {execFileSync} = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const run = (command, args) => execFileSync(command, args, {cwd:root, stdio:'inherit'});
const build = () => run(process.execPath, ['scripts/build-perekhid.js']);
const chapter = process.argv[2];
if (!/^[1-9]\d*$/.test(chapter) || process.argv.length !== 3) {
  throw Error('Вкажіть номер розділу, наприклад npm run audio:chapter -- 8');
}
build();
const group = require('../books/perekhid/book.json').toc.find(g => g.label.startsWith('Розділ ' + chapter + '.'));
if (!group?.articles.length) throw Error('Розділ ще не готовий або відсутній у змісті');
const pages = group.articles.map(item => String(item.page));
console.log(group.label, pages.join(', '));
run(path.resolve(root, '../cozycast-ps/.venv/bin/python'), ['scripts/audio-perekhid.py', ...pages]);
for (const page of pages) {
  const file = 'books/perekhid/audio/' + page.padStart(3, '0') + '.mp3';
  run('ffmpeg', ['-v', 'error', '-xerror', '-i', file, '-f', 'null', '-']);
}
build();
run(process.execPath, ['scripts/check-perekhid.js']);
run(process.execPath, ['scripts/check-audio.js']);
