(() => {
  const $ = id => document.getElementById(id);
  const buttons = document.querySelectorAll('[data-mode]');
  const id = $('inputId');
  const preview = $('linkPreview');
  const labels = document.querySelectorAll('[data-t]');
  const en = Object.fromEntries([...labels].map(el => [el.dataset.t, el.textContent]));
  const ru = {
    intro:'Поиск по ID и расчёт комиссии в Robux.',
    nav:'Поиск по ID', bundles:'Наборы', items:'Предметы', gamepass:'Геймпассы',
    open:'Открыть', copy:'Копировать', reset:'Сбросить', calc:'Калькулятор комиссии',
    fee:'Сбор 30%', gross:'Сумма до комиссии', net:'Вы получите',
    desired:'Хочу получить', required:'Нужная цена', by:'Авторы', collab:'Совместно с'
  };
  const names = {items:['Item ID','ID предмета'],bundles:['Bundle ID','ID набора'],gamepass:['Gamepass ID','ID геймпасса']};
  let mode = 'items';
  let russian = localStorage.getItem('language') === 'ru';
  let dark = localStorage.getItem('theme') === 'dark';
  const t = (a,b) => russian ? b : a;
  let timer;

  function url() {
    const value = id.value.trim();
    if (!/^\d+$/.test(value)) return '';
    const path = {items:'catalog/'+value+'/',bundles:'bundles/'+value+'/bundle',gamepass:'game-pass/'+value};
    return 'https://www.roblox.com/'+path[mode];
  }

  function updatePreview(validate = false) {
    clearTimeout(timer);
    $('btnCopy').querySelector('span').textContent = t(en.copy,ru.copy);
    const link = url();
    const invalid = !link && (validate || !!id.value.trim());
    preview.parentElement.classList.toggle('error',invalid);
    id.setAttribute('aria-invalid',String(invalid));
    preview.textContent = invalid ? t('Enter a numeric ID','Введите числовой ID') :
      link || t('Link preview will appear here','Здесь появится ссылка');
    preview.title = link;
    if (validate && invalid) id.focus();
    return link;
  }

  function render() {
    $('artwork').title = t('View artwork','Посмотреть изображение');
    $('closePoster').setAttribute('aria-label',t('Close','Закрыть'));
    document.documentElement.lang = t('en','ru');
    document.documentElement.classList.toggle('dark',dark);
    $('theme').querySelector('use').setAttribute('href',dark?'#sun':'#moon');
    $('theme').title = dark ? t('Light mode','Светлая тема') : t('Dark mode','Тёмная тема');
    $('theme').setAttribute('aria-label',$('theme').title);
    $('language').querySelector('span').textContent = t('EN','RU');
    $('language').title = t('На русский','Switch to English');
    labels.forEach(el => el.textContent = (russian ? ru : en)[el.dataset.t]);
    buttons.forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.mode === mode)));
    const [english, russianName] = names[mode];
    $('idLabel').textContent = t(english,russianName);
    id.placeholder = t('Enter '+english,'Введите '+russianName);
    updatePreview();
  }

  buttons.forEach(btn => btn.onclick = () => { mode = btn.dataset.mode; render(); });
  $('language').onclick = () => {
    russian = !russian;
    localStorage.setItem('language',t('en','ru'));
    render();
  };
  $('theme').onclick = () => {
    dark = !dark;
    localStorage.setItem('theme',dark?'dark':'light');
    render();
  };
  id.oninput = () => updatePreview();
  document.querySelector('form').onsubmit = event => {
    event.preventDefault();
    const link = updatePreview(true);
    if (link) window.open(link,'_blank','noopener');
  };
  $('btnReset').onclick = () => {
    id.value = '';
    updatePreview();
    id.focus();
  };
  $('btnCopy').onclick = async () => {
    const link = updatePreview(true);
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      $('btnCopy').querySelector('span').textContent = t('Copied!','Скопировано!');
      timer = setTimeout(() => updatePreview(),1800);
    } catch {
      window.getSelection().selectAllChildren(preview);
      $('btnCopy').querySelector('span').textContent = t('Copy manually','Скопируйте вручную');
    }
  };

  $('artwork').onclick = () => $('poster').showModal();
  $('poster').onclick = e => { if (e.target === $('poster')) $('poster').close(); };

  function bindAmount(input, output, calculate) {
    function refresh() {
      const amount = $(input).valueAsNumber;
      const result = calculate(amount);
      $(output).textContent = amount >= 0 && Number.isSafeInteger(result) ? result+' Robux' : '—';
    }
    $(input).oninput = refresh;
    refresh();
  }
  bindAmount('inputGross','netReceived',gross => Math.floor(gross * 7 / 10));
  bindAmount('inputDesiredNet','requiredGross',net => Math.ceil(net * 10 / 7));
  render();
})();
