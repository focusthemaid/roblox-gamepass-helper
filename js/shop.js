(() => {
  const $ = id => document.getElementById(id);
  const t = (en,ru) => document.documentElement.lang === 'ru' ? ru : en;
  const pages = ['home','check','find','prices','order','receipt'];
  const icons = ['compass','ticket','globe','robux','bag','copy'];
  const tabs = () => [t('Home','Главная'),t('Checker','Проверка'),t('Finder','Поиск'),t('Price list','Прайс'),t('Order','Заказ'),t('Receipt','Квитанция')];
  const state = {rate:localStorage.getItem('shopRate')||'',amount:'1000',buyer:'',pass:'',checkId:'',player:'',reference:'VS-'+Date.now().toString().slice(-8)};
  const floors=[1250,1050,550];
  const clothing=()=>category==='clothing';
  const isGoods=key=>key==='accessories'||key==='clothing';
  const catalogKey=()=>clothing()?'vetalClothingItems':'vetalCustomItems';
  const readCatalog=()=>JSON.parse(localStorage.getItem(catalogKey())||'[]');
  const catalog=()=>[
    ...names().map((name,item)=>({item,name})),
    ...custom
  ];
  const lineName=(r,key=category)=>r.name??names(key)[r.item]??custom.find(x=>x.item===r.item)?.name;
  function saveCatalog(next){
    try{localStorage.setItem(catalogKey(),JSON.stringify(next));}
    catch{alert(t('Unable to save the catalog.','Не удалось сохранить каталог.'));return false;}
    custom=next;
    return true;
  }
  const accessories=floors.map((min,i)=>Math.max(min,Number(localStorage.getItem('accessory'+i))||0));
  const names=(key=category)=>key==='clothing'?[t('Clothing','Одежда')]:[t('Head accessories','Аксессуары на голову'),t('Body accessories','Аксессуары на тело'),t('Self-published accessories','Аксессуары на самостоятельный выпуск')];
  const symbols={RUB:'₽',USD:'$',EUR:'€'};
  let currency=localStorage.getItem('currency')||'RUB';
  if(!Object.hasOwn(symbols,currency))currency='RUB';
  let market={},fx={RUB:1,USD:83.4458,EUR:89.3788},fxDate='2026-12-19';
  let category=localStorage.getItem('category')||'accessories';
  if(!['accessories','clothing','plus','pass'].includes(category))category='accessories';
  let custom=readCatalog();
  let clothingPrice=Number(localStorage.getItem('clothingPrice'))||250;
  const unit=()=>symbols[currency];
  const convert=rub=>Math.round(rub/fx[currency]*100)/100;
  const minPrice=i=>clothing()?0.01:Math.ceil(floors[i]*100/fx[currency])/100;
  function itemPrice(i){
    if(clothing()&&i===0)return Math.max(.01,convert(clothingPrice));
    if(i<floors.length)return Math.max(minPrice(i),convert(accessories[i]));
    const product=custom.find(x=>x.item===i)??activeLines().find(x=>x.item===i);
    return Math.max(0.01,convert(product.rub));
  }
  const keyRate=()=>category==='plus'?'plusRate':'shopRate';
  const readRate=()=>{
    const rub=Number(localStorage.getItem(keyRate())?.replace(',','.'));
    state.rate=rub>0?String(convert(rub)):'';
  };
  readRate();
  const method=()=>clothing()?t('Clothing','Одежда'):category==='plus'?'Roblox Plus':category==='pass'?t('Gamepass','Геймпасс'):t('Accessories','Аксессуары');
  function choose(key){
    if(key!==category){
      if(isGoods(category))carts[category]=cart;
      category=key;
      custom=readCatalog();
      cart=carts[key]??[{item:0,quantity:'1'}];
    }
    localStorage.setItem('category',key);
    readRate();
  }
  function toolbar(){
    const bar=document.createElement('div');
    bar.className='shopbar';
    const group=document.createElement('div');
    group.className='methods';
    ['accessories','clothing','plus','pass'].forEach((key,i)=>{
      const b=document.createElement('button');
      b.textContent=[t('Accessories','Аксессуары'),t('Clothing','Одежда'),'Roblox Plus',t('Gamepass','Геймпасс')][i];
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
  function productEditor(parent,onSave){
    const panel=document.createElement('details');
    panel.className='productEditor';
    panel.innerHTML='<summary>'+t('+ Create custom item','+ Создать свою позицию')+'</summary>'+
      '<form><label>'+t('Name','Название')+'<input name="title" required maxlength="48" placeholder="'+(clothing()?t('e.g. Hoodie','Например, худи'):t('e.g. Backpack','Например, рюкзак'))+'"></label>'+
      '<label>'+t('Unit price','Цена за штуку')+' · '+unit()+'<input name="price" type="number" required min="0.01" step="0.01"></label>'+
      '<button class="addLine">'+t('Add','Добавить')+'</button></form>';
    parent.append(panel);
    const form=panel.querySelector('form'),title=form.elements.title,price=form.elements.price;
    const submit=form.querySelector('button');
    let editing=null;
    title.oninput=()=>title.setCustomValidity('');
    panel.ontoggle=()=>{
      if(!panel.open){
        editing=null;form.reset();title.setCustomValidity('');
        submit.textContent=t('Add','Добавить');
      }
    };
    form.onsubmit=e=>{
      e.preventDefault();
      const name=title.value.trim().replace(/\s+/g,' ');
      if(!name||catalog().some(x=>x.item!==editing?.item&&x.name.toLowerCase()===name.toLowerCase())){
        title.setCustomValidity(name?t('Item already exists','Такая позиция уже есть'):t('Enter a name','Введите название'));
        title.reportValidity();return;
      }
      const item=editing?.item??Date.now();
      const rub=editing&&itemPrice(item)===price.valueAsNumber?editing.rub:price.valueAsNumber*fx[currency];
      const product={item,name,rub};
      if(!saveCatalog(editing?custom.map(x=>x.item===item?product:x):[...custom,product]))return;
      panel.open=false;
      onSave(item);
    };
    return product=>{
      editing=product;panel.open=true;
      title.value=product.name;title.setCustomValidity('');
      price.value=itemPrice(product.item);
      submit.textContent=t('Save','Сохранить');
      title.focus();
    };
  }
  function accessoryList(){
    grid(heading(1,method())+
      '<div class="accessfields">'+names().map((name,i)=>'<label>'+name+'<div class="costline"><input id="cost'+i+'" type="number" step="0.01" min="'+minPrice(i)+'" value="'+itemPrice(i)+'"><span>'+(clothing()?t('Per item','За 1 шт.'):t('Min. ','От ')+money(minPrice(i)))+'</span></div></label>').join('')+'</div>'+
      '<div class="hint" id="notice" role="status">'+t('Edits are saved in this browser.','Изменения сохраняются в браузере.')+'</div>'+
      '<div class="actions"><button id="saveList">'+t('Save PNG','Скачать PNG')+'</button><button id="resetList">'+t('Reset prices','Сбросить цены')+'</button></div><div id="fallback" class="hint"></div>',
      heading(5,t('Price list preview','Прайс для клиентов'))+'<canvas id="card" width="1000" height="940"></canvas>');
    const refresh=()=>{
      const rows=catalog().map(({name,item})=>[name,money(itemPrice(item))]);
      drawCard(rows);
      $('fallback').replaceChildren();
    };
    (clothing()?[0]:floors).forEach((min,i)=>{
      const field=$('cost'+i);
      field.oninput=()=>{
        if(field.validity.valid && field.valueAsNumber>=minPrice(i)){
          if(clothing()){
            clothingPrice=field.valueAsNumber*fx[currency];
            localStorage.setItem('clothingPrice',clothingPrice);
          }else{
            accessories[i]=field.valueAsNumber===minPrice(i)?min:field.valueAsNumber*fx[currency];
            localStorage.setItem('accessory'+i,accessories[i]);
          }
          $('notice').textContent=t('Saved','Сохранено');
          refresh();
        }else $('notice').textContent=t('Minimum price: ','Минимальная цена — ')+money(minPrice(i));
      };
      field.onblur=()=>field.value=itemPrice(i);
    });
    const fields=document.querySelector('.accessfields');
    const edit=productEditor(fields,()=>render());
    custom.forEach(product=>{
      const row=document.createElement('div');
      row.className='productRow';
      const label=document.createElement('strong');
      label.textContent=product.name;
      const price=document.createElement('span');
      price.textContent=money(itemPrice(product.item));
      const change=document.createElement('button'),remove=document.createElement('button');
      change.textContent=t('Edit','Изменить');
      change.onclick=()=>edit(product);
      remove.textContent='×';
      remove.setAttribute('aria-label',t('Remove ','Удалить ')+product.name);
      remove.onclick=()=>{
        if(!confirm(t('Remove from price list? ','Убрать из прайса? ')+product.name))return;
        if(!saveCatalog(custom.filter(x=>x.item!==product.item)))return;
        if(!activeLines().some(x=>x.item===product.item)){
          cart=cart.filter(x=>x.item!==product.item);
          if(!cart.length)cart=[{item:0,quantity:'1'}];
        }
        render();
      };
      row.append(label,price,change,remove);
      fields.insertBefore(row,fields.lastElementChild);
    });
    $('resetList').onclick=()=>{
      if(clothing()){clothingPrice=250;localStorage.removeItem('clothingPrice');}
      else floors.forEach((v,i)=>{accessories[i]=v;localStorage.removeItem('accessory'+i);});
      render();
    };
    $('saveList').onclick=()=>savePNG((clothing()?'Vetal-Clothing-':'Vetal-Accessories-')+currency,'fallback');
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
    if(current==='prices')isGoods(category)?accessoryList():prices();
    if(['order','receipt'].includes(current))order();
    if(['check','find'].includes(current))lookup();
    if(['prices','order','receipt'].includes(current))toolbar();
    const panel=current==='home'?$('home'):$('shop').querySelector('.grid');
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)panel.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:360,easing:'cubic-bezier(.22,1,.36,1)'});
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
    active=null;draft=fresh();carts={};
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
    const packages=[100,250,500,1000,2500,5000];
    grid(heading(3,method()+t(' transfer',' · Перевод Robux'))+
      '<div class="fields">'+rateField()+amountField()+'</div>'+rateNote()+
      '<div class="total">'+(plus?t('Direct transfer','Без комиссии'):t('Gamepass price','Цена геймпасса'))+'<b id="gross"></b></div><div class="total">'+t('Total','Итого')+'<strong id="sum"></strong></div>'+
      '<div class="actions"><button id="create">'+createLabel()+'</button><button id="saveList">'+t('Save PNG','Скачать PNG')+'</button></div><div id="fallback" role="status" class="hint"></div>'+
      '<div id="pricePreview" hidden><h3>'+t('Price list preview','Прайс для клиентов')+'</h3><canvas id="card"></canvas></div>',
      heading(1,t('Robux packages','Пакеты Robux'))+'<div id="packages"></div>');
    bind(()=>{
      $('gross').textContent=amount()?(plus?amount():gross(amount()))+' R$':'—';
      $('sum').textContent=amount()&&rate()?price(amount()):'—';
      $('packages').replaceChildren();
      $('fallback').replaceChildren();
      $('pricePreview').hidden=!rate();
      if(rate()){
        const rows=packages.map(n=>[n.toLocaleString(t('en-US','ru-RU'))+' R$',price(n),gross(n).toLocaleString(t('en-US','ru-RU'))+' R$']);
        drawCard(rows);
      }else{
        $('fallback').textContent=t('Set your rate to preview and download the price list.','Введите свой курс для просмотра и скачивания прайса.');
      }
      for(const n of packages){
        record($('packages'),n+' Robux',plus?t('No fee','Без комиссии'):t('Pass price','Геймпасс')+' · '+gross(n)+' R$',rate()?price(n):t('Select','Выбрать'),()=>{
          state.amount=String(n);
          render();
          $('rate').focus();
        });
      }
    });
    $('saveList').onclick=()=>{
      if(!rate()){$('rate').focus();return;}
      savePNG('Vetal-'+(plus?'Roblox-Plus':'Gamepass')+'-'+currency,'fallback');
    };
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
  let carts={};
  let cart=[{item:0,quantity:'1'}];
  function savedLines(row){
    if(!row||!isGoods(row.category))return [];
    return row.items??[{item:row.item,quantity:row.quantity??1,unitPrice:row.unitPrice??row.total}];
  }
  const activeLines=()=>active?.category===category?savedLines(active):[];
  function lineItems(){
    const saved=active?.currency===currency?activeLines():[];
    return cart.map(({item,quantity})=>{
      const unitPrice=saved.find(r=>r.item===item)?.unitPrice??itemPrice(item);
      const count=/^\d+$/.test(quantity)&&+quantity<=10000000?Number(quantity):0;
      const product=activeLines().find(x=>x.item===item)??custom.find(x=>x.item===item);
      return {item,quantity:count,unitPrice,cents:Math.round(unitPrice*100)*count,
        ...(item>=floors.length?{name:product.name,rub:product.rub}:{})};
    });
  }
  const accessoryTotal=()=>lineItems().reduce((sum,r)=>sum+r.cents,0)/100;
  function editLines(refresh){
    const box=$('cart');
    box.replaceChildren();
    const options=catalog();
    for(const line of activeLines()){
      if(line.name&&!options.some(x=>x.item===line.item))options.push(line);
    }
    const available=options.filter(x=>!cart.some(r=>r.item===x.item));
    cart.forEach((entry,index)=>{
      const row=document.createElement('div');
      row.className='cartRow';
      row.innerHTML='<div class="cartTop"><select></select><button type="button">×</button></div><div class="cartBottom"><label>'+t('Quantity','Количество')+'<input type="number" min="1" max="10000000" step="1"></label><div><span></span><strong></strong></div></div>';
      const select=row.querySelector('select'),remove=row.querySelector('button'),qty=row.querySelector('input');
      select.setAttribute('aria-label',(clothing()?t('Clothing item ','Предмет одежды '):t('Accessory ','Аксессуар '))+(index+1));
      options.forEach(({name,item})=>{
        const label=activeLines().find(x=>x.item===item)?.name??name;
        if(entry.item===item||!cart.some(x=>x.item===item))select.add(new Option(label,item,false,entry.item===item));
      });
      select.onchange=()=>{entry.item=Number(select.value);editLines(refresh);};
      remove.hidden=cart.length===1;
      remove.setAttribute('aria-label',t('Remove ','Убрать ')+select.selectedOptions[0].text);
      remove.onclick=()=>{cart.splice(index,1);editLines(refresh);};
      qty.value=entry.quantity;
      qty.setAttribute('aria-label',t('Quantity','Количество')+' · '+select.selectedOptions[0].text);
      qty.oninput=()=>{entry.quantity=qty.value;refresh();};
      box.append(row);
    });
    const add=document.createElement('button');
    add.className='addLine';
    add.textContent=clothing()?t('+ Add clothing item','+ Добавить одежду'):t('+ Add accessory','+ Добавить аксессуар');
    add.hidden=!available.length;
    const appendItem=item=>{
      cart.push({item,quantity:'1'});
      editLines(refresh);
      box.querySelector('.cartRow:last-of-type select').focus();
    };
    add.onclick=()=>appendItem(available[0].item);
    box.append(add);
    productEditor(box,appendItem);
    refresh();
  }

  function openOrder(row){
    active=row;
    draft=row?{...row.meta}:fresh();
    selected=row?.selected||null;
    carts={};
    if(row){category=row.category;custom=readCatalog();}
    cart=isGoods(row?.category)?savedLines(row).map(r=>({item:r.item,quantity:String(r.quantity)})):[{item:0,quantity:'1'}];
    state.reference=row?.reference||'VS-'+Date.now().toString().slice(-9);
    state.buyer=row?.buyer||'';
    state.pass=row?.pass||'';

    state.amount=row?.amount||'1000';
    if(row){
      currency=row.currency;state.rate=row.rate;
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
      const label=isGoods(row.category)?savedLines(row).map(r=>lineName(r,row.category)+' × '+r.quantity).join(' · '):(row.category==='plus'?'Roblox Plus':t('Gamepass','Геймпасс'))+' · '+row.amount+' R$';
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
        items:isGoods(category)?lineItems():[],
        total:isGoods(category)?accessoryTotal():Math.round(amount()*Math.round(rate()*100)/1000)/100};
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
    const png=current==='receipt',acc=isGoods(category),plus=category==='plus';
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
          return [lineName(r),subtotal,detail];
        });
        rows.splice(1,5,...lines,[t('Total','Итого'),valid?money(accessoryTotal()):'—']);
      }
      if(plus){
        rows[2]=[t('Method','Способ'),'Roblox Plus'];
        rows[4]=[t('Transfer fee','Комиссия'),'0%'];
      }
      const title=(clothing()?t('Clothing · ','Одежда · '):'')+t('Order','Заказ')+' #'+state.reference.trim();
      const disclaimer=t('Order summary · Not proof of payment','Детали заказа · Не подтверждает оплату');
      text=['Vetal Shop · '+title,dateLabel(draft.date)+' · '+stages()[draft.stage],draft.due?t('Due ','Срок до ')+dateLabel(draft.due):'',...rows.map(([k,v,detail])=>k+': '+(detail?detail+' = ':'')+v),id?link(id):'',id&&staticSite?cardLink(id):'','',disclaimer].join('\n');
      if(!png)$('message').textContent=text;
      else drawCard(rows,{title,disclaimer});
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
  // One canvas layout for customer price lists and order summaries.
  function drawCard(rows,order=null){
    const canvas=$('card'), c=canvas.getContext('2d');
    const list=!order, acc=isGoods(category), plus=category==='plus';
    const ink='#10223c',muted='#52667f';
    const [accent,glow,tint]=clothing()?['#a12866','#d24287','#fce8f2']:acc?['#5942ce','#7539ec','#efeaff']:
      plus?['#007367','#00a894','#dcf8f2']:['#105bce','#1677ef','#e4efff'];
    const content=list?rows:rows.slice(1,-1);
    const rowHeight=list?(acc?149:108):(acc?128:91);
    const start=list?367:427;
    const cut=start+content.length*rowHeight+14;
    const footerHeight=list?202:110;
    const height=cut+(list?86:162)+footerHeight;
    canvas.width=1080;canvas.height=height;
    function rect(x,y,w,h,r,color){
      c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
    }
    function text(value,x,y,size,color,max,align='left',weight=600){
      c.textAlign=align;c.fillStyle=color;
      c.font=weight+' '+size+'px "Segoe UI",Arial,sans-serif';
      c.fillText(String(value),x,y,max);
    }
    const bg=c.createLinearGradient(0,height*.55,1080,0);
    bg.addColorStop(0,'#08192f');bg.addColorStop(.55,'#123360');bg.addColorStop(1,glow);
    c.fillStyle=bg;c.fillRect(0,0,1080,height);
    c.save();c.translate(888,117);c.rotate(.32);
    for(let i=0;i<5;i++){
      const side=130+i*86;
      c.lineWidth=i===0?38:2;
      c.strokeStyle=i===0?'#ffffff24':'#ffffff2b';
      c.beginPath();c.roundRect(-side/2,-side/2,side,side,18+i*8);c.stroke();
    }
    c.restore();
    const logo=document.querySelector('#artwork img');
    rect(55,46,102,102,25,'#ffffff55');
    if(logo.naturalWidth){
      c.save();c.beginPath();c.roundRect(58,49,96,96,22);c.clip();c.drawImage(logo,58,49,96,96);c.restore();
    }else logo.addEventListener('load',()=>{if($('card')===canvas)drawCard(rows,order);},{once:true});
    text('Vetal Shop',180,113,51,'white',515);
    text(list?t('Price list','Прайс-лист')+'  /  '+method():order.title,55,229,54,'white',list?956:705);
    if(order){
      const [back,front]=[['#fff1cf','#864900'],['#dbebff','#1256ac'],['#d7fbe7','#086540'],['#ffe2e8','#a72749']][draft.stage];
      rect(775,172,250,70,35,back);
      text(stages()[draft.stage],900,218,32,front,222,'center');
    }
    // The two semicircles and perforation separate the summary from the details.
    rect(38,278,1004,height-footerHeight-278,34,'white');
    c.save();c.beginPath();c.roundRect(38,278,1004,height-footerHeight-278,34);c.clip();
    for(const x of [38,1042]){c.fillStyle=bg;c.beginPath();c.arc(x,cut,17,0,2*Math.PI);c.fill();}
    c.restore();
    if(list){
      text(clothing()?t('CLOTHING','ОДЕЖДА'):acc?t('ACCESSORY','АКСЕССУАР'):t('NET ROBUX','ROBUX НА РУКИ'),84,340,26,muted,400);
      if(!acc&&!plus)text(t('PASS PRICE','ЦЕНА ПРОПУСКА'),564,340,25,muted,294,'center');
      text(t('PRICE','ЦЕНА')+'  /  '+currency,996,340,26,muted,280,'right');
    }else{
      text(t('CUSTOMER','ПОКУПАТЕЛЬ'),84,335,24,muted,370);
      text(rows[0][1],84,387,38,ink,540);
      text(t('ORDER DATE','ДАТА ЗАКАЗА'),996,335,24,muted,330,'right');
      text(dateLabel(draft.date),996,387,36,ink,310,'right');
    }
    content.forEach(([name,value,detail],i)=>{
      const y=start+i*rowHeight,mid=y+rowHeight/2;
      rect(84,y,912,2,0,'#e5ecf5');
      if(list){
        rect(84,mid-29,59,58,17,tint);
        text(String(i+1).padStart(2,'0'),114,mid+10,26,accent,50,'center');
        if(acc&&!clothing()&&i===2&&document.documentElement.lang==='ru'){
          text('Аксессуары',166,mid-4,36,ink,490);
          text('на самостоятельный выпуск',166,mid+39,31,muted,504);
        }else text(name,166,mid+13,37,ink,acc?500:240);
        if(!acc&&!plus)text(detail,564,mid+12,32,muted,230,'center');
        text(value,996,mid+14,43,accent,306,'right',700);
      }else{
        text(name,84,mid+(detail?-4:12),33,detail?ink:muted,detail?590:420);
        if(detail)text(detail,84,mid+38,29,muted,560);
        text(value,996,mid+12,36,ink,detail?300:460,'right');
      }
    });
    c.setLineDash([10,10]);c.strokeStyle='#c7d5e6';c.lineWidth=2;
    c.beginPath();c.moveTo(76,cut);c.lineTo(1004,cut);c.stroke();c.setLineDash([]);
    if(list){
      text(acc?t('Price per item','Цена за 1 шт.'):plus?t('Transfer fee 0%','Перевод без комиссии'):t('30% fee included','Комиссия 30% учтена'),84,cut+54,29,muted,490);
      text(acc?currency:money(rate())+' / 1 000 Robux',996,cut+54,29,accent,420,'right');
    }else{
      rect(65,cut+25,950,111,23,tint);
      text(rows.at(-1)[0],96,cut+96,38,ink,240);
      text(rows.at(-1)[1],980,cut+99,54,accent,610,'right',700);
    }
    if(list){
      const social=host=>document.querySelector('.socials a[href^="https://'+host+'/"]');
      const telegram=social('t.me'),discord=social('discord.gg'),group=social('www.roblox.com');
      function contact(anchor,x,y,color){
        c.save();
        c.translate(x,y);
        c.fillStyle=color;c.beginPath();c.arc(0,0,26,0,2*Math.PI);c.fill();
        c.scale(1.35,1.35);c.translate(-12,-12);
        c.fillStyle='white';
        c.fill(new Path2D(anchor.querySelector('path').getAttribute('d')),'evenodd');
        c.restore();
      }
      const y=height-141;
      contact(telegram,79,y,'#168bcb');
      text('@'+telegram.pathname.slice(1),123,y+11,33,'white',385);
      contact(discord,576,y,'#5865f2');
      text(discord.host+discord.pathname,620,y+11,33,'white',407);
      rect(54,y+42,972,2,0,'#ffffff30');
      contact(group,440,y+84,'#3074df');
      text(group.title,484,y+95,33,'white',245);
      return;
    }
    const footerY=height-55;
    c.fillStyle='#47b6ed';c.beginPath();c.arc(79,footerY,23,0,2*Math.PI);c.fill();
    c.fillStyle='white';c.beginPath();c.moveTo(63,footerY);c.lineTo(93,footerY-12);c.lineTo(87,footerY+13);c.lineTo(76,footerY+5);c.lineTo(86,footerY-6);c.lineTo(72,footerY+3);c.fill();
    text('@RobloxVetalShop',117,footerY+11,32,'white',355);
    text(order.disclaimer,1022,footerY+9,25,'#dceaff',528,'right',450);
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
