const http = require('node:http');
const fs = require('node:fs/promises');
const files = new Map(Object.entries({
  '/index.html':'text/html','/js/main.js':'text/javascript','/css/style.css':'text/css',
  '/js/shop.js':'text/javascript','/css/shop.css':'text/css','/vetal.png':'image/png','/hero.png':'image/png'
}));
function fail(status) { throw Object.assign(new Error(),{status}); }
async function request(url,body) {
  const response = await fetch('https://'+url,{
    signal:AbortSignal.timeout(9000),redirect:'error',
    ...(body && {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  });
  if(!response.ok) fail([400,404,429].includes(response.status)?response.status:502);
  return response.json();
}
const base='apis.roblox.com/game-passes/v1/';
async function api(path,params){
  if(path==='/api/market')return market();
  const q=params.get('q')||'';
  const cursor=encodeURIComponent(params.get('cursor')||'');
  if(cursor.length>2048) fail(400);
  if(path==='/api/user'){
    if(!/^@?[a-zA-Z0-9_]{1,20}$/.test(q)) fail(400);
    if(/^\d+$/.test(q)) {
      const user=await request('users.roblox.com/v1/users/'+q);
      return {id:user.id,name:user.name};
    }
    const result=await request('users.roblox.com/v1/usernames/users',{usernames:[q.replace(/^@/,'')],excludeBannedUsers:true});
    const user=result.data[0];
    if(!user) fail(404);
    return {id:user.id,name:user.name};
  }
  if(!/^[1-9]\d{0,15}$/.test(q)) fail(400);
  if(path==='/api/games'){
    const result=await request('games.roblox.com/v2/users/'+q+'/games?accessFilter=Public&limit=10&sortOrder=Desc&cursor='+cursor);
    return {games:result.data.map(({id,name})=>({id,name})),next:result.nextPageCursor};
  }
  if(path==='/api/passes'){
    const result=await request(base+'universes/'+q+'/game-passes?passView=Full&pageSize=50&pageToken='+cursor);
    return {passes:result.gamePasses.map(({id,name,isForSale,price})=>({id,name,isForSale,price})),next:result.nextPageToken};
  }
  if(path==='/api/check'){
    const [pass,pic]=await Promise.all([
      request(base+'game-passes/'+q+'/product-info'),
      request('thumbnails.roblox.com/v1/game-passes?gamePassIds='+q+'&size=150x150&format=Png&isCircular=false').catch(()=>null)
    ]);
    if(!pass.Name) fail(404);
    const image=pic?.data?.[0]?.imageUrl;
    return {id:q,name:pass.Name,creator:pass.Creator?.Name,price:pass.PriceInRobux,isForSale:pass.IsForSale,
      image:image?.startsWith('https://tr.rbxcdn.com/')?image:null};
  }
  fail(404);
}
http.createServer(async(req,res)=>{
  try{
    if(req.method!=='GET'||!['localhost:5173','127.0.0.1:5173'].includes(req.headers.host))fail(403);
    const {pathname,searchParams}=new URL(req.url,'http://localhost');
    const path=pathname==='/'?'/index.html':pathname;
    res.setHeader('Cache-Control','no-store');
    if(files.has(path)){
      const data=await fs.readFile(__dirname+path);
      return res.writeHead(200,{'Content-Type':files.get(path)}).end(data);
    }
    if(!path.startsWith('/api/'))fail(404);
    if(req.headers['sec-fetch-site']==='cross-site') fail(403);
    const data=await api(path,searchParams);
    res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(data));
  }catch(e){res.writeHead(e.status||502).end();}
}).listen(5173,'127.0.0.1');
let marketCache, pendingMarket;
async function market(){
  if(marketCache?.expires>Date.now())return marketCache;
  if(pendingMarket)return pendingMarket;
  pendingMarket=(async()=>{
    const [page,fx]=await Promise.allSettled([
      fetch('https://funpay.com/chips/99/',{signal:AbortSignal.timeout(7000)}).then(r=>r.ok?r.text():''),
      request('www.cbr-xml-daily.ru/daily_json.js')
    ]);
    const result={expires:Date.now()+600000,checked:Date.now()};
    for(const row of (page.value||'').split('<a href="https://funpay.com/chips/offer?').slice(1)){
      const offer=row.split('</a>')[0];
      const name=offer.match(/tc-server hidden-xxs">([^<]+)/)?.[1]||'';
      const key=name.startsWith('Roblox Plus')?'plus':name.startsWith('Game Pass')?'pass':null;
      const value=Number(offer.match(/class="tc-price"[^>]*>\s*<div>([\d.,]+)\s*<span class="unit">₽/)?.[1].replace(',','.'));
      const stock=Number(offer.match(/class="tc-amount" data-s="(\d+)"/)?.[1]);
      if(key && stock>=1000 && value>0 && value<(result[key]??Infinity))result[key]=value;
    }
    const rates=fx.value?.Valute;
    if(rates?.USD?.Value>0 && rates?.EUR?.Value>0){
      result.fx={USD:rates.USD.Value,EUR:rates.EUR.Value,RUB:1};
      result.date=fx.value.Date.slice(0,10);
    }
    marketCache=result;
    return result;
  })().finally(()=>pendingMarket=null);
  return pendingMarket;
}
