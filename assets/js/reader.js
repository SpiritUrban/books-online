(() => {
  const {get,put,num}=window.library;
  const {slug,page}=document.body.dataset;
  const $=selector=>document.querySelector(selector);
  const article=$('.reader-article');
  if (!article) {
    // Original links to unfinished textbook pages remain reachable.
    const content=$('#reader-content');
    content.classList.add('container');
    const link=document.createElement('a');
    link.href='../#toc';
    link.textContent='← До змісту книги';
    content.prepend(link);
    return;
  }

  function remember(){
    put('lastPage:'+slug,page);
    put('lastVisit:'+slug,Date.now());
  }
  remember();
  window.addEventListener('pageshow',e=>{if(e.persisted) remember();});

  function resize(step){
    const current=Number(get('reader:font'))||1;
    const factor=Math.min(1.5,Math.max(.8,Math.round((current+step)*100)/100));
    article.style.setProperty('--size',1.21*factor+'rem');
    $('#fontMinus').disabled=factor<=.8;
    $('#fontPlus').disabled=factor>=1.5;
    if(step) put('reader:font',factor);
  }
  resize(0);
  $('#fontMinus').onclick=()=>resize(-.05);
  $('#fontPlus').onclick=()=>resize(.05);

  const drawer=$('dialog');
  const current=$('#toc a[href="'+num(page)+'"]');
  current?.setAttribute('aria-current','page');
  if(current?.closest('details')) current.closest('details').open=true;
  if(drawer.showModal) {
    $('.toc-link').onclick=e=>{
      e.preventDefault();
      drawer.showModal();
      if(current) drawer.scrollTop=Math.max(0,current.getBoundingClientRect().top+drawer.scrollTop-130);
    };
    drawer.onclick=e=>{if(e.clientX<drawer.getBoundingClientRect().left) drawer.close();};
  }
  const keys={ArrowLeft:'#prevBtn',ArrowRight:'#nextBtn',t:'#themeToggle','+':'#fontPlus','=':'#fontPlus','-':'#fontMinus'};
  window.addEventListener('keydown',e=>{
    if(drawer.open||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('.table-scroll,audio,input,textarea,select')) return;
    if(Object.hasOwn(keys,e.key)) $(keys[e.key])?.click();
  });
})();
