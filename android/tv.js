// ---- TV：遙控器、本機檔案、選單 ----
const api=(c,q)=>fetch('/'+c+'?'+new URLSearchParams(q));
const rfile=(path,size)=>({name:path.split('/').pop(),size,slice:(a,b=size)=>({arrayBuffer:async()=>(await api('read',{p:path,o:a,n:b-a})).arrayBuffer()})});
const rdir=path=>({name:path,async *values(){
  for(const x of await(await api(path?'ls':'roots',{p:path})).json()){
    const full=path?path+'/'+x.n:x.n;
    yield x.d?{...rdir(full),name:x.n,kind:'directory'}:{name:x.n,kind:'file',getFile:async()=>rfile(full,x.s)};
  }}});
const css=document.createElement('style');
css.textContent=`header button,#bar,#search{display:none!important}iframe{margin:0}.card:focus .cv{outline:5px solid #B4682E}.card div:nth-child(2){margin-top:10px}
#num{display:none}#menu{position:fixed;left:8%;right:8%;top:28%;max-height:56%;overflow:auto;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:10px;background:#eef4f6;color:#111;border-radius:8px;box-shadow:0 8px 30px #000a}
#menu div{padding:14px 6px;font-size:16px;line-height:22px;text-align:center;white-space:pre-line;background:#fff;border-radius:6px}#menu .on{background:#B4682E;color:#fff}
#menu.list{top:8%;max-height:76%;grid-template-columns:1fr}#menu.list div{padding:6px 16px;text-align:left}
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
let adj=false,isMain=true;
const cell=(name,val,o)=>({t:name+'\n'+(o.lr&&adj&&M[sel]?.name===name?'◀ '+val+' ▶':val),name,...o});
const onoff=v=>v?'on':'off';
const main=()=>[
  cell('目錄','開啟',{ok:()=>{if(!cur.book.toc.length)return;M=cur.book.toc.map(([i,n])=>({t:n,ok:()=>{cur.pos=i;show();shut()}}));isMain=false;sel=0}}),
  cell('跳頁',`${cur.page+1}/${cur.pages}`,{lr:d=>go(cur.page+d*5)}),
  cell('章節',`${cur.pos+1}/${cur.book.spine.length}`,{lr:d=>{if(cur.book.spine[cur.pos+d]){cur.pos+=d;show()}}}),
  cell('字體大小',cfg.zoom+'%',{lr:d=>reflow(()=>cfg.zoom=Math.max(70,Math.min(415,cfg.zoom+d*15)))}),
  cell('主題',['日間','夜間','護眼','純黑','低對比'][cfg.theme],{ok:()=>reflow(()=>cfg.theme=(cfg.theme+1)%5)}),
  cell('版面',cfg.dbl?'雙頁':'單頁',{ok:()=>reflow(()=>cfg.dbl=!cfg.dbl)}),
  cell('頁碼',onoff(cfg.pn!==false),{ok:()=>{cfg.pn=cfg.pn===false;save('cfg',cfg)}}),
  cell('時間',onoff(cfg.clock),{ok:()=>{cfg.clock=!cfg.clock;save('cfg',cfg)}})];
function draw(){
  if(!M)return;
  if(isMain)M=main();
  menu.className=isMain?'':'list';
  menu.replaceChildren(...M.map((m,i)=>Object.assign(document.createElement('div'),{textContent:m.t,className:i===sel?'on':''})));
  menu.children[sel]?.scrollIntoView({block:'nearest'});
  info();
}
function shut(){M=null;adj=false;menu.remove();info()}
setInterval(()=>{draw();info()},500);
function move(dir){
  const list=[...document.querySelectorAll('.card')].filter(x=>x.offsetParent), a=document.activeElement;
  if(!list.includes(a))return list[0]?.focus();
  const r=a.getBoundingClientRect(),[dx,dy]={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[dir];
  let best,score=1e9;
  for(const x of list){const q=x.getBoundingClientRect(),X=q.left-r.left,Y=q.top-r.top,f=X*dx+Y*dy;
    if(f<20)continue;const v=f+Math.abs(X*dy+Y*dx)*3;if(v<score){score=v;best=x}}
  best?.focus();best?.scrollIntoView({block:'center'});
}
window.tvKey=k=>{
  if(!cur){
    if(k==='ok')document.activeElement.click?.();
    else if(k==='back'){if(stack.length<2)return 'exit';stack.pop();render()}
    else if(k!=='menu')move(k);
    return;
  }
  if(!M){
    if(k==='left'||k==='up')turn(-1);else if(k==='right'||k==='down')turn(1);
    else if(k==='back')close_();
    else{M=[];isMain=true;sel=0;adj=false;document.body.append(menu);draw()}
    return;
  }
  const step={left:-1,right:1,up:isMain?-4:-1,down:isMain?4:1}[k];
  if(adj){
    if(k==='left'||k==='right')M[sel].lr(step);else if(k==='ok'||k==='back')adj=false;
  }else if(step){if(isMain||k==='up'||k==='down')sel=(sel+step+M.length)%M.length}
  else if(k==='ok'){const m=M[sel];if(m.lr)adj=true;else m.ok?.()}
  else if(!isMain){isMain=true;sel=0}
  else return shut();
  draw();
};
// 首頁卡片用簡短名稱，避免長路徑被遮住
const plainCard=card;
card=(name,...rest)=>plainCard(String(name).replace(/^\/storage\/emulated\/0$/,'內部儲存').replace(/^\/storage\//,'USB '),...rest);
store={get:async()=>load('marks',[]).map(key=>({key,h:rdir(key.slice(0,-1))})),set:async v=>save('marks',v.map(m=>m.key))};
stack=[{h:rdir(''),key:''}];
(async()=>{
  for(const k in hist)if(k.startsWith('/'))try{const x=await(await api('stat',{p:k})).json();if(x.s>0)all.set(k,rfile(k,x.s))}catch{}
  await render();document.querySelector('.card')?.focus();
})();
