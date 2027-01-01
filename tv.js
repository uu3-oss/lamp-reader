// ---- TV：遙控器、本機檔案、選單 ----
const api=(c,q)=>fetch('/'+c+'?'+new URLSearchParams(q));
const rfile=(path,size)=>({name:path.split('/').pop(),size,slice:(a,b=size)=>({arrayBuffer:async()=>(await api('read',{p:path,o:a,n:b-a})).arrayBuffer()})});
const rdir=path=>({name:path,async *values(){
  for(const x of await(await api(path?'ls':'roots',{p:path})).json()){
    const full=path?path+'/'+x.n:x.n;
    yield x.d?{...rdir(full),name:x.n,kind:'directory'}:{name:x.n,kind:'file',getFile:async()=>rfile(full,x.s)};
  }}});
const css=document.createElement('style');
css.textContent=`header button:not(#lang):not(#size),#pathrow button,#bar,#search{display:none!important}iframe{margin:0}.card:focus .cv{outline:5px solid #B4682E}.card div:nth-child(2){margin-top:10px}
.sz0 .card{width:105px}.sz0 .cv{height:147px;font-size:30px}.sz2 .card{width:205px}.sz2 .cv{height:287px;font-size:56px}#gx{display:none}#glist .g:focus{border-width:6px}#seek{display:none}#num{display:none}#size:focus,#lang:focus{outline:4px solid #B4682E}#menu{position:fixed;left:25%;width:50%;top:3%;max-height:84%;overflow:auto;padding:8px;background:#eef4f6;color:#111;border-radius:8px;box-shadow:0 8px 30px #000a}
#menu div{padding:3px 14px;font-size:14px;line-height:20px}#menu .hd{font-weight:bold;border-bottom:1px solid #999;margin-bottom:4px}#menu .now{color:#d32f2f;font-weight:bold;box-shadow:inset 6px 0 #d32f2f}#menu .on{background:#B4682E;color:#fff}#menu .sorting{background:#e53935}#nx{display:none}
#ask{position:fixed;left:32%;top:30%;width:36%;background:#eef4f6;color:#111;border-radius:10px;padding:12px;box-shadow:0 0 0 100vmax #0008;z-index:9}#ask div{padding:10px 14px;border-radius:6px}#ask .on{background:#B4682E;color:#fff}
#toast{position:fixed;left:50%;top:40%;transform:translateX(-50%);background:#000d;color:#fff;padding:10px 20px;border-radius:8px}
#clock{left:50%;transform:translateX(-50%)}#pill{right:20px}#pill,#clock{position:fixed;bottom:16px;background:#000d;color:#fff;border-radius:20px;padding:8px 18px}`;
document.head.append(css);
const menu=document.createElement('div'),pill=document.createElement('div'),clock=document.createElement('div');menu.id='menu';pill.id='pill';clock.id='clock';
// 右下：頁碼（開啟頁碼或選單時顯示）；下方正中：時間（只在選單開啟時）
function info(){
  pill.hidden=!(cur&&(M||cfg.pn!==false)&&$('num').textContent);clock.hidden=!(cur&&(M||cfg.clock));
  pill.textContent=$('num').textContent;
  clock.textContent=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
}
pill.hidden=clock.hidden=true;document.body.append(pill,clock);
new MutationObserver(info).observe($('num'),{childList:true});
let M=null,sel=0;
const reflow=f=>{const ratio=cur.page/cur.pages||0;f();save('cfg',cfg);show({ratio})};
let isMain=true,order=false;
const onoff=v=>v?'on':'off';
const act=(name,val,ok,lr)=>({t:val===''?name:`${name}：${val}`,ok,lr});
const cyc=(key,n,def)=>d=>reflow(()=>cfg[key]=((cfg[key]??def)+(d||1)+n)%n);
const ITEMS={
  toc:()=>act(T('目錄','Contents'),'',()=>{if(!cur.book.toc.length)return;const now=tocIndex();M=cur.book.toc.map(([i,n],k)=>({t:(k===now?'● ':'')+n,now:k===now,ok:()=>{cur.pos=i;show();shut()}}));isMain=false;sel=Math.max(0,now)}),
  find:()=>act(T('搜尋','Search'),'',tvSearch),
  jump:()=>act(T('跳頁','Go to page'),`◀ ${cur.page+1}/${cur.pages} ▶`,null,d=>go(cur.page+d*5)),
  chap:()=>act(T('章節','Chapter'),`◀ ${cur.pos+1}/${cur.book.spine.length} ▶`,null,d=>{if(cur.book.spine[cur.pos+d]){cur.pos+=d;show()}}),
  zoom:()=>act(T('字體大小','Font size'),`◀ ${cfg.zoom}% ▶`,null,d=>reflow(()=>cfg.zoom=Math.max(70,Math.min(415,cfg.zoom+d*15)))),
  fx:()=>{const f=d=>{cfg.fx=((cfg.fx||0)+d+6)%6;save('cfg',cfg)};return act(T('轉場','Transition'),`◀ ${fxNames()[cfg.fx||0]} ▶`,()=>f(1),f)},
  space:()=>act(T('行距','Line spacing'),`◀ ${[T('小','S'),T('中','M'),T('大','L')][cfg.ls??1]} ▶`,cyc('ls',3,1),cyc('ls',3,1)),
  margin:()=>act(T('邊距','Margin'),`◀ ${[T('小','S'),T('中','M'),T('大','L')][cfg.mg??0]} ▶`,cyc('mg',3,0),cyc('mg',3,0)),
  font:()=>act(T('字體','Font'),`◀ ${fontName(cfg.fontFile)} ▶`,()=>nextFont(1),nextFont),
  theme:()=>act(T('主題','Theme'),`◀ ${themeNames()[cfg.theme]} ▶`,cyc('theme',4,0),cyc('theme',4,0)),
  gallery:()=>act(T('插圖','Images'),'',()=>{shut();gallery()}),
  dbl:()=>act(T('版面','Layout'),cfg.dbl?T('雙頁','2 pages'):T('單頁','1 page'),()=>reflow(()=>cfg.dbl=!cfg.dbl)),
  pn:()=>act(T('頁碼','Page number'),onoff(cfg.pn!==false),()=>{cfg.pn=cfg.pn===false;save('cfg',cfg)}),
  clock:()=>act(T('時間','Clock'),onoff(cfg.clock),()=>{cfg.clock=!cfg.clock;save('cfg',cfg)}),
  lang:()=>act('語言 / Language',zh()?'中文':'English',()=>{reflow(()=>cfg.lang=zh()?'en':'zh');applyLang()})};
