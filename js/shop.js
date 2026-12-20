(() => {
  const $ = id => document.getElementById(id);
  const t = (en,ru) => document.documentElement.lang === 'ru' ? ru : en;
  const pages = ['home','check','find','prices','order','receipt'];
  const icons = ['compass','ticket','globe','robux','bag','copy'];
  const tabs = () => [t('Home','Главная'),t('Checker','Проверка'),t('Finder','Поиск'),t('Price list','Прайс'),t('Order','Заказ'),t('Receipt','Квитанция')];
  const state = {rate:localStorage.getItem('shopRate')||'',amount:'1000',buyer:'',pass:'',checkId:'',player:'',reference:'VS-'+Date.now().toString().slice(-8)};
    const floors=[1250,1050,550];
  const accessories=floors.map((min,i)=>Math.max(min,Number(localStorage.getItem('accessory'+i))||0));
  const names=()=>[t('Head accessories','Аксессуары на голову'),t('Body accessories','Аксессуары на тело'),t('Self-published accessories','Аксессуары на самостоятельный выпуск')];
  const symbols={RUB:'₽',USD:'$',EUR:'€'};
  let currency=localStorage.getItem('currency')||'RUB';
  if(!Object.hasOwn(symbols,currency))currency='RUB';
  let market={},fx={RUB:1,USD:83.4458,EUR:89.3788},fxDate='2026-12-19';
  let category=localStorage.getItem('category')||'accessories';
  if(!['accessories','plus','pass'].includes(category))category='accessories';
  const unit=()=>symbols[currency];
  const convert=rub=>Math.round(rub/fx[currency]*100)/100;
  const minPrice=i=>Math.ceil(floors[i]*100/fx[currency])/100;
  const itemPrice=i=>Math.max(minPrice(i),convert(accessories[i]));
  const keyRate=()=>category==='plus'?'plusRate':'shopRate';
  const readRate=()=>{
    const rub=Number(localStorage.getItem(keyRate())?.replace(',','.'));
    state.rate=rub>0?String(convert(rub)):'';
  };
  readRate();
  const method=()=>category==='plus'?'Roblox Plus':category==='pass'?t('Gamepass','Геймпасс'):t('Accessories','Аксессуары');
  function choose(key){
    category=key;
    localStorage.setItem('category',key);
    readRate();
  }
  function toolbar(){
    const bar=document.createElement('div');
    bar.className='shopbar';
    const group=document.createElement('div');
    group.className='methods';
    ['accessories','plus','pass'].forEach((key,i)=>{
      const b=document.createElement('button');
      b.textContent=[t('Accessories','Аксессуары'),'Roblox Plus',t('Gamepass','Геймпасс')][i];
      b.setAttribute('aria-pressed',category===key);
      b.onclick=()=>{choose(key);render();};
      group.append(b);
    });
    const select=document.createElement('select');
    select.setAttribute('aria-label',t('Currency','Валюта'));
    for(const code of Object.keys(symbols))select.add(new Option(symbols[code]+'  '+code,code,false,code===currency));
    select.onchange=()=>{
      currency=select.value;
      localStorage.setItem('currency',currency);
      readRate();render();
    };
    bar.append(group,select);
    $('shop').prepend(bar);
    const footer=document.createElement('div');
    footer.className='hint fx';
    if(currency!=='RUB')footer.innerHTML='1 '+currency+' = '+fx[currency]+' ₽ · <a target="_blank" rel="noopener" href="https://www.cbr-xml-daily.ru/">CBR Daily</a> · '+fxDate;
    $('shop').append(footer);
    showMarket();
  }
  function showMarket(){
    const node=$('benchmark');
    if(!node)return;
    const min=market[category];
    node.innerHTML=min?'<b>'+t('FunPay low','Минимум FunPay')+' · '+min+' ₽ / Robux</b><br>≈ '+money(convert(min*1000))+' / 1 000 Robux<br><a href="https://funpay.com/chips/99/" target="_blank" rel="noopener">'+t('Stock ≥ 1,000','В наличии от 1 000')+' ↗</a> · '+new Date(market.checked).toLocaleString(t('en-GB','ru-RU'),{dateStyle:'short',timeStyle:'short'}):t('Market price unavailable','Рыночная цена недоступна');
  }
  async function loadMarket(){
    try{
      const data=await get('market','');
      market=data;
      if(data.fx){
        fx=data.fx;fxDate=data.date;
        if(!active&&['prices','order','receipt'].includes(current)&&currency!=='RUB'&&!$('shop').contains(document.activeElement)){
          readRate();render();
        }
      }
    }catch{market={};}
    showMarket();
  }
  function accessoryList(){
    grid(heading(1,t('Accessories','Аксессуары'))+
      '<div class="accessfields">'+names().map((name,i)=>'<label>'+name+'<div class="costline"><input id="cost'+i+'" type="number" step="0.01" min="'+minPrice(i)+'" value="'+itemPrice(i)+'"><span>'+t('Min. ','От ')+money(minPrice(i))+'</span></div></label>').join('')+'</div>'+
      '<div class="hint" id="notice" role="status">'+t('Edits are saved in this browser.','Изменения сохраняются в браузере.')+'</div>'+
      '<div class="actions"><button id="saveList">'+t('Save PNG','Скачать PNG')+'</button><button id="resetList">'+t('Reset prices','Сбросить цены')+'</button></div><div id="fallback" class="hint"></div>',
      heading(5,t('Price list preview','Прайс для клиентов'))+'<canvas id="card" width="1000" height="940"></canvas>');
    const refresh=()=>{
      const rows=names().map((name,i)=>[name,money(itemPrice(i))]);
      drawPriceList(t('Accessory prices','Прайс на аксессуары'),rows,'@focusthemaid x Vetal');
      $('fallback').replaceChildren();
    };
    floors.forEach((min,i)=>{
      const field=$('cost'+i);
      field.oninput=()=>{
        if(field.validity.valid && field.valueAsNumber>=minPrice(i)){
          accessories[i]=field.valueAsNumber===minPrice(i)?min:field.valueAsNumber*fx[currency];
          localStorage.setItem('accessory'+i,accessories[i]);
          $('notice').textContent=t('Saved','Сохранено');
          refresh();
        }else $('notice').textContent=t('Minimum price: ','Минимальная цена — ')+money(minPrice(i));
      };
      field.onblur=()=>field.value=itemPrice(i);
    });
    $('resetList').onclick=()=>{
      floors.forEach((v,i)=>{accessories[i]=v;localStorage.removeItem('accessory'+i);});
      render();
    };
    $('saveList').onclick=()=>savePNG('Vetal-Shop-'+currency,'fallback');
    refresh();
  }
  function savePNG(filename,node){
    const status=$(node);
    const pic=new Image();
    pic.alt='Vetal Shop PNG';
    pic.style.width='100%';
    pic.src=$('card').toDataURL('image/png');
    const a=document.createElement('a');
    a.download=filename+'.png';
    a.href=pic.src;
    a.textContent=t('Download PNG ↗','Скачать PNG ↗');
    const details=document.createElement('details');
    const summary=document.createElement('summary');
    summary.textContent=t('Show image to save manually','Открыть картинку для сохранения');
    details.append(summary,pic);
    status.replaceChildren(a,details);
    a.click();
  }

  const heading = (i,text) => '<h2><i><svg><use href="#'+icons[i]+'"/></svg></i>'+text+'</h2>';
  const input = (key,title,placeholder='',numeric=false) => '<label>'+title+'<input autocomplete="off" id="'+key+'" placeholder="'+placeholder+'" '+(numeric?'type="number" min="1" max="10000000"':'maxlength="120"')+'></label>';
  const rateField = () => input('rate',unit()+t(' per 1,000 Robux',' за 1 000 Robux'),t('Your rate','Ваш курс'));
  const amountField = () => input('amount',t('Net Robux','Robux на руки'),'',true);
  const hint = text => '<div class="hint">'+text+'</div>';
  const money = n => new Intl.NumberFormat(t('en-US','ru-RU'),{maximumFractionDigits:2}).format(n)+' '+unit();
  const rate = () => /^\d{1,7}([.,]\d{1,2})?$/.test(state.rate) ? Number(state.rate.replace(',','.')) : 0;
  const amount = () => /^\d{1,8}$/.test(state.amount)&&+state.amount<=1e7 ? +state.amount : 0;
  const gross = net => Math.ceil(net*10/7);
  const price = n => money(Math.round(n*Math.round(rate()*100)/1000)/100);
  const passId=window.parseGamepass;
  const cardLink=id=>new URL('#check/'+id,location.href).href;
  const link = id => 'https://www.roblox.com/game-pass/'+id;
  let current, run=0, controller, selected;
  function go(page) {
    location.hash=page==='home'?'tools':page;
    if(current===page) render();
  }
  function bind(refresh) {
    for(const key in state){
      const el=$(key);
      if(!el)continue;
      el.value=state[key];
      el.oninput=()=>{
        state[key]=el.value;
        if(key==='rate'&&(!active||current==='prices')){
          if(rate())localStorage.setItem(keyRate(),String(rate()*fx[currency]));
          else localStorage.removeItem(keyRate());
        }
        refresh?.();
      };
    }
    refresh?.();
  }
  function render(){
    current=location.hash.slice(1);
    const shared=current.match(/^check\/([1-9]\d{0,15})$/);
    if(shared){current='check';state.checkId=shared[1];}
    if(!pages.includes(current))current='home';
    controller?.abort();
    run++;
    $('toolnav').replaceChildren();
    tabs().forEach((label,i)=>{
      const button=document.createElement('button');
      button.innerHTML='<svg><use href="#'+icons[i]+'"/></svg>'+label;
      if(pages[i]===current)button.setAttribute('aria-current','page');
      button.onclick=()=>go(pages[i]);
      $('toolnav').append(button);
    });
    $('home').hidden=current!=='home';
    $('shop').innerHTML='';
    if(current==='prices')category==='accessories'?accessoryList():prices();
    if(['order','receipt'].includes(current))order();
    if(['check','find'].includes(current))lookup();
    if(['prices','order','receipt'].includes(current))toolbar();
    const panel=current==='home'?$('home'):$('shop').querySelector('.grid');
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)panel.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:270,easing:'ease-out'});
  }
  function grid(left,right){
    $('shop').innerHTML='<div class="grid"><section>'+left+'</section><section>'+right+'</section></div>';
  }
  function record(parent,name,info,action,callback){
    const row=document.createElement('div');
    row.className='record';
    const details=document.createElement('div');
    details.textContent=name;
    const sub=document.createElement('small');
    sub.textContent=info;
    details.append(sub);
    row.append(details);
    if(action){
      const button=document.createElement('button');
      button.textContent=action;
      button.onclick=callback;
      row.append(button);
    }
    parent.append(row);
    return row;
  }
  const rateNote=()=>'<div class="hint market" id="benchmark"></div>'+hint(t('Set your own rate. It is saved in this browser.','Укажите свой курс. Он сохранится в этом браузере.'));
  const createLabel=()=>t('Create order','К заказу');
  function startOrder(n,pass='',buyer=''){
    active=null;draft=fresh();
    if(pass)choose('pass');
    cart=[{item:0,quantity:'1'}];
    state.amount=String(n);
    state.pass=String(pass);
    state.buyer=buyer;
    selected=pass?{id:String(pass),amount:n,price:checkedPrice}:null;
    state.reference='VS-'+Date.now().toString().slice(-8);
    go('order');
  }
  function prices(){
    const plus=category==='plus';
    grid(heading(3,method()+t(' transfer',' · Перевод Robux'))+
      '<div class="fields">'+rateField()+amountField()+'</div>'+rateNote()+
      '<div class="total">'+(plus?t('Direct transfer','Без комиссии'):t('Gamepass price','Цена геймпасса'))+'<b id="gross"></b></div><div class="total">'+t('Total','Итого')+'<strong id="sum"></strong></div>'+
      '<div class="actions"><button id="create">'+createLabel()+'</button></div>',
      heading(1,t('Robux packages','Пакеты Robux'))+'<div id="packages"></div>');
    bind(()=>{
      $('gross').textContent=amount()?(plus?amount():gross(amount()))+' R$':'—';
      $('sum').textContent=amount()&&rate()?price(amount()):'—';
      $('packages').replaceChildren();
      for(const n of [100,250,500,1000,2500,5000]){
        record($('packages'),n+' Robux',plus?t('No fee','Без комиссии'):t('Pass price','Геймпасс')+' · '+gross(n)+' R$',rate()?price(n):t('Select','Выбрать'),()=>{
          state.amount=String(n);
          render();
          $('rate').focus();
        });
      }
    });
    $('create').onclick=()=>amount()?startOrder(amount()):$('amount').focus();
  }
  const historyKey='vetal.orders.v1';
  const stages=()=>[t('Pending','Ожидание'),t('In progress','В работе'),t('Completed','Закончен'),t('Refund','Возврат')];
  const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);};
  const dateLabel=d=>d?new Date(d+'T12:00').toLocaleDateString(t('en-GB','ru-RU')):'—';
  const fresh=()=>({date:today(),due:'',stage:0,note:''});
  let draft=fresh(),active=null,query='',filter='',day='';
  const listOrders=()=>JSON.parse(localStorage.getItem(historyKey)||'[]');
  function stagePicker(value,label){
    const select=document.createElement('select');
    select.setAttribute('aria-label',label);
    stages().forEach((name,i)=>select.add(new Option(name,i,false,i===value)));
    select.dataset.stage=value;
    return select;
  }
  let cart=[{item:0,quantity:'1'}];
  function savedLines(row){
    if(row?.category!=='accessories')return [];
    return row.items??[{item:row.item,quantity:row.quantity??1,unitPrice:row.unitPrice??row.total}];
  }
  function lineItems(){
    const saved=active?.currency===currency?savedLines(active):[];
    return cart.map(({item,quantity})=>{
      const unitPrice=saved.find(r=>r.item===item)?.unitPrice??itemPrice(item);
      const count=/^\d+$/.test(quantity)&&+quantity<=10000000?Number(quantity):0;
      return {item,quantity:count,unitPrice,cents:Math.round(unitPrice*100)*count};
    });
  }
  const accessoryTotal=()=>lineItems().reduce((sum,r)=>sum+r.cents,0)/100;
  function editLines(refresh){
    const box=$('cart');
    box.replaceChildren();
    cart.forEach((entry,index)=>{
      const row=document.createElement('div');
      row.className='cartRow';
      row.innerHTML='<div class="cartTop"><select></select><button type="button">×</button></div><div class="cartBottom"><label>'+t('Quantity','Количество')+'<input type="number" min="1" max="10000000" step="1"></label><div><span></span><strong></strong></div></div>';
      const select=row.querySelector('select'),remove=row.querySelector('button'),qty=row.querySelector('input');
      select.setAttribute('aria-label',t('Accessory ','Аксессуар ')+(index+1));
      names().forEach((name,i)=>{
        if(entry.item===i||!cart.some(x=>x.item===i))select.add(new Option(name,i,false,entry.item===i));
      });
      select.onchange=()=>{entry.item=Number(select.value);editLines(refresh);};
      remove.hidden=cart.length===1;
      remove.setAttribute('aria-label',t('Remove ','Убрать ')+names()[entry.item]);
      remove.onclick=()=>{cart.splice(index,1);editLines(refresh);};
      qty.value=entry.quantity;
      qty.setAttribute('aria-label',t('Quantity','Количество')+' · '+names()[entry.item]);
      qty.oninput=()=>{entry.quantity=qty.value;refresh();};
      box.append(row);
    });
    const add=document.createElement('button');
    add.className='addLine';
    add.textContent=t('+ Add accessory','+ Добавить аксессуар');
    add.hidden=cart.length>=names().length;
    add.onclick=()=>{
      const next=names().findIndex((_,i)=>!cart.some(x=>x.item===i));
      if(next<0)return;
      cart.push({item:next,quantity:'1'});
      editLines(refresh);
      box.querySelector('.cartRow:last-of-type select').focus();
    };
    box.append(add);
    refresh();
  }

  function openOrder(row){
    active=row;
    draft=row?{...row.meta}:fresh();
    selected=row?.selected||null;
    cart=row?.category==='accessories'?savedLines(row).map(r=>({item:r.item,quantity:String(r.quantity)})):[{item:0,quantity:'1'}];
    state.reference=row?.reference||'VS-'+Date.now().toString().slice(-9);
    state.buyer=row?.buyer||'';
    state.pass=row?.pass||'';

    state.amount=row?.amount||'1000';
    if(row){
      category=row.category;currency=row.currency;state.rate=row.rate;
    }else readRate();
    render();
    $('toolnav').scrollIntoView({block:'start'});
  }
  function historyPanel(){
    const section=document.createElement('section');
    section.className='ledger';
    section.innerHTML=heading(0,t('Order history','История заказов'))+
      '<div class="filters"><input type="search" id="searchOrders" placeholder="'+t('Username or order number','Ник или номер заказа')+'"><select id="filterOrders" aria-label="'+t('Status','Статус')+'"></select><input id="filterDay" type="date" aria-label="'+t('Order date','Дата заказа')+'"></div>'+
      '<div class="hint" id="countOrders"></div><div id="orderRows"></div>';
    $('shop').append(section);
    const select=$('filterOrders');
    select.add(new Option(t('All statuses','Все статусы'),''));
    stages().forEach((name,i)=>select.add(new Option(name,i)));
    select.value=filter;
    select.onchange=()=>{filter=select.value;paintHistory();};
    $('searchOrders').value=query;
    $('searchOrders').oninput=e=>{query=e.target.value;paintHistory();};
    $('filterDay').value=day;
    $('filterDay').oninput=e=>{day=e.target.value;paintHistory();};
    paintHistory();
  }
  function paintHistory(){
    const rows=$('orderRows');
    if(!rows)return;
    rows.replaceChildren();
    const found=listOrders().filter(r=>(!day||r.meta.date===day)&&(!filter||String(r.meta.stage)===filter)&&
      ('@'+r.buyer+' #'+r.reference).toLowerCase().includes(query.trim().toLowerCase()))
      .sort((a,b)=>b.meta.date.localeCompare(a.meta.date)||b.created-a.created);
    $('countOrders').textContent=t('Orders','Заказов')+' · '+found.length+'   /   '+t('Saved only in this browser','Хранятся только в этом браузере');
    if(!found.length)rows.textContent=t('No orders to show','Нет заказов для отображения');
    for(const row of found){
      const line=document.createElement('div');
      line.className='orderRow';
      const cell=(title,sub)=>{
        const el=document.createElement('div'),detail=document.createElement('span');
        el.textContent=title;detail.textContent=sub;el.append(detail);line.append(el);
        return detail;
      };
      cell('@'+row.buyer,'#'+row.reference+' · '+dateLabel(row.meta.date));
      const label=row.category==='accessories'?savedLines(row).map(r=>names()[r.item]+' × '+r.quantity).join(' · '):(row.category==='plus'?'Roblox Plus':t('Gamepass','Геймпасс'))+' · '+row.amount+' R$';
      const due=cell(label,row.meta.due?t('Due ','До ')+dateLabel(row.meta.due):'');
      if(row.meta.due&&row.meta.due<today()&&row.meta.stage<2)due.className='error';
      cell(row.total.toLocaleString(t('en-US','ru-RU'),{maximumFractionDigits:2})+' '+symbols[row.currency],'');
      const status=stagePicker(row.meta.stage,t('Status','Статус')+' #'+row.reference);
      status.onchange=()=>{
        const all=listOrders(),target=all.find(r=>r.id===row.id);
        if(!target||target.updated!==row.updated){paintHistory();return;}
        target.meta.stage=Number(status.value);
        target.updated=Date.now();
        try{localStorage.setItem(historyKey,JSON.stringify(all));}
        catch{status.value=row.meta.stage;$('countOrders').textContent=t('Unable to save','Не удалось сохранить');return;}
        if(active?.id===row.id&&active.updated===row.updated){
          active=target;draft.stage=target.meta.stage;
          $('editStage').value=draft.stage;
          $('editStage').dispatchEvent(new Event('change'));
        }
        paintHistory();
      };
      const edit=document.createElement('button');
      edit.textContent=t('Open','Открыть');
      edit.onclick=()=>openOrder(row);
      line.append(status,edit);
      rows.append(line);
    }
  }
  function manageOrder(refresh,validate){
    const controls=document.createElement('div');
    controls.className='orderControls';
    controls.innerHTML='<div class="fields"><label>'+t('Order date','Дата заказа')+'<input type="date" id="placed"></label><label>'+t('Due date · optional','Срок · необязательно')+'<input type="date" id="deadline"></label><label class="wide" id="stageLabel">'+t('Status','Статус')+'</label><label class="wide">'+t('Private note','Заметка для себя')+'<textarea id="privateNote" maxlength="800" rows="2" placeholder="'+t('Details, contact or instructions','Детали заказа, контакт или пожелания')+'"></textarea></label></div>'+
      '<div class="actions"><button id="saveOrder"></button><button id="newOrder">'+t('New order','Новый заказ')+'</button></div><div role="status" id="savedInfo" class="hint"></div>';
    $('buyer').closest('section').append(controls);
    const stage=stagePicker(draft.stage,t('Status','Статус'));stage.id='editStage';$('stageLabel').append(stage);
    stage.onchange=()=>{draft.stage=Number(stage.value);stage.dataset.stage=stage.value;refresh();};
    for(const [id,key] of [['placed','date'],['deadline','due'],['privateNote','note']]){
      $(id).value=draft[key];$(id).oninput=e=>{draft[key]=e.target.value;refresh();};
    }
    const save=$('saveOrder');
    save.textContent=active?t('Save changes','Сохранить изменения'):t('Create order','Создать заказ');
    $('newOrder').onclick=()=>openOrder(null);
    save.onclick=()=>{
      const error=validate();
      const info=$('savedInfo');
      if(error){info.textContent=error;return;}
      if(!draft.date||draft.due&&draft.due<draft.date){
        info.textContent=t('Check order and due dates.','Проверьте дату заказа и срок выполнения.');return;
      }
      const all=listOrders(),reference=state.reference.trim();
      if(all.some(r=>r.id!==active?.id&&r.reference.toLowerCase()===reference.toLowerCase())){
        info.textContent=t('Order number already exists.','Такой номер заказа уже есть.');return;
      }
      if(active&&all.find(r=>r.id===active.id)?.updated!==active.updated){
        info.textContent=t('Reopen the updated order.','Заказ изменён в другой вкладке. Откройте его заново.');return;
      }
      const row={id:active?.id||crypto.randomUUID(),created:active?.created||Date.now(),updated:Date.now(),
        reference,buyer:state.buyer.trim().replace(/^@/,''),category,currency,rate:state.rate,amount:state.amount,
        pass:category==='pass'?state.pass:'',selected:category==='pass'?selected:null,meta:{...draft},
        items:category==='accessories'?lineItems():[],
        total:category==='accessories'?accessoryTotal():Math.round(amount()*Math.round(rate()*100)/1000)/100};
      try{localStorage.setItem(historyKey,JSON.stringify([row,...all.filter(r=>r.id!==row.id)]));}
      catch{info.textContent=t('Unable to save. Check browser storage.','Не удалось сохранить. Проверьте хранилище браузера.');return;}
      active=row;save.textContent=t('Save changes','Сохранить изменения');
      info.textContent=t('Saved','Сохранено')+' · #'+reference;
      $('searchOrders').value=query='';$('filterDay').value=day='';$('filterOrders').value=filter='';
      paintHistory();
    };
    historyPanel();
  }
  window.addEventListener('storage',e=>{if(e.key===historyKey)paintHistory();});

  function order(){
    const png=current==='receipt',acc=category==='accessories',plus=category==='plus';
    const picker='<div class="wide" id="cart"></div>';
    grid(heading(png?5:4,png?t('Receipt Generator','Квитанция'):t('Order Generator','Создание заказа'))+
      '<div class="fields">'+input('buyer',t('Roblox username','Ник Roblox'),'@username')+input('reference',t('Order number','Номер заказа'))+(acc?picker
:amountField()+rateField())+'</div>'+
      (acc?'':(plus?'':'<br>'+input('pass',t('Gamepass ID or link · optional','ID или ссылка геймпасса · необязательно')))+rateNote())+
      '<div class="actions"><button id="export"></button><button id="switch"></button></div><div role="status" class="hint" id="feedback"></div>',
      heading(png?5:4,t('Preview','Предпросмотр'))+(png?'<canvas width="1000" height="940" id="card"></canvas>':'<pre id="message"></pre>'));
    $('switch').textContent=png?t('Order text','Текст заказа'):t('Receipt PNG','Квитанция PNG');
    $('switch').onclick=()=>go(png?'order':'receipt');
    if(!png)$('message').after($('export').parentElement,$('feedback'));
    $('export').textContent=png?t('Save PNG','Скачать PNG'):t('Copy order','Копировать');
    let text,error;
    $('buyer').maxLength=21;
    $('reference').maxLength=24;
    function refresh(){
      const n=amount(), id=acc||plus?null:passId(state.pass), user=state.buyer.trim().replace(/^@/,'');
      const cost=id && selected?.id===id && selected.amount===n?selected.price:gross(n);
      error=!/^[A-Za-z0-9_]{1,20}$/.test(user)?t('Enter a Roblox username.','Введите ник Roblox.'):
        !state.reference.trim()?t('Enter an order number.','Введите номер заказа.'):
        acc&&lineItems().some(r=>!r.quantity)?t('Enter a whole quantity from 1 to 10,000,000.','Введите целое количество от 1 до 10 000 000.'):
        !acc&&!n?t('Enter 1–10,000,000 Robux.','Введите от 1 до 10 000 000 Robux.'):
        !acc&&!rate()?t('Enter a positive rate.','Укажите положительный курс.'):
        !acc&&!plus&&state.pass.trim()&&!id?t('Invalid gamepass ID or link.','Проверьте ID или ссылку геймпасса.'):'';
      $('feedback').textContent='';
      if($('savedInfo'))$('savedInfo').textContent='';
      const rows=[
        [t('Customer','Покупатель'),user?'@'+user:'—'],
        [t('Net amount','На руки'),n?n+' Robux':'—'],
        [t('Pass price · 30% fee','Цена с комиссией 30%'),n?cost+' R$':'—'],
        [t('Rate / 1,000','Курс за 1 000'),rate()?money(rate()):'—'],
        ['Gamepass ID',id||'—'],
        [t('Total','Итого'),rate()&&n?price(n):'—']
      ];
      if(acc){
        const items=lineItems();
        const valid=items.every(r=>r.quantity);
        const lines=items.map((r,i)=>{
          const subtotal=r.quantity?money(r.cents/100):'—';
          const detail=(r.quantity||'—')+' × '+money(r.unitPrice);
          const el=$('cart').querySelectorAll('.cartRow')[i];
          el.querySelector('span').textContent=detail;
          el.querySelector('strong').textContent=subtotal;
          return [names()[r.item],subtotal,detail];
        });
        rows.splice(1,5,...lines,[t('Total','Итого'),valid?money(accessoryTotal()):'—']);
      }
      if(plus){
        rows[2]=[t('Method','Способ'),'Roblox Plus'];
        rows[4]=[t('Transfer fee','Комиссия'),'0%'];
      }
      const title=t('Order','Заказ')+' #'+state.reference.trim();
      const disclaimer=t('Order summary · Not proof of payment','Детали заказа · Не подтверждает оплату');
      text=['Vetal Shop · '+title,dateLabel(draft.date)+' · '+stages()[draft.stage],draft.due?t('Due ','Срок до ')+dateLabel(draft.due):'',...rows.map(([k,v,detail])=>k+': '+(detail?detail+' = ':'')+v),id?link(id):'',id&&staticSite?cardLink(id):'','',disclaimer].join('\n');
      if(!png)$('message').textContent=text;
      else receipt(title,rows,disclaimer);
    }
    if(acc)editLines(refresh);
    bind(refresh);
    if(!png)manageOrder(refresh,()=>error);
    $('export').onclick=async()=>{
      if(error){$('feedback').textContent=error;return;}
      if(png){
        savePNG('Vetal-'+state.reference.replace(/[^a-zA-Z0-9_-]/g,'_'),'feedback');
      }else{
        try{await navigator.clipboard.writeText(text);$('feedback').textContent=t('Copied!','Скопировано!');}
        catch{getSelection().selectAllChildren($('message'));$('feedback').textContent=t('Press Ctrl+C','Нажмите Ctrl+C');}
      }
    };
  }
  function receipt(title,rows,disclaimer){
    const canvas=$('card'),c=canvas.getContext('2d');
    const body=rows.slice(1,-1);
    const height=574+body.reduce((n,r)=>n+(r[2]?126:86),0);
    canvas.height=height;
    const gradient=c.createLinearGradient(0,0,1000,360);
    gradient.addColorStop(0,'#071b38');gradient.addColorStop(.65,'#144b9e');gradient.addColorStop(1,'#553276');
    c.fillStyle=gradient;c.fillRect(0,0,1000,height);
    const rect=(x,y,w,h,r,fill)=>{
      c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
    };
    function label(value,x,y,size,color,max,align='left',weight=600){
      c.fillStyle=color;c.textAlign=align;c.font=weight+' '+size+'px "Segoe UI",sans-serif';
      c.fillText(value,x,y,max);
    }
    const logo=document.querySelector('#artwork img');
    if(logo.naturalWidth){
      c.save();c.beginPath();c.roundRect(54,46,104,104,20);c.clip();c.drawImage(logo,54,46,104,104);c.restore();
    }else logo.addEventListener('load',()=>{if($('card')===canvas)receipt(title,rows,disclaimer);},{once:true});
    label('Vetal Shop',182,92,45,'white',485);
    label(title,182,137,29,'#d3e5ff',500);
    const stage=draft.stage;
    const [bg,fg]=[['#fff0cb','#885412'],['#daeaff','#144fbc'],['#d4fae7','#106541'],['#ffe2e8','#a72749']][stage];
    rect(710,64,235,62,31,bg);
    label(stages()[stage],827,105,28,fg,213,'center');
    rect(32,190,936,height-278,30,'#fff');
    const ink='#102442',muted='#516680';
    label(rows[0][0],70,250,26,muted,380);
    label(t('Order date','Дата заказа'),930,250,26,muted,380,'right');
    label(rows[0][1],70,300,36,ink,540);
    label(dateLabel(draft.date),930,300,33,ink,315,'right');
    let y=338;
    for(const [key,value,detail] of body){
      rect(70,y,860,2,1,'#dee7f3');
      label(key,70,y+54,31,detail?ink:muted,detail?555:390);
      label(value,930,y+54,34,ink,detail?285:440,'right');
      if(detail)label(detail,70,y+96,29,muted,815,'left',450);
      y+=detail?126:86;
    }
    rect(56,y+4,888,118,20,'#e9f3ff');
    label(rows.at(-1)[0],84,y+77,36,ink,250);
    label(rows.at(-1)[1],906,y+81,52,'#095cc5',560,'right',700);
    label(disclaimer,500,height-34,26,'#f1f6ff',900,'center',450);
  }

  function drawPriceList(title,rows,disclaimer){
    const c=$('card').getContext('2d');
    const g=c.createLinearGradient(0,0,1000,320);
    g.addColorStop(0,'#091830');g.addColorStop(.7,'#104594');g.addColorStop(1,'#461f50');
    c.fillStyle=g;c.fillRect(0,0,1000,940);
    const logo=document.querySelector('#artwork img');
    if(logo.naturalWidth)c.drawImage(logo,52,48,128,128);
    else logo.addEventListener('load',()=>{if($('card')?.getContext('2d')===c)drawPriceList(title,rows,disclaimer);},{once:true});
    function line(str,x,y,size,color,align='left',max=690){
      c.textAlign=align;c.fillStyle=color;c.font='600 '+size+'px "Segoe UI",sans-serif';
      c.fillText(str,x,y,max);
    }
    line('Vetal Shop',210,104,54,'white');
    line(title,210,157,32,'#c7ddff');
    c.fillStyle='#f6f9ff';c.beginPath();c.roundRect(32,220,936,610,32);c.fill();
    rows.forEach(([k,v],i)=>{
        const y=332+i*200;
        line('0'+(i+1),74,y,28,'#176bf0');
        const parts=k.split(' на самостоятельный ');
        line(parts[0],145,y,36,'#102345','left',470);
        if(parts.length>1)line('на самостоятельный выпуск',145,y+45,31,'#536784','left',460);
        line(v,925,y,49,'#0865dc','right',300);
        if(i<2){c.fillStyle='#d9e3f2';c.fillRect(72,y+85,856,2);}
    });
    line(disclaimer,500,898,29,'#dae9ff','center',900);
  }
  let checkedPrice, fromFinder='';
  // Pages has no Node server. Only public identifiers are sent to RoProxy.
  const staticSite=location.hostname.endsWith('.github.io')||location.protocol==='file:';
  async function publicLookup(type,q,cursor,signal){
    async function json(host,path,body){
      const response=await fetch('https://'+host+'.roproxy.com/'+path,{
        credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
        signal:AbortSignal.any([signal,AbortSignal.timeout(12000)]),
        ...(body?{method:'POST',body:JSON.stringify(body)}:{})
      });
      if(!response.ok)throw new Error(String(response.status));
      return response.json();
    }
    if(type==='user'){
      if(!/^@?[a-zA-Z0-9_]{1,20}$/.test(q))throw new Error('400');
      if(/^\d+$/.test(q))return json('users','v1/users/'+q);
      const name=q.replace(/^@/,'');
      let user;
      try{
        const result=await json('users','v1/usernames/users',{usernames:[name],excludeBannedUsers:true});
        user=result.data?.[0];
      }catch(error){
        if(signal.aborted||error.message==='429')throw error;
        const result=await json('users','v1/users/search?keyword='+encodeURIComponent(name)+'&limit=10');
        user=result.data?.find(u=>u.name.toLowerCase()===name.toLowerCase());
      }
      if(!user?.id)throw new Error('404');
      return user;
    }
    if(!/^[1-9]\d{0,15}$/.test(q)||cursor.length>2048)throw new Error('400');
    const token=encodeURIComponent(cursor);
    if(type==='games'){
      const result=await json('games','v2/users/'+q+'/games?accessFilter=Public&limit=10&sortOrder=Desc&cursor='+token);
      return {games:result.data,next:result.nextPageCursor};
    }
    const base='game-passes/v1/';
    if(type==='passes'){
      const result=await json('apis',base+'universes/'+q+'/game-passes?passView=Full&pageSize=50&pageToken='+token);
      return {passes:result.gamePasses,next:result.nextPageToken};
    }
    if(type==='check'){
      const [pass,thumb]=await Promise.all([
        json('apis',base+'game-passes/'+q+'/product-info'),
        json('thumbnails','v1/game-passes?gamePassIds='+q+'&size=150x150&format=Png&isCircular=false').catch(()=>null)
      ]);
      if(!pass.Name||String(pass.TargetId)!==String(q))throw new Error('404');
      const image=thumb?.data?.[0]?.imageUrl;
      return {name:pass.Name,creator:pass.Creator?.Name,price:pass.PriceInRobux,isForSale:pass.IsForSale,
        image:typeof image==='string'&&image.startsWith('https://tr.rbxcdn.com/')?image:null};
    }
    throw new Error('404');
  }
  async function get(type,q,cursor=''){
    if(staticSite){
      if(type==='market'){
        const data=await fetch('https://www.cbr-xml-daily.ru/daily_json.js',{credentials:'omit',signal:AbortSignal.timeout(8000)}).then(r=>r.json());
        if(!Number.isFinite(data.Valute?.USD?.Value)||!Number.isFinite(data.Valute?.EUR?.Value))throw new Error('FX');
        return {fx:{RUB:1,USD:data.Valute.USD.Value,EUR:data.Valute.EUR.Value},date:data.Date.slice(0,10)};
      }
      return publicLookup(type,q,cursor,controller.signal);
    }
    const response=await fetch('/api/'+type+'?'+new URLSearchParams({q,cursor}),{signal:type==='market'?undefined:controller.signal});
    if(!response.ok)throw new Error(String(response.status));
    return response.json();
  }


  function lookup(){
    const find=current==='find', key=find?'player':'checkId';
    grid(heading(find?2:1,find?t('Gamepass Finder','Поиск геймпассов'):t('Gamepass Checker','Проверка геймпасса'))+
      '<form id="search">'+input(key,find?t('Username or user ID','Ник или ID пользователя'):t('Gamepass ID or link','ID или ссылка геймпасса'),find?'@username':'6028786')+
      '<div class="actions"><button>'+ (find?t('Find passes','Найти геймпассы'):t('Check pass','Проверить'))+'</button></div></form>'+
      hint(find?t('Searches public games owned by the user. Group games are excluded.','Поиск по публичным играм пользователя без игр групп.'):t('Public price. Your regional price may differ.','Публичная цена. Региональная цена может отличаться.')),
      heading(1,t('Results','Результаты'))+'<div role="status" id="status" class="resultInfo"></div><div id="results"></div>');
    bind(()=>{
      run++;
      controller?.abort();
      $('results').replaceChildren();
      $('status').textContent='';
    });
    $('status').textContent=find?t('Enter a Roblox username to start.','Введите ник Roblox для поиска.'):t('Paste a Roblox gamepass link or its ID.','Вставьте ссылку на геймпасс или его ID.');
    if(staticSite){
      const notice=document.createElement('div');
      notice.className='hint';
      notice.textContent=t('Public Roblox lookups use RoProxy.','Запросы публичных данных Roblox проходят через RoProxy.');
      $('search').after(notice);
    }
    const form=$('search');
    form.onsubmit=async e=>{
      e.preventDefault();
      controller?.abort();
      controller=new AbortController();
      const session=++run, output=$('results'),status=$('status');
      output.replaceChildren();
      status.classList.remove('error');
      status.textContent=t('Loading…','Загрузка…');
      const q=state[key].trim();
      const error=e=>{
        if(session!==run)return;
        status.classList.add('error');
        status.textContent= e.message==='429'?t('Roblox rate limit. Retry later.','Лимит Roblox. Повторите позже.'):
          ['400','404'].includes(e.message)?t('Not found. Check your input.','Не найдено. Проверьте ввод.'):
          t('Roblox is unavailable. Try again.','Roblox недоступен. Попробуйте ещё раз.');
      };
      try{
        if(!find){
          const id=passId(q);
          if(!id)throw new Error('400');
          if(staticSite)history.replaceState(null,'',cardLink(id));
          const direct=document.createElement('a');
          direct.className='passlink';direct.textContent=t('Open on Roblox ↗','Открыть в Roblox ↗');
          direct.href=link(id);direct.target='_blank';direct.rel='noopener noreferrer';output.append(direct);
          const p=await get('check',id);
          if(session!==run)return;
          status.textContent=p.isForSale?t('On sale','В продаже'):t('Off sale','Не продаётся');
          const row=record(output,p.name,(p.creator||'—')+' · #'+id);
          if(p.image){
            const pic=new Image();pic.src=p.image;pic.alt='';pic.onerror=()=>pic.remove();row.prepend(pic);
          }
          if(p.isForSale && p.price>0){
            checkedPrice=p.price;
            const n=Math.floor(p.price*7/10);
            record(output,p.price+' Robux',t('After 30% fee','После комиссии 30%')+' · '+n+' Robux',n?createLabel():'',()=>startOrder(n,id,fromFinder===id?state.player.replace(/^@/,''):''));
          }
          const links=document.createElement('div');
          links.className='passLinks';
          const share=document.createElement('a');
          share.href=cardLink(id);share.textContent=t('Card link ↗','Ссылка на карточку ↗');
          share.target='_blank';share.rel='noopener';
          direct.className='';
          links.append(direct,share);output.append(links);
          return;
        }
        const user=await get('user',q);
        if(session!==run)return;
        let found=0, scanned=0, skipped=0;
        async function batch(cursor){
          status.textContent=t('Searching games…','Поиск по играм…');
          const page=await get('games',user.id,cursor);
          const queue=page.games.slice();
          async function worker(){
            while(queue.length && session===run){
              const game=queue.shift();
              try{
                let next='';
                do{
                  const data=await get('passes',game.id,next);
                  if(session!==run)return;
                  for(const p of data.passes){
                    found++;
                    const price=p.isForSale?(p.price!=null?p.price+' R$':'—'):t('Off sale','Не продаётся');
                    if(!/^[1-9]\d{0,15}$/.test(p.id))continue;
                    const passRow=record(output,p.name,game.name+' · '+price,t('Check','Проверить'),()=>{
                      state.player=user.name;
                      state.checkId=fromFinder=String(p.id);
                      go('check');
                    });
                    const passAnchor=document.createElement('a');
                    passAnchor.href=cardLink(p.id);
                    passAnchor.textContent='#'+p.id+' ↗';passAnchor.target='_blank';passAnchor.rel='noopener';
                    passRow.firstElementChild.append(passAnchor);
                  }
                  next=data.next;
                }while(next && session===run);
                scanned++;
              }catch(e){if(e.message==='429')throw e;skipped++;}
            }
          }
          await Promise.all([worker(),worker(),worker()]);
          if(session!==run)return;
          status.textContent='@'+user.name+' · '+t('Games','Игр')+' '+scanned+' · '+t('Passes','Геймпассов')+' '+found+(skipped?t(' · Unavailable ',' · Недоступно ')+skipped:'');
          if(page.next){
            const more=document.createElement('button');
            more.className='more';more.textContent=t('Search more games','Искать в следующих играх');
            more.onclick=()=>{more.remove();batch(page.next).catch(error);};
            output.append(more);
          }
        }
        await batch('');
      }catch(e){error(e);}
    };
    if(state[key]) form.requestSubmit();
  }
  window.addEventListener('hashchange',()=>{
    render();
    if($('toolnav').getBoundingClientRect().top<0)$('toolnav').scrollIntoView();
  });
  $('language').addEventListener('click',render);
  render();
  loadMarket();
  setInterval(loadMarket,600000);
})();
