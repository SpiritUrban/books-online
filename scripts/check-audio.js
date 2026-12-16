const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const dir = path.resolve(__dirname, '../books/perekhid');
const book = require(path.join(dir, 'book.json'));
const script = fs.readFileSync(path.resolve(__dirname, '../assets/js/audio.js'), 'utf8');
const num = n => String(n).padStart(3, '0') + '.html';
const required = book.toc.filter(g => g.label === 'Вступ' || /^Розділ (\d+)/.test(g.label) &&
  Number(g.label.match(/\d+/)[0]) >= 8).flatMap(g => g.articles.map(entry => String(entry.page)));
const tracks = [];
for (let i=1; i<=book.pagesTotal; i++) {
  const html = fs.readFileSync(path.join(dir, 'pages', num(i)), 'utf8');
  const mp3 = path.join(dir, 'audio', num(i).replace('.html','.mp3'));
  const present = fs.existsSync(mp3);
  if (required.includes(String(i))) assert.ok(present, mp3);
  assert.equal(html.includes('assets/js/audio.js'), present);
  if (present) {
    tracks.push(String(i));
    assert.ok(html.includes(`value="${i}" selected`));
  }
}
const landing = fs.readFileSync(path.join(dir,'index.html'), 'utf8');
assert.deepEqual(Array.from(landing.matchAll(/<option value="(\d+)"/g), m => m[1]), tracks);

// Exercise playback events without relying on a system audio device.
const memory = new Map();
const library = {num, get:k=>memory.get(k), put:(k,v)=>memory.set(k,v)};
const starts = Array.from(landing.matchAll(/data-start="(\d+)"/g), match => match[1]);
assert.deepEqual(starts, book.toc.map(group =>
  group.articles.find(item => tracks.includes(String(item.page)))?.page
).filter(Boolean).map(String));

function mount(page='book-landing') {
  const select = {
    options: tracks.map(value => ({value})), length: tracks.length,
    selectedIndex: Math.max(0, tracks.indexOf(page)),
    get value() {return this.options[this.selectedIndex].value;},
    set value(v) {this.selectedIndex = tracks.indexOf(v);}
  };
  const audio = {
    duration: 90, currentTime: 0, paused: true,
    async play() {this.paused=false;}
  };
  const controls = {audio, select, input:{checked:page==='book-landing'}, '[data-restart]':{}, chapters:starts.map(start => ({dataset:{start}})), a:{}, '[role=status]':{}};
  const document = {body:{dataset:{page,slug:'perekhid'}}, querySelector:()=>({querySelector:s=>controls[s],querySelectorAll:s=>s==='[data-start]' ? controls.chapters : []})};
  vm.runInNewContext(script,{window:{library},document});
  audio.onloadedmetadata();
  return controls;
}
const first = mount();
assert.equal(first.audio.src,'audio/001.mp3');
first.audio.onended();
assert.equal(first.audio.src,'audio/002.mp3');
assert.equal(first.audio.paused,false);
first.audio.currentTime=22.8;
first.audio.ontimeupdate();
const resumed=mount();
assert.equal(resumed.audio.currentTime,22);
assert.equal(resumed.a.href,'pages/002.html');
resumed['[data-restart]'].onclick();
assert.equal(resumed.audio.src,'audio/001.mp3');
if (!tracks.includes('19')) {
  resumed.select.value='18';
  resumed.audio.onended();
  assert.equal(resumed.select.value,'18');
}
for (const button of resumed.chapters) {
  button.onclick();
  const start = button.dataset.start;
  assert.equal(resumed.audio.src, 'audio/' + start.padStart(3,'0') + '.mp3');
  const next = String(Number(start) + 1);
  resumed.audio.onended();
  assert.equal(resumed.select.value, tracks.includes(next) ? next : start);
}
// A continuous recording can cross a chapter boundary, but never a missing page.
for (const track of tracks) {
  resumed.select.value = track;
  resumed.audio.onended();
  const next = String(Number(track) + 1);
  assert.equal(resumed.select.value, tracks.includes(next) ? next : track);
}
const single=mount('3');
assert.equal(single.audio.src,'../audio/003.mp3');
single.audio.onended();
assert.equal(single.select.value,'3');
single.input.checked=true;
single.audio.onended();
assert.equal(single.a.href,'004.html');
single.select.value=tracks.at(-1);
single.select.onchange();
single.audio.onended();
assert.equal(single.select.value,tracks.at(-1));
assert.equal(mount().select.value,'1');
console.log('Аудіоплеєр перевірено. Доріжок —', tracks.length);