const ids=()=>[...new Set([...(cfg.order||[]),...Object.keys(ITEMS)])].filter(k=>ITEMS[k]);
function draw(){
  if(!M)return;
  if(isMain)M=ids().map(k=>ITEMS[k]());
  const chapter=cur.book.toc.filter(([i])=>i<=cur.pos).pop()?.[1]||`${T('章節','Chapter')} ${cur.pos+1}`;
  menu.replaceChildren(...[{t:`${$('title').textContent.replace(/\.epub$/i,'')}・${chapter}`},...M].map((m,i)=>Object.assign(document.createElement('div'),{textContent:m.t,className:i===0?'hd':(M[i-1].now?'now ':'')+(i-1===sel?(order?'on sorting':'on'):'')})));
  menu.children[sel+1]?.scrollIntoView({block:'nearest'});
  info();
}
function shut(){M=null;order=false;menu.remove();info()}
setInterval(()=>{draw();info()},500);
function toast(text){const d=Object.assign(document.createElement('div'),{id:'toast',textContent:text});document.body.append(d);setTimeout(()=>d.remove(),1500)}
const paint=()=>cur.notes.forEach((n,i)=>{n.style.setProperty('outline',i===cur.ni?'4px solid #e53935':'none','important')});
function noteMode(){
  const w=frame.contentWindow;
  const list=[...w.document.querySelectorAll('a[href],img')].filter(n=>{const r=n.getBoundingClientRect();return r.width&&r.left>=0&&r.left<w.innerWidth&&isNote(n)});
  if(!list.length)return toast(T('本頁沒有註解','No notes on this page'));
  cur.notes=list;cur.ni=0;paint();
}
function endNotes(){cur.notes.forEach(n=>{n.style.removeProperty('outline')});cur.notes=null}
let lastQuery='';
async function tvSearch(){
  const c=cur,input=prompt(T('搜尋全書','Search book'),lastQuery);
  if(!input||cur!==c)return;
  lastQuery=input;const q=input.toLowerCase(),found=[];
  shut();toast(T('搜尋中…','Searching…'));
  for(let i=0;i<c.book.spine.length&&found.length<200;i++){
    c.texts[i]??=textNodes(xml(await c.book.z.text(c.book.spine[i]),'text/html').body).map(n=>n.data).join('');
    if(cur!==c)return;
    const text=c.texts[i],low=text.toLowerCase();
    for(let at=low.indexOf(q);at>=0&&found.length<200;at=low.indexOf(q,at+q.length))
      found.push({t:text.slice(Math.max(0,at-12),at+q.length+24),ok:()=>{cur.pos=i;show({hit:[at,q.length]});shut()}});
  }
  if(!found.length)return toast(T('找不到','Not found'));
  M=found;isMain=false;order=false;sel=0;document.body.append(menu);draw();
}
// ---- 使用者字型：內部儲存或 USB 最外層的 fonts 資料夾 ----
let fontList=[],fontCache={};
async function loadFonts(){try{fontList=await(await api('fonts',{})).json()}catch{fontList=[]}draw()}
function tvFont(path){
  return fontCache[path]??=(async()=>{
    try{const n=(await(await api('stat',{p:path})).json()).s;if(!(n>0))throw 0;
      return URL.createObjectURL(await(await api('read',{p:path,o:0,n})).blob())}
    catch{delete fontCache[path];return null}
  })();
}
const fontName=p=>fontList.includes(p)?p.split('/').pop().replace(/\.\w+$/,''):T('預設','Default');
function nextFont(d){
  const all=['',...fontList],i=Math.max(0,all.indexOf(cfg.fontFile||''));
  reflow(()=>cfg.fontFile=all[(i+d+all.length)%all.length]);
}
function move(dir){
  const list=[...document.querySelectorAll($('gal').hidden?'.card,#lang,#size':'#gal .g')].filter(x=>x.offsetParent), a=document.activeElement;
  if(!list.includes(a))return list[0]?.focus();
  const r=a.getBoundingClientRect(),[dx,dy]={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[dir];
  let best,score=1e9;
  for(const x of list){const q=x.getBoundingClientRect(),X=q.left-r.left,Y=q.top-r.top,f=X*dx+Y*dy;
    if(f<20)continue;const v=f+Math.abs(X*dy+Y*dx)*3;if(v<score){score=v;best=x}}
  best?.focus();best?.scrollIntoView({block:'center'});
}
let ask=null;
function drawAsk(){
  ask.box.replaceChildren(...[ask.title,...ask.items.map(x=>x[0])].map((t,i)=>Object.assign(document.createElement('div'),{textContent:t,className:i&&i-1===ask.sel?'on':''})));
}
function openAsk(key,items){
  items=[...items,[T('取消','Cancel'),()=>{}]];
  ask={items,sel:items.length-1,title:key.split('/').filter(Boolean).pop(),box:Object.assign(document.createElement('div'),{id:'ask'})};
  document.body.append(ask.box);drawAsk();
}
const askPin=key=>openAsk(key,[
  [T('移除捷徑','Remove pin'),async()=>{await store.set((await store.get()).filter(m=>m.key!==key));render()}],
  [T('調整順序','Reorder'),()=>{sorting=key;render()}]]);
const askRecent=key=>openAsk(key,[[T('從最近閱讀移除','Remove from recent'),()=>removeRecent(key)]]);
function askKey(k){
  const n=ask.items.length;
  if(k==='up'||k==='down'){ask.sel=(ask.sel+(k==='up'?n-1:1))%n;return drawAsk()}
  if(k!=='ok'&&k!=='back')return;
  const {items,sel,box}=ask;ask=null;box.remove();
  if(k==='ok')items[sel][1]();
}
window.tvKey=k=>{
  if(ask){askKey(k);return}
  const dir={left:-1,up:-1,right:1,down:1}[k];
  if(!$('note').hidden){if(k==='ok'||k==='back')closeNote();else if(dir)$('ntext').scrollBy(0,dir*120);return}
  if(!$('gal').hidden){
    if(k==='back')closeGallery();else if(k==='ok')document.activeElement.click?.();else if(k!=='menu'&&k!=='long')move(k);
    return;
  }
  if(!cur){
    const a=document.activeElement;
    if(sorting){if(dir)moveMark(dir);else endSort()}
    else if(k==='long'){if(a.dataset.mark)askPin(a.dataset.mark);else if(a.dataset.recent)askRecent(a.dataset.recent);else a.click?.()}
    else if(k==='ok')a.click?.();
    else if(k==='back'){if(stack.length<2)return 'exit';stack.pop();render()}
    else if(k!=='menu')move(k);
    return;
  }
  if(cur.notes){
    if(dir){cur.ni=(cur.ni+dir+cur.notes.length)%cur.notes.length;paint()}else if(k==='ok')openNote(cur.notes[cur.ni]);else if(k==='back')endNotes();
    return;
  }
  if(!M){
    if(k==='left'||k==='up')turn(-1);else if(k==='right'||k==='down')turn(1);
    else if(k==='back')close_();
    else if(k==='long')noteMode();
    else{M=[];isMain=true;sel=0;document.body.append(menu);draw();loadFonts()}
    return;
  }
  if(order){
    if(k==='up'||k==='down'){const o=ids(),j=sel+dir;if(j>=0&&j<o.length){[o[sel],o[j]]=[o[j],o[sel]];cfg.order=o;save('cfg',cfg);sel=j}}
    else if(k==='ok'||k==='back')order=false;
  }else if(k==='up'||k==='down')sel=(sel+dir+M.length)%M.length;
  else if(k==='left'||k==='right')M[sel].lr?.(dir);
  else if(k==='long'){if(isMain)order=true}
  else if(k==='ok')M[sel].ok?.();
  else if(!isMain){isMain=true;sel=0}
  else return shut();
  draw();
};
// 首頁卡片用簡短名稱，避免長路徑被遮住
const plainCard=card;
card=(name,...rest)=>plainCard(String(name).replace(/^\/storage\/emulated\/0$/,T('本機瀏覽','This device')).replace(/^\/storage\//,'USB '),...rest);
// 首頁圖示大小：小、中、大
function sizeUI(){
  const n=cfg.size??1;$('home').classList.toggle('sz0',n===0);$('home').classList.toggle('sz2',n===2);
  $('size').hidden=false;$('size').textContent=T('圖示大小：','Icon size: ')+[T('小','S'),T('中','M'),T('大','L')][n];
}
$('size').onclick=()=>{cfg.size=((cfg.size??1)+1)%3;save('cfg',cfg);sizeUI()};
const baseLang=applyLang;applyLang=()=>{baseLang();sizeUI()};
store={get:async()=>load('marks',[]).map(key=>({key,h:rdir(key.slice(0,-1))})),set:async v=>save('marks',v.map(m=>m.key))};
stack=[{h:rdir(''),key:''}];
(async()=>{
  for(const k in hist)if(k.startsWith('/'))try{const x=await(await api('stat',{p:k})).json();if(x.s>0)all.set(k,rfile(k,x.s))}catch{}
  applyLang();await render();document.querySelector('.card')?.focus();
})();
