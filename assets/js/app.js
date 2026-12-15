(() => {
  const $ = selector => document.querySelector(selector);
  const paths = {
    moon: 'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
    sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
    down:'M12 4v16m-7-7 7 7 7-7', arrow:'M3 12h18m-7-7 7 7-7 7',
    search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 16l5 5',
    filter:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    chevron:'M6 9l6 6 6-6',
    bookmark:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z',
    book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14'
  };
  const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
  document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const put = (k,v) => { try { localStorage.setItem(k,v); } catch { return false; } return true; };
  const num = n => String(n).padStart(3, '0')+'.html';
  const readPage = (slug,total) => {
    const n = Number(get('lastPage:'+slug));
    return Number.isInteger(n) && n>0 && n<=total ? n : 0;
  };
  window.library = {get, put, num, icon};
  const theme = $('#themeToggle');
  function apply(mode) {
    const dark = mode==='dark';
    document.documentElement.classList.toggle('dark',dark);
    if(theme) {
      theme.innerHTML=icon(dark?'sun':'moon');
      theme.title=dark?'Світла тема':'Темна тема';
    }
  }
  apply(get('theme:mode'));
  theme?.addEventListener('click',()=>{
    const mode=document.documentElement.classList.contains('dark')?'light':'dark';
    apply(mode);
    put('theme:mode',mode);
  });
  if($('#year')) $('#year').textContent=new Date().getFullYear();

  function saved(slug) { return get('saved:'+slug)==='1'; }
  function syncSave(button) {
    const active=saved(button.dataset.save);
    button.setAttribute('aria-pressed',String(active));
    button.title=active?'Вилучити зі збережених':'Зберегти книгу';
    button.setAttribute('aria-label',button.title+' · '+button.dataset.name);
    button.innerHTML=icon('bookmark');
  }
  let refresh = () => document.querySelectorAll('[data-save]').forEach(syncSave);
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-save]');
    if (!button) return;
    const slug=button.dataset.save;
    if (!put('saved:'+slug,saved(slug)?'0':'1')) {
      alert('Браузер не дозволяє зберігати дані на цьому пристрої.');
      return;
    }
    refresh();
    document.querySelectorAll('[data-save]').forEach(el=>{if(el.dataset.save===slug) el.focus({preventScroll:true});});
  });
  window.addEventListener('pageshow',event=>{
    if(event.persisted) { apply(get('theme:mode')); refresh(); }
  });
  window.addEventListener('storage',()=>{apply(get('theme:mode'));refresh();});

  if(document.body.dataset.page==='book-landing') {
    const {slug,total}=document.body.dataset;
    refresh=()=>{
      document.querySelectorAll('[data-save]').forEach(syncSave);
      const last=readPage(slug,+total);
      const resume=$('#continueReading');
      resume.hidden=!last;
      $('#toc [aria-current]')?.removeAttribute('aria-current');
      if (!last) return;
      const href='pages/'+num(last);
      resume.href=href;
      resume.textContent='Продовжити · с. '+last;
      const current=$('#toc a[href="'+href+'"]');
      if(current) {
        if(current.closest('details')) current.closest('details').open=true;
        current.setAttribute('aria-current','page');
      }
    };
    refresh();
    return;
  }
  if(!$('#booksGrid')) { refresh(); return; }

  const grid=$('#booksGrid'), search=$('#search'), filter=$('#tagFilter');
  const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const normalize=s=>s.toLowerCase().replace(/[’'ʼ]/g,'');
  function card(b,q) {
    const last=readPage(b.slug,b.pages);
    const progress=Math.round(last/b.pages*100);
    const title=escape(b.shortTitle||b.title);
    const hits=q?b.entries.filter(a=>normalize(a.label).includes(q)):[];
    const results=hits.length?`<details class="matches" open><summary>У змісті · ${hits.length}</summary>
      ${hits.map(a=>`<a href="${b.url}pages/${num(a.page)}">${escape(a.label)}</a>`).join('')}</details>`:'';
    return `<article class="book-card">
      <a href="${b.url}" class="cover"><img src="${b.cover}" alt="${title}" width="400" height="600"></a>
      <div class="card-info">
        <div class="meta">${b.lang==='uk'?'Українська':'Російська'} <span>·</span> ${b.pages} стор.</div>
        <h3><a href="${b.url}" lang="${b.lang}">${title}</a></h3>
        <p>${escape(b.summary||b.subtitle)}</p>
        ${last?`<div class="progress" aria-label="Прочитано ${progress}%"><span style="width:${progress}%"></span></div>`:''}
        <div class="card-links"><a href="${b.url}pages/${num(last||1)}">${icon('book')}${last?'Продовжити · '+last:'Читати'}</a><a href="${b.url}#toc">Зміст ${icon('arrow')}</a></div>
      </div>
      <button class="icon save" data-save="${b.slug}" data-name="${title}"></button>${results}
    </article>`;
  }
  async function init(){
    const list=await fetch('data/books.json').then(r=>r.json());
    await Promise.all(list.map(async b=>{
      b.url='books/'+b.slug+'/';
      try {
        const meta=await fetch(b.url+'book.json').then(r=>r.json());
        b.entries=meta.toc.flatMap(g=>g.articles?[g,...g.articles]:[g]).filter(a=>a.page<=b.pages);
      } catch { b.entries=[]; }
    }));
    for(const t of new Set(list.flatMap(b=>b.tags))) filter.add(new Option(t,t));
    refresh=()=>{
      const latest=list.filter(b=>readPage(b.slug,b.pages)).sort((a,b)=>Number(get('lastVisit:'+b.slug))-Number(get('lastVisit:'+a.slug)))[0];
      const cta=$('#continueReadingBtn');
      if(latest){
        const n=readPage(latest.slug,latest.pages);
        cta.href=latest.url+'pages/'+num(n);
        cta.innerHTML='Продовжити читання '+icon('arrow');
        cta.title=latest.title+' · '+n;
      }
      const q=normalize(search.value.trim());
      const onlySaved=location.hash==='#saved';
      const section=onlySaved?'#saved':location.hash==='#author'?'#author':'#catalog';
      document.querySelectorAll('.tabs a').forEach(a=>a.getAttribute('href')===section?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
      const books=list.filter(b=>(!onlySaved||saved(b.slug))&&(!filter.value||b.tags.includes(filter.value))&&
        normalize([b.title,b.subtitle,b.summary,b.shortTitle,...b.tags,...b.entries.map(a=>a.label)].join(' ')).includes(q));
      $('#shelfTitle').textContent=onlySaved?'Збережені':'Усі книги';
      $('#count').textContent=books.length;
      const count=list.filter(b=>saved(b.slug)).length;
      $('#savedCount').textContent=count?' · '+count:'';
      grid.innerHTML=books.map(b=>card(b,q)).join('')||`<div class="empty">${onlySaved&&!count?'Збережіть книгу за допомогою закладки на обкладинці.':'За цим запитом нічого не знайдено.'} <button id="reset">Показати всі книги</button></div>`;
      grid.querySelectorAll('[data-save]').forEach(syncSave);
      $('#reset')?.addEventListener('click',()=>{search.value='';filter.value='';location.hash='catalog';refresh();});
    };
    function changeSection(){
      search.value='';filter.value='';refresh();
      if(location.hash==='#saved') $('#catalog').scrollIntoView();
    }
    search.addEventListener('input',refresh);
    filter.addEventListener('change',refresh);
    window.addEventListener('hashchange',changeSection);
    changeSection();
  }
  init().catch(()=>grid.innerHTML='<p>Не вдалося завантажити каталог. <a href="./">Спробувати ще раз</a></p>');
})();
