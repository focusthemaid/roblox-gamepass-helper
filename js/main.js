window.parseGamepass=function(text){
  const value=text.trim();
  if(/^[1-9]\d{0,15}$/.test(value))return value;
  try{
    const parsed=new URL(/^https?:\/\//i.test(value)?value:'https://'+value);
    if(parsed.origin===location.origin&&parsed.pathname===location.pathname)return parsed.hash.match(/^#check\/([1-9]\d{0,15})$/)?.[1];
    if(!['roblox.com','www.roblox.com','create.roblox.com'].includes(parsed.hostname))return;
    return parsed.pathname.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:game-pass|dashboard\/creations\/experiences\/\d+\/passes)\/([1-9]\d{0,15})(?:\/|$)/i)?.[1];
  }catch{return;}
};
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
  const palettes = {
    light:['Light','Светлая'], mint:['Mint','Мята'],
    sakura:['Sakura','Сакура'], sand:['Sand','Песок'],
    dark:['Dark','Тёмная'], violet:['Amethyst','Аметист'],
    lagoon:['Lagoon','Лагуна'], ember:['Ember','Угли'],
    auto:['System','Как в системе']
  };
  const systemDark=matchMedia('(prefers-color-scheme: dark)');
  const menu=$('themes'), trigger=$('theme');
  let theme=localStorage.getItem('theme');
  const themeKey='vetalThemes';
  let savedThemes=JSON.parse(localStorage.getItem(themeKey)||'[]');
  const selectedTheme=()=>savedThemes.find(x=>x.id===theme);
  if(!Object.hasOwn(palettes,theme)&&!selectedTheme())theme='light';
  const t = (a,b) => russian ? b : a;
  let timer;

  function url() {
    const value = mode==='gamepass'?window.parseGamepass(id.value):id.value.trim();
    if (!value||!/^\d+$/.test(value)) return '';
    if(mode==='gamepass'&&location.hostname.endsWith('.github.io'))return new URL('#check/'+value,location.href).href;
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
    preview.textContent = invalid ? mode==='gamepass'?t('Enter an ID or pass link','Введите ID или ссылку на геймпасс'):t('Enter a numeric ID','Введите числовой ID') :
      link || t('Link preview will appear here','Здесь появится ссылка');
    preview.title = link;
    if (validate && invalid) id.focus();
    return link;
  }

  function render() {
    $('artwork').title = t('View artwork','Посмотреть изображение');
    $('closePoster').setAttribute('aria-label',t('Close','Закрыть'));
    document.documentElement.lang = t('en','ru');
    applyTheme();
    $('language').querySelector('span').textContent = t('EN','RU');
    $('language').title = t('На русский','Switch to English');
    labels.forEach(el => el.textContent = (russian ? ru : en)[el.dataset.t]);
    buttons.forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.mode === mode)));
    const [english, russianName] = names[mode];
    $('idLabel').textContent = t(english,russianName);
    id.inputMode=mode==='gamepass'?'text':'numeric';
    id.placeholder = mode==='gamepass'?t('ID or link','ID или ссылка'):t('Enter '+english,'Введите '+russianName);
    updatePreview();
  }

  buttons.forEach(btn => btn.onclick = () => { mode = btn.dataset.mode; render(); });
  $('language').onclick = () => {
    russian = !russian;
    localStorage.setItem('language',t('en','ru'));
    render();
  };
  const root=document.documentElement;
  const fields={
    bg:['Background','Фон'],paper:['Cards','Карточки'],ink:['Text','Текст'],
    muted:['Secondary text','Подписи'],primary:['Buttons','Кнопки'],
    accent:['Accent','Акцент'],sky:['Glow','Подсветка']
  };
  const choices=document.createElement('div'), editor=document.createElement('div');
  editor.id='themeEditor';editor.hidden=true;
  menu.append(choices,editor);
  const hex=value=>value.length===4?'#'+[...value.slice(1)].map(c=>c+c).join(''):value;
  function luminance(color){
    const [r,g,b]=color.slice(1).match(/../g).map(pair=>{
      const n=parseInt(pair,16)/255;
      return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;
    });
    return .2126*r+.7152*g+.0722*b;
  }
  function paint(colors){
    for(const key of Object.keys(fields)){
      if(colors)root.style.setProperty('--'+key,colors[key]);
      else root.style.removeProperty('--'+key);
    }
    root.style.removeProperty('--onPrimary');
    if(colors){
      root.classList.toggle('dark',luminance(colors.paper)<.18);
      root.style.setProperty('--onPrimary',luminance(colors.primary)>.179?'#000':'#fff');
    }
  }
  function selectTheme(key){
    theme=key;
    localStorage.setItem('theme',theme);
    applyTheme();
    toggleMenu(false);
    trigger.focus({preventScroll:true});
  }
  function applyTheme(){
    const saved=selectedTheme();
    const palette=saved?'custom':theme==='auto'?(systemDark.matches?'dark':'light'):theme;
    root.dataset.theme=palette;
    root.classList.toggle('dark',['dark','violet','lagoon','ember'].includes(palette));
    paint(saved?.colors);
    $('themeTitle').textContent=t('Appearance','Оформление');
    trigger.title=t('Theme','Тема')+' · '+(saved?.name??t(...palettes[theme]));
    trigger.setAttribute('aria-label',trigger.title);
    choices.replaceChildren();
    const create=document.createElement('button');
    create.className='createTheme';
    create.textContent=t('+ Create theme','+ Создать тему');
    create.onclick=()=>editTheme();
    choices.append(create);
    for(const item of [...savedThemes,...Object.keys(palettes).map(id=>({id,name:t(...palettes[id])}))]){
      const row=document.createElement('div'),option=document.createElement('button');
      row.className='themeRow';
      option.dataset.choice=item.id;
      option.innerHTML='<i aria-hidden="true"></i><span></span>';
      option.lastElementChild.textContent=item.name;
      option.setAttribute('aria-pressed',String(item.id===theme));
      option.onclick=()=>selectTheme(item.id);
      row.append(option);
      if(item.colors){
        option.style.setProperty('--sample',item.colors.paper);
        option.style.setProperty('--stripe',item.colors.primary);
        const edit=document.createElement('button');
        edit.textContent='✎';
        edit.title=t('Edit','Изменить')+' · '+item.name;
        edit.setAttribute('aria-label',edit.title);
        edit.onclick=()=>editTheme(item);
        row.append(edit);
      }
      choices.append(row);
    }
  }
  function editTheme(item){
    const style=getComputedStyle(root);
    const colors=Object.fromEntries(Object.keys(fields).map(key=>[key,hex(style.getPropertyValue('--'+key).trim())]));
    Object.assign(colors,item?.colors);
    menu.classList.add('editing');
    editor.hidden=false;
    menu.scrollTop=0;
    editor.innerHTML='<strong>'+t('Theme editor','Редактор темы')+'</strong><input maxlength="28" required><div class="swatches"></div><small role="status"></small><div class="themeActions"><button></button><button></button></div>';
    const name=editor.querySelector('input'), status=editor.querySelector('small');
    name.placeholder=t('Theme name','Название темы');
    name.setAttribute('aria-label',name.placeholder);
    name.value=item?.name??t('My theme ','Моя тема ')+(savedThemes.length+1);
    name.oninput=()=>name.setCustomValidity('');
    const preview=()=>{
      paint(colors);
      const contrast=(a,b)=>{
        const x=luminance(a),y=luminance(b);
        return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
      };
      status.textContent=Math.min(contrast(colors.ink,colors.paper),contrast(colors.ink,colors.bg),contrast(colors.muted,colors.paper),contrast(colors.accent,colors.paper))<4.5?
        t('Low contrast. Check text readability.','Низкий контраст. Проверьте читаемость текста.'):'';
    };
    root.dataset.theme='custom';
    for(const [key,label] of Object.entries(fields)){
      const row=document.createElement('div');
      row.innerHTML='<span></span><input type="text" maxlength="7" required pattern="#?[0-9a-fA-F]{6}"><input type="color">';
      row.firstChild.textContent=t(...label);
      const [code,picker]=row.querySelectorAll('input');
      code.setAttribute('aria-label',t(...label)+' HEX');
      picker.setAttribute('aria-label',t(...label));
      picker.value=code.value=colors[key];
      picker.oninput=()=>{colors[key]=code.value=picker.value;preview();};
      code.oninput=()=>{
        if(!code.validity.valid)return;
        colors[key]=picker.value='#'+code.value.replace('#','');
        preview();
      };
      editor.querySelector('.swatches').append(row);
    }
    const [cancel,save]=editor.querySelectorAll('button');
    cancel.textContent=t('Cancel','Отмена');
    cancel.onclick=()=>{closeEditor();choices.firstChild.focus();};
    const commit=(next,key)=>{
      try{localStorage.setItem(themeKey,JSON.stringify(next));}
      catch{status.textContent=t('Unable to save','Не удалось сохранить');return;}
      savedThemes=next;
      editor.hidden=true;menu.classList.remove('editing');
      selectTheme(key);
    };
    save.textContent=t('Save','Сохранить');
    save.onclick=()=>{
      const title=name.value.trim();
      if(!title||savedThemes.some(x=>x.id!==item?.id&&x.name.toLowerCase()===title.toLowerCase()))
        name.setCustomValidity(t('Enter a unique name','Введите уникальное название'));
      for(const field of editor.querySelectorAll('input'))if(!field.reportValidity())return;
      const entry={name:title,id:item?.id??'custom-'+Date.now(),colors};
      commit([entry,...savedThemes.filter(x=>x.id!==entry.id)],entry.id);
    };
    if(item){
      const remove=document.createElement('button');
      remove.textContent=t('Delete theme','Удалить тему');
      remove.onclick=()=>{
        if(confirm(t('Delete theme? ','Удалить тему? ')+item.name))
          commit(savedThemes.filter(x=>x.id!==item.id),item.id===theme?'auto':theme);
      };
      editor.append(remove);
    }
    preview();name.select();
  }
  function closeEditor(){
    if(editor.hidden)return;
    editor.hidden=true;
    menu.classList.remove('editing');
    applyTheme();
  }
  function toggleMenu(open){
    if(!open)closeEditor();
    menu.hidden=!open;
    trigger.setAttribute('aria-expanded',String(open));
    if(open){
      choices.firstChild.focus({preventScroll:true});
      menu.scrollTop=0;
    }
  }
  trigger.onclick=()=>toggleMenu(menu.hidden);
  systemDark.addEventListener('change',()=>{if(theme==='auto'&&editor.hidden)applyTheme();});
  document.addEventListener('keydown',e=>{
    if(menu.hidden)return;
    if(e.key==='Escape'){toggleMenu(false);trigger.focus();}
    if(editor.hidden&&['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault();
      const options=[...choices.querySelectorAll('button')];
      options[(options.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1)+options.length)%options.length].focus();
    }
  });
  for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{
    if(!menu.hidden&&!trigger.parentElement.contains(e.target))toggleMenu(false);
  });
  id.oninput = () => updatePreview();
  document.querySelector('form').onsubmit = event => {
    event.preventDefault();
    const link = updatePreview(true);
    if(link&&mode==='gamepass')location.hash='check/'+window.parseGamepass(id.value);
    else if(link)window.open(link,'_blank','noopener');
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

// Local calendar, independent of the selected color palette.
(() => {
  function occasion(date) {
    const m=date.getMonth()+1,d=date.getDate();
    if((m===12&&d===31)||(m===1&&d===1))return 'newyear';
    if(m===2&&d===23)return 'defender';
    if(m===9&&d===1)return 'school';
    if(m===3&&d===8)return 'flowers';
    return ['winter','spring','summer','fall'][Math.floor(m%12/3)];
  }
  const descriptions={
    winter:['Winter','Зима','Snowfall','Снегопад','❄'],
    spring:['Spring','Весна','Petals','Лепестки','✿'],
    summer:['Summer','Лето','Fireflies','Светлячки','☀'],
    fall:['Autumn','Осень','Falling leaves','Листопад','🍁'],
    newyear:['Happy New Year!','С Новым годом!','Fireworks & snow','Салюты и снег','✦'],
    defender:['February 23','23 февраля','Stars','Звёзды','★'],
    school:['Back to school','День знаний','School supplies','Канцелярия','✎'],
    flowers:['March 8','8 марта','Petals','Лепестки','✿']
  };
  const $=id=>document.getElementById(id);
  const hero=document.querySelector('.hero');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const menu=$('themes');
  $('themeTitle').insertAdjacentHTML('afterend','<div class="seasonOptions"><label><span></span><input type="checkbox" role="switch" id="seasonOn"></label><label><span></span><input type="checkbox" role="switch" id="motionOn"></label></div>');
  const enabled=$('seasonOn'),motion=$('motionOn');
  enabled.checked=localStorage.getItem('seasonDecor')!=='off';
  const likesMotion=()=>localStorage.getItem('seasonMotion')===null?!reduce.matches:localStorage.getItem('seasonMotion')==='on';
  motion.checked=likesMotion();
  const badge=document.createElement('span');
  badge.className='seasonBadge';
  hero.querySelector('h1').before(badge);
  const layer=(parent,cls)=>{
    const canvas=document.createElement('canvas');
    canvas.className=cls;
    canvas.setAttribute('aria-hidden','true');
    parent.append(canvas);
    return canvas.getContext('2d');
  };
  const art=layer(hero,'seasonArt'),fx=layer(document.body,'seasonFX');
  const tau=Math.PI*2;
  let kind,frame=0,last=0,particles=[],width,height,midnight;
  function fit(ctx,w,h){
    const scale=Math.min(2,window.devicePixelRatio||1);
    ctx.canvas.width=Math.round(w*scale);
    ctx.canvas.height=Math.round(h*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
  }
  function disk(c,x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function stroke(c,points,color,w=1){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.stroke();
  }
  function shape(c,points,color){
    c.fillStyle=color;c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();c.fill();
  }
  function star(c,r,n,color){
    const pts=[];
    for(let i=0;i<2*n;i++){
      const a=i*Math.PI/n-Math.PI/2,len=r*(i%2?.4:1);
      pts.push([Math.cos(a)*len,Math.sin(a)*len]);
    }
    shape(c,pts,color);
  }
  function flake(c,r,color){
    c.save();c.lineCap='round';
    for(let i=0;i<6;i++){
      c.rotate(tau/6);
      stroke(c,[[0,0],[0,r]],color,r*.105);
      stroke(c,[[-r*.23,r*.8],[0,r*.56],[r*.23,r*.8]],color,r*.105);
    }
    c.restore();
  }
  function leaf(c,size,col){
    c.save();c.scale(size/10,size/10);
    shape(c,[[0,-11],[3,-5],[6,-7],[5,-1],[10,-3],[8,2],[10,3],[3,7],[0,6],[-6,7],[-5,4],[-10,1],[-8,-2],[-4,-1],[-5,-6],[-2,-5]],col);
    stroke(c,[[0,10],[0,-6]],'#864025',.8);c.restore();
  }
  function blossom(c,x,y,size){
    c.save();c.translate(x,y);
    for(let i=0;i<5;i++){
      c.rotate(tau/5);disk(c,0,size*.58,size*.47,'#ffaecb');
      disk(c,0,size*.45,size*.28,'#ffdeec');
    }
    disk(c,0,0,size*.26,'#ffb52e');c.restore();
  }
  function pencil(c,r){
    c.save();c.scale(r/10,r/10);
    c.fillStyle='#ffbb32';c.fillRect(-3,-10,6,16);
    c.fillStyle='#e77820';c.fillRect(1,-10,2,16);
    c.fillStyle='#fa7086';c.fillRect(-3,-13,6,3);
    shape(c,[[-3,6],[3,6],[0,12]],'#ffd4a5');
    shape(c,[[-1,10],[1,10],[0,12]],'#1c304c');c.restore();
  }
  function landscape(){
    const w=hero.clientWidth,h=hero.clientHeight;
    fit(art,w,h);
    const c=art, dark=document.documentElement.classList.contains('dark');
    const ice=dark?'#d7f4ff':'#4794cd';
    c.save();c.translate(w,h);
    const s=Math.min(h/216,w*.44/440);
    c.scale(s,s);
    if(kind==='winter'||kind==='newyear'){
      for(const [x,H] of [[-426,44],[-399,72],[-366,36],[-69,48],[-35,86],[-8,54]]){
        c.save();c.translate(x,-3);c.scale(H/100,H/100);
        for(let i=0;i<4;i++){
          const y=-100+i*18,b=15+i*6;
          shape(c,[[0,y],[-b,y+43],[0,y+39],[b,y+43]],dark?'#32768a':'#5d9bb2');
          shape(c,[[0,y],[0,y+39],[b,y+43]],dark?'#24566d':'#3e829a');
          shape(c,[[0,y],[-b*.73,y+31],[-b*.3,y+25],[0,y+31],[b*.28,y+23],[b*.7,y+30]],'#ebfaff');
        }
        c.restore();
      }
      for(const [x,y,r] of [[-411,-151,14],[-77,-119,10],[-335,-180,7],[-15,-170,6]]){
        c.save();c.translate(x,y);flake(c,r,ice);c.restore();
      }
      if(kind==='newyear'){
        const cord=[];
        for(let i=0;i<=24;i++)cord.push([-444+i*18,-209+24*Math.abs(Math.sin(i*Math.PI/12))]);
        stroke(c,cord,'#54768c',2);
        for(const [i,[x,y]] of cord.entries()){
          const bulb=['#ff5556','#ffc849','#52efc4','#d997ff'][i%4];
          c.shadowBlur=12;c.shadowColor=bulb;disk(c,x,y+4,4,bulb);
        }
      }
    }else if(kind==='summer'){
      c.translate(-396,-157);
      const sun=c.createRadialGradient(0,0,5,0,0,60);
      sun.addColorStop(0,'#ffd56aab');sun.addColorStop(1,'#ffd56a00');disk(c,0,0,60,sun);
      for(let i=0;i<12;i++){c.rotate(tau/12);stroke(c,[[0,30],[0,40]],'#ffb42c',3);}
      disk(c,0,0,22,'#ffca44');
    }else if(kind==='school'){
      c.translate(-385,-10);
      ['#467fe7','#e85242','#e6a333'].forEach((col,i)=>{
        c.fillStyle=col;c.fillRect(-45+i*5,-17*i-17,86,17);
        c.fillStyle='#fff4d8';c.fillRect(-41+i*5,-17*i-14,81,11);
      });
      c.translate(33,-68);c.rotate(.55);pencil(c,25);
    }else if(kind==='defender'){
      c.translate(-393,-64);c.rotate(.26);
      ['#fff','#3375e8','#e64c53'].forEach((col,i)=>{c.fillStyle=col;c.fillRect(-52,i*9,104,9);});
      star(c,44,5,'#ffcd61');star(c,34,5,'#d64144');
    }else{
      for(const [x,y,r] of [[-420,-44,23],[-380,-27,18],[-347,-43,12],[-48,-137,19],[-21,-111,14],[-399,-167,12]]){
        if(kind==='fall'){c.save();c.translate(x,y);c.rotate(x*.32);leaf(c,r,x%2?'#e96122':'#f6a729');c.restore();}
        else blossom(c,x,y,r);
      }
    }
    c.restore();
  }
  function animate(now){
    frame=requestAnimationFrame(animate);
    if(now-last<33)return;
    last=now;
    const c=fx,sec=now/1000,dark=document.documentElement.classList.contains('dark');
    const top=hero.getBoundingClientRect().bottom;
    c.clearRect(0,0,width,height);
    for(const p of particles){
      const summer=kind==='summer';
      const x=p.x+Math.sin(sec*.7+p.angle)*p.drift;
      let y=((p.y+sec*p.speed)%(height+48))-24;
      if(summer)y=height-y;
      const edge=x<Math.max(width*.05,(width-1090)/2)||x>width-Math.max(width*.05,(width-1090)/2);
      c.save();c.translate(x,y);
      c.globalAlpha=p.alpha*(edge||y<top?.85:.19);
      c.rotate(p.angle+sec*p.spin);
      const r=p.size;
      switch(kind){
        case 'winter':case 'newyear':
          if(r>4)flake(c,r,dark?'#efffff':'#4291cd');
          else disk(c,0,0,r*.58,dark?'white':'#74b9ed');
          break;
        case 'fall':
          c.scale(.72+.28*Math.sin(sec*2+p.angle),1);
          leaf(c,r*1.35,['#e57324','#db4321','#ffa91e'][p.index%3]);break;
        case 'summer':
          c.globalAlpha*=.55+.45*Math.sin(sec*2+p.angle);
          c.shadowBlur=12;c.shadowColor='#ffd02e';
          disk(c,0,0,r*.44,dark?'#ffeb79':'#efa709');break;
        case 'school':
          if(p.index%2)pencil(c,r*1.3);
          else{c.fillStyle='#78aafc';c.fillRect(-r*.7,-r,r*1.4,r*2);c.fillStyle='white';c.fillRect(-r*.4,-r*.6,r*.8,r*.4);}
          break;
        case 'defender':star(c,r,5,p.index%2?'#f7b836':'#eb5254');break;
        default:
          c.fillStyle=p.index%2?'#ff83ae':'#fcb1d7';
          c.beginPath();c.ellipse(0,0,r*.6,r,0,0,tau);c.fill();
      }
      c.restore();
    }
    if(kind==='newyear'&&top>80){
      for(let i=0;i<3;i++){
        const phase=(sec/3.6+i/3)%1;
        if(phase>.65)continue;
        c.save();c.translate(width*[.54,.91,.72][i],top-hero.clientHeight*.55);
        c.globalAlpha=.92*(1-phase/.65);
        for(let j=0;j<20;j++){
          c.rotate(tau/20);
          const len=Math.sqrt(phase)*Math.min(126,width*.2)*(j%2?.65:1);
          stroke(c,[[0,len*.76],[0,len]],['#ffc247','#ff6585','#61d1ff'][i],2);
        }
        c.restore();
      }
    }
  }
  function update(){
    clearTimeout(midnight);
    const date=new Date();
    midnight=setTimeout(update,new Date(date.getFullYear(),date.getMonth(),date.getDate()+1)-date+100);
    kind=occasion(date);
    const lang=document.documentElement.lang==='ru'?1:0;
    const info=descriptions[kind];
    enabled.previousElementSibling.textContent=lang?'Сезонный декор':'Seasonal decor';
    motion.previousElementSibling.textContent=info[lang+2];
    motion.disabled=!enabled.checked;
    badge.textContent=info[4]+'  '+info[lang];
    art.canvas.hidden=badge.hidden=!enabled.checked;
    cancelAnimationFrame(frame);
    fx.canvas.hidden=!enabled.checked||!motion.checked||document.hidden;
    if(!enabled.checked)return;
    landscape();
    if(fx.canvas.hidden)return;
    width=window.innerWidth;height=window.innerHeight;
    fit(fx,width,height);
    const rand=Math.random;
    const snow=kind==='winter'||kind==='newyear';
    particles=Array.from({length:Math.min(110,Math.ceil(width*(snow?.075:.033)))},(_,index)=>({
      index,x:rand()*width,y:rand()*(height+48),angle:rand()*tau,drift:10+rand()*30,
      speed:16+rand()*36,spin:rand()*1.5-.75,alpha:.5+rand()*.5,
      size:snow?1+rand()**2*9:4+rand()*6
    }));
    frame=requestAnimationFrame(animate);
  }
  enabled.onchange=()=>{localStorage.setItem('seasonDecor',enabled.checked?'on':'off');update();};
  motion.onchange=()=>{localStorage.setItem('seasonMotion',motion.checked?'on':'off');update();};
  reduce.addEventListener('change',()=>{motion.checked=likesMotion();update();});
  document.addEventListener('visibilitychange',update);
  window.addEventListener('resize',update);
  new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-theme','class']});
  update();
})();
