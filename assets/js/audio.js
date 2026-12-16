(() => {
  const {slug, page} = document.body.dataset;
  const {get, put, num} = window.library;
  const panel = document.querySelector('.narration');
  const audio = panel.querySelector('audio');
  const list = panel.querySelector('select');
  const continuous = panel.querySelector('input');
  const link = panel.querySelector('a');
  const status = panel.querySelector('[role=status]');
  const landing = page === 'book-landing';
  const key = 'listening:' + slug;
  const [saved, offset] = (get(key) || '').split('/');
  if (landing && Array.from(list.options).some(o => o.value === saved)) list.value = saved;

  function load(seconds = 0) {
    const track = list.value;
    status.textContent = '';
    link.hidden = !landing && track === page;
    link.href = (landing ? 'pages/' : '') + num(track);
    link.textContent = 'Читати сторінку ' + track;
    audio.src = (landing ? '' : '../') + 'audio/' + track.padStart(3, '0') + '.mp3';
    audio.onloadedmetadata = () => {
      if (seconds > 0 && seconds < audio.duration) audio.currentTime = seconds;
    };
  }

  function start() {
    load();
    audio.play().catch(error => {
      if (error.name === 'NotAllowedError') status.textContent = 'Натисніть ▶ для продовження.';
    });
  }

  panel.querySelectorAll('[data-start]').forEach(button => {
    button.onclick = () => {
      list.value = button.dataset.start;
      continuous.checked = true;
      start();
    };
  });
  panel.querySelector('[data-restart]').onclick = () => {
    list.value = landing ? list.options[0].value : page;
    start();
  };
  list.onchange = start;
  audio.onerror = () => { status.textContent = 'Не вдалося завантажити аудіо. Спробуйте ще раз.'; };
  audio.ontimeupdate = () => {
    if (!audio.paused) put(key, list.value + '/' + Math.floor(audio.currentTime));
  };
  audio.onended = () => {
    const next = list.selectedIndex + 1;
    const advance = continuous.checked && next < list.length &&
      Number(list.options[next].value) === Number(list.value) + 1;
    put(key, advance ? list.options[next].value + '/0' : '');
    if (advance) {
      list.selectedIndex = next;
      start();
    } else {
      status.textContent = continuous.checked && next < list.length
        ? 'Наступну сторінку ще не озвучено. Інші записи доступні у списку.'
        : next === list.length ? 'Кінець доступного аудіо.' : 'Сторінку прослухано.';
    }
  };
  load(saved === list.value ? Number(offset) : 0);
})();
