def edit(f,pairs):
    s=open(f).read()
    for x,y in pairs:
        assert x in s,(f,x); s=s.replace(x,y,1)
    open(f,'w').write(s)
edit('android/tv.js',[
("if(a.dataset.mark)askPin(a.dataset.mark)else","if(a.dataset.mark)askPin(a.dataset.mark);else"),
("  jump:()=>","  find:()=>act(T('搜尋','Search'),'',tvSearch),\n  jump:()=>"),
("function move(dir){","""let lastQuery='';
async function tvSearch(){
  const c=cur,input=prompt(T('搜尋全書','Search book'),lastQuery);
  if(!input)return;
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
function move(dir){""")])
edit('windows/index.html',[("  d.head.append(st);","  st.textContent+='::selection{background:#ff9800;color:#000}';\n  d.head.append(st);")])
