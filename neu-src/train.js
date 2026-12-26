// ---------------------------------------------------------------- Training am Gerät
// Laufband: alles mit einem Finger, zwei riesige Antwortflächen, der Ton führt.
// Crosstrainer: nur Videos, laufen von allein nacheinander.
// Beide Modi nutzen denselben Stoff und denselben Lernstand wie der Lernpfad.
const TO=()=>{ const o=ST.opt.trn||(ST.opt.trn={min:30,scope:'unit',de:true}); if(!o.v6){ o.v6=1; if(o.min===20) o.min=30; o.vid=true; } return o; };
let TR=null, wakeL=null, trnTick=0;
const SC=()=>window.__fast||1;                       // nur für Tests: Wartezeiten verkürzen
const tw=ms=>new Promise(r=>setTimeout(r,ms*SC()));
const once=fn=>{ let d=false; return ()=>{ if(!d){ d=true; fn(); } }; };
async function wake(on){ try{ if(on){ if(navigator.wakeLock) wakeL=await navigator.wakeLock.request('screen'); } else if(wakeL){ await wakeL.release(); wakeL=null; } }catch(e){} }
document.addEventListener('visibilitychange',()=>{ if(TR&&document.visibilityState==='visible') wake(true); });
// Ton als Versprechen, jeweils mit Zeitgrenze, damit die Schleife nie hängen bleibt
const P={
  word:zh=>new Promise(r=>{ const f=once(r); Snd.word(zh,null,f); setTimeout(f,(1800+[...zh].length*650)*SC()); }),
  zh:t=>new Promise(r=>{ const f=once(r); Snd.say(t,null,f); setTimeout(f,(2200+[...t].length*480)*SC()); }),
  seg:(tr,a,b)=>new Promise(r=>{ const f=once(r); Snd.seg(tr,a,b,null,f,1); setTimeout(f,((b-a)*1000+2500)*SC()); })
};
const memS=k=>(ST.mem[k]||{s:0}).s;
function trnPool(){ const o=TO(); const us=o.scope==='all'?UNITS.filter(u=>u.id===U.id||u.sessions.some(s=>ST.done[u.id+'/'+s.id])):[U]; const ids=new Set(us.map(u=>u.id));
  const seen=new Set(), words=[]; us.forEach(u=>WU[u.id].forEach(w=>{ if(w.de&&!seen.has(w.zh)){ seen.add(w.zh); words.push(w); } }));
  const sents=Object.values(SENT).filter(s=>ids.has(s.u)), gaps=Object.values(GAP).filter(g=>ids.has(g.u)&&g.opts.length>1);
  const lines=[], dialogs=[];
  us.forEach(u=>{ const p=PACKS[u.id]; if(!p) return; (p.texts||[]).forEach(tx=>{ const tr=u.id+'|'+tx.track, ls=tx.lines.filter(l=>l.t&&[...lineZh(l)].length<=30);
    ls.forEach(l=>lines.push({tx,l,tr})); if(tx.kind==='dialog'&&tx.lines.every(l=>l.t&&l.sp)) dialogs.push({tx,tr}); }); });
  return {words,sents,gaps,lines,dialogs}; }
const byWeak=(a,key)=>shuf(a).sort((x,y)=>memS(key(x))-memS(key(y)));
function fmtT(ms){ const s=Math.max(0,Math.ceil(ms/1000)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }
const trnLeft=()=>TR?TR.len-(Date.now()-TR.t0-TR.pausedMs-(TR.paused?Date.now()-TR.pauseAt:0)):0;

// ---------------------------------------------------------------- Start, Ende, Rahmen
function trnStart(mode,minutes){ const pool=trnPool(); if(pool.words.length<4){ toast('Für das Training fehlen noch Wörter.'); return; }
  if(R) closeRun(); Snd.stop();
  let el=$('trn'); if(!el){ el=document.createElement('div'); el.id='trn'; document.body.appendChild(el); }
  TR={mode,pool,tok:Date.now()+Math.random(),t0:Date.now(),len:(minutes||TO().min)*60000,pausedMs:0,paused:false,pauseAt:0,n:0,ok:0,miss:[],ep:0,cmd:null,wp:0,sp:0,gp:0,lp:0,dp:0};
  TR.cmdP=new Promise(r=>{ TR.cmdR=r; });
  el.className=mode; el.hidden=false; document.body.style.overflow='hidden'; wake(true);
  el.innerHTML=`<div class="tbar"><button class="tb" id="tq" aria-label="Training beenden">✕</button><div class="tmode">${mode==='lauf'?'Laufband':'Crosstrainer'}</div><div class="tprog"><i id="tpi"></i></div><div class="ttime" id="tt"></div><button class="tb" id="tp" aria-label="Pause">❚❚</button></div>`+
    (mode==='lauf'?`<button class="ttop" id="ttop" aria-label="Noch einmal anhören"></button><div class="topts"><button class="to l" data-i="0"></button><button class="to r" data-i="1"></button></div>`
      :`<div class="tvid on" id="tvid"><div class="tvcap" id="tvcap"></div><div class="tvbox" id="tvbox"></div></div><div class="cbtn"><button data-c="replay">↻<span>Nochmal</span></button><button data-c="pause" id="cpause">❚❚<span>Pause</span></button><button data-c="skip">⏭<span>Weiter</span></button></div>`);
  $('tq').onclick=()=>trnEnd(); $('tp').onclick=()=>trnCmd('pause');
  if(mode==='lauf'){ el.querySelectorAll('.to').forEach(b=>b.onclick=()=>{ if(TR&&TR.answer&&!TR.paused){ const a=TR.answer; TR.answer=null; a(+b.dataset.i); } }); $('ttop').onclick=()=>{ if(TR&&TR.cur&&TR.answer) laufPlay(TR.cur); }; }
  else { el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>trnCmd(b.dataset.c)); }
  clearInterval(trnTick); trnTick=setInterval(trnClock,500); trnClock();
  (mode==='lauf'?laufLoop():crossLoop()).catch(e=>{ if(e!=='stop'){ try{ localStorage.setItem('hanzi2-err','Training: '+String(e&&e.message||e)); }catch(x){} trnEnd(); } }); }
function trnClock(){ if(!TR||!$('tt')) return; const left=trnLeft(); $('tt').textContent=fmtT(left); $('tpi').style.width=Math.min(100,100*(1-left/TR.len))+'%'; }
function trnCmd(c){ if(!TR) return;
  if(c==='pause'){ if(TR.paused){ TR.paused=false; TR.pausedMs+=Date.now()-TR.pauseAt; TR.cmd='resume'; } else { TR.paused=true; TR.pauseAt=Date.now(); TR.cmd='pause'; }
    const b=$('cpause'); if(b) b.innerHTML=TR.paused?'▶︎<span>Weiter</span>':'❚❚<span>Pause</span>'; $('tp').textContent=TR.paused?'▶︎':'❚❚'; $('trn').classList.toggle('paused',TR.paused); if(!TR.paused) return; }
  else TR.cmd=c;
  TR.ep++; Snd.stop(); const r=TR.cmdR; TR.cmdP=new Promise(x=>{ TR.cmdR=x; }); r(); }
function trnEnd(){ if(!TR) return; const t=TR; TR=null; vCall('destroy'); VP=null; clearInterval(trnTick); Snd.stop(); wake(false); save();
  const mins=Math.max(1,Math.round((Date.now()-t.t0-t.pausedMs)/60000)), later=CHU[U.id].filter(c=>!ST.mem['c:'+c.zh]).slice(0,8);
  const el=$('trn'); el.className='tend';
  el.innerHTML=`<div class="tendc">${BAO(120)}<h2>Training geschafft</h2><div class="tstats"><div><b>${mins}</b><span>${mins===1?'Minute':'Minuten'}</span></div><div><b>${t.n}</b><span>${t.mode==='lauf'?'Aufgaben':t.n===1?'Video':'Videos'}</span></div>${t.mode==='lauf'?`<div><b>${t.n?Math.round(100*t.ok/t.n):0}%</b><span>richtig</span></div>`:''}</div>
    ${t.miss.length?`<div class="tlist"><b>Das kommt beim nächsten Mal zuerst</b>${[...new Set(t.miss)].slice(0,8).map(m=>`<div>${m}</div>`).join('')}</div>`:''}
    ${later.length?`<div class="tlist"><b>Später mit dem Pencil</b><div class="zh" style="font-size:30px;letter-spacing:.2em">${later.map(c=>esc(c.zh)).join('')}</div><div class="note">Diese Zeichen von Einheit ${U.n} hast du noch nicht geschrieben. Du findest sie im Lernpfad unter „Schreiben“.</div></div>`:''}
    <button class="btn seal" id="tdone">Fertig</button></div>`;
  $('tdone').onclick=()=>{ el.hidden=true; document.body.style.overflow=''; render(); }; }

// ---------------------------------------------------------------- Laufband
function laufRound(){ const p=TR.pool, out=[];
  const take=(arr,ptr,n)=>{ const r=[]; for(let i=0;i<n&&arr.length;i++){ r.push(arr[TR[ptr]%arr.length]); TR[ptr]++; } return r; };
  if(!TR.wq) TR.wq=byWeak(p.words,w=>'w:'+w.zh); if(!TR.sq) TR.sq=byWeak(p.sents,s=>'s:'+s.id); if(!TR.gq) TR.gq=byWeak(p.gaps,g=>'g:'+g.id); if(!TR.lq) TR.lq=shuf(p.lines);
  take(TR.wq,'wp',8).forEach(w=>{ const s=memS('w:'+w.zh), r=Math.random(), kind=s<2?(r<.7?'de':'hear'):s<4?(r<.4?'de':r<.75?'hear':'rev'):(r<.5?'rev':'hear');
    const o=others(w,kind==='de'?'de':'zh',1,p.words)[0]; if(!o) return; const sol=wordSol(w), keys=['w:'+w.zh];
    if(kind==='de') out.push({kind:'Was bedeutet das?',big:w.zh,play:{w:w.zh},after:{w:w.zh},opts:shuf([{h:w.de,ok:true},{h:o.de}]),sol,keys,miss:sol});
    else if(kind==='hear') out.push({kind:'Welches Wort hörst du?',spk:true,play:{w:w.zh},after:{w:w.zh},opts:shuf([{h:w.zh,z:true,ok:true},{h:o.zh,z:true}]),sol,keys,miss:sol});
    else out.push({kind:'Wie heißt das auf Chinesisch?',bigDe:w.de,after:{w:w.zh},opts:shuf([{h:w.zh,z:true,py:w.py,ok:true},{h:o.zh,z:true,py:o.py}]),sol,keys,miss:sol}); });
  take(TR.sq,'sp',3).forEach(s=>{ const o=shuf(p.sents.filter(x=>x.de!==s.de))[0]; if(!o) return; const sol=`<span class="zh">${esc(s.zh)}</span><br>${pyH(s.py)}<br>${esc(s.de)}`;
    out.push({kind:'Was bedeutet der Satz?',big:s.zh,play:{s:s.zh},opts:shuf([{h:s.de,ok:true},{h:o.de}]),sol,keys:['s:'+s.id],miss:`<span class="zh">${esc(s.zh)}</span> · ${esc(s.de)}`}); });
  take(TR.gq,'gp',2).forEach(g=>{ const full=g.zh.replace('_',g.opts[0]); out.push({kind:'Was fehlt?',big:g.zh.replace('_','＿'),sub:g.de,after:{s:full},opts:shuf([{h:g.opts[0],z:true,ok:true},{h:g.opts[1],z:true}]),
    sol:`<span class="zh">${esc(full)}</span><br>${esc(g.why||'')}`,keys:['g:'+g.id],miss:`<span class="zh">${esc(full)}</span> · ${esc(g.de)}`}); });
  take(TR.lq,'lp',2).forEach(x=>{ const o=shuf(p.lines.filter(y=>y.l.de!==x.l.de))[0]; if(!o) return; const zh=lineZh(x.l), py=x.l.tk.map(t=>t[1]||'').filter(Boolean).join(' ');
    out.push({kind:'Aus deinem Buch: Was bedeutet die Zeile?',big:zh,play:{seg:[x.tr,x.l.t[0],x.l.t[1]]},opts:shuf([{h:x.l.de,ok:true},{h:o.l.de}]),sol:`<span class="zh">${esc(zh)}</span><br>${pyH(py)}<br>${esc(x.l.de)}`,keys:[],miss:`<span class="zh">${esc(zh)}</span> · ${esc(x.l.de)}`}); });
  const w=out.filter(x=>x.keys[0]&&x.keys[0][0]==='w'), rest=shuf(out.filter(x=>!w.includes(x))); const mix=[]; while(w.length||rest.length){ mix.push(...w.splice(0,2)); if(rest.length) mix.push(rest.shift()); }
  return mix; }
function laufPlay(it){ const p=it.play; if(!p) return; if(p.seg) Snd.seg(p.seg[0],p.seg[1],p.seg[2],null,null,1); else if(p.w) Snd.word(p.w); else if(p.s) Snd.say(p.s); }
function laufShow(it){ const n=it.big?[...it.big].length:0;
  $('ttop').innerHTML=`<div class="tk2">${esc(it.kind)}</div>${it.big?`<div class="tbig zh${n>12?' xs':n>5?' sm':''}">${esc(it.big)}</div>`:''}${it.bigDe?`<div class="tbig de">${esc(it.bigDe)}</div>`:''}${it.spk?`<div class="tspk">${SPK}</div>`:''}${it.sub?`<div class="tsub">${esc(it.sub)}</div>`:''}<div class="tsol" id="tsol"></div>${it.play?'<div class="thint">Antippen: noch einmal hören</div>':''}`;
  $('trn').querySelectorAll('.to').forEach((b,i)=>{ const o=it.opts[i]; b.className='to '+(i?'r':'l'); b.innerHTML=o.z?`<span class="zh">${esc(o.h)}</span>${o.py?`<small>${pyH(o.py)}</small>`:''}`:`<span>${esc(o.h)}</span>`; }); }
async function laufLoop(){ const my=TR.tok; let q=[];
  const alive=()=>TR&&TR.tok===my;
  while(alive()){ while(alive()&&TR.paused) await new Promise(r=>setTimeout(r,200)); if(!alive()) return;
    if(trnLeft()<=0) break; if(!q.length) q=laufRound(); const it=q.shift(); if(!it) break;
    TR.cur=it; laufShow(it); laufPlay(it);
    const side=await Promise.race([new Promise(r=>{ TR.answer=r; }),TR.cmdP.then(()=>-1)]); if(!alive()) return; if(side<0){ q.unshift(it); continue; }
    const ok=!!it.opts[side].ok; TR.n++; if(ok){ TR.ok++; addXP(1); } else { TR.miss.push(it.miss); const c=Object.assign({},it,{opts:shuf(it.opts)}); q.splice(Math.min(4,q.length),0,c); }
    memUp(it.keys,ok); save();
    $('trn').querySelectorAll('.to').forEach((b,i)=>b.classList.add(it.opts[i].ok?'ok':(i===side?'bad':'dim'))); $('tsol').innerHTML=it.sol; $('ttop').classList.toggle('wrong',!ok); const h=$('ttop').querySelector('.thint'); if(h) h.remove();
    const a=it.after||it.play; if(a) await Promise.race([a.seg?P.seg(a.seg[0],a.seg[1],a.seg[2]):a.w?P.word(a.w):P.zh(a.s),TR.cmdP]);
    await Promise.race([tw(ok?800:2600),TR.cmdP]); if(!alive()) return; $('ttop').classList.remove('wrong'); }
  if(alive()) trnEnd(); }

// ---------------------------------------------------------------- Crosstrainer: nur Videos, eins nach dem anderen
// Weitergeschaltet wird ausschließlich, wenn YouTube das Ende eines gelaufenen Videos meldet, bei einem YouTube-Fehler, per Taste oder nach zehn Minuten im selben Video.
let VP=null, ytP=null;
const vKey=v=>v.id+'@'+(v.start||0);
function crossList(){ const seen=TO().vseen||{}, at=v=>seen[vKey(v)]||0, own=U.videos.map(v=>({v,u:U})).sort((a,b)=>at(a.v)-at(b.v)), have=new Set(own.map(x=>vKey(x.v))), rest=[];
  UNITS.forEach(u=>{ if(u.id!==U.id) u.videos.forEach(v=>{ if(!have.has(vKey(v))){ have.add(vKey(v)); rest.push({v,u}); } }); });
  // danach die übrigen Einheiten: ungesehene zuerst, davon die nächstgelegenen
  return own.concat(rest.sort((a,b)=>at(a.v)-at(b.v)||Math.abs(a.u.n-U.n)-Math.abs(b.u.n-U.n)||a.u.n-b.u.n)); }
function ytApi(){ if(window.YT&&window.YT.Player) return Promise.resolve(true); if(ytP) return ytP;
  ytP=new Promise(r=>{ const prev=window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady=()=>{ prev&&prev(); r(true); };
    const sc=document.createElement('script'); sc.src='https://www.youtube.com/iframe_api'; const no=()=>{ ytP=null; r(false); }; sc.onerror=no; document.head.appendChild(sc); setTimeout(()=>{ if(!(window.YT&&window.YT.Player)) no(); },10000*SC()+50); });
  return ytP; }
const vCall=(f,...a)=>{ try{ return VP&&VP.p&&VP.p[f]?VP.p[f](...a):undefined; }catch(e){ return undefined; } };
const vArg=v=>Object.assign({videoId:v.id,startSeconds:v.start||0},v.end?{endSeconds:v.end}:{});
function vCap(x,hint){ const e=$('tvcap'); if(e) e.innerHTML=`<b>${esc(x.v.title)}</b> <span>Einheit ${x.u.n} · ${esc(x.v.src)}</span>${hint?`<div class="tvhint">${hint}</div>`:''}`; }
async function crossLoop(){ const my=TR.tok, alive=()=>TR&&TR.tok===my, nap=ms=>new Promise(r=>setTimeout(r,ms));
  if(navigator.onLine===false){ toast('Videos laufen nur mit Internet.'); trnEnd(); return; }
  const list=crossList(); let i=0, errs=0; const org=/^http/.test(location.origin)?'&origin='+encodeURIComponent(location.origin):'', TAP='Tippe auf das Video, damit es startet.';
  $('tvcap').innerHTML='Das Video wird geladen …'; const api=await ytApi(); if(!alive()) return;
  const frame=x=>{ $('tvbox').innerHTML=`<iframe id="tvf" src="${ytUrl(x.v)}${api?'&enablejsapi=1'+org:''}" title="${esc(x.v.title)}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; };
  let x=list[0]; frame(x); vCap(x,TAP); TR.t0=Date.now(); TR.pausedMs=0; let ran=false, stall=Date.now(), used=0, last=Date.now(), pos=0, ad=false;
  if(api){ const vp=VP={p:null,st:-1,err:0}; vp.p=new YT.Player('tvf',{events:{onStateChange:e=>{ vp.st=e.data; },onError:e=>{ vp.err=e.data||1; }}}); }
  const load=()=>{ x=list[i%list.length]; ran=false; ad=false; used=0; pos=0; stall=Date.now(); if(VP){ VP.st=-1; VP.err=0; vCall('loadVideoById',vArg(x.v)); vCap(x); } else { frame(x); vCap(x,TAP); } };
  const played=()=>{ if(ran) return; ran=true; errs=0; TR.n++; addXP(5); const o=TO(); (o.vseen=o.vseen||{})[vKey(x.v)]=Date.now(); save(); vCap(x); };
  while(alive()){ await nap(200); if(!alive()) return; const c=TR.cmd; TR.cmd=null; TR.cur={k:'video',id:x.v.id};
    if(c==='pause') vCall('pauseVideo'); else if(c==='resume') vCall('playVideo');
    else if(c==='replay'){ if(VP) load(); else frame(x); }
    else if(c==='skip'){ i++; load(); }
    const now=Date.now(), dt=now-last; last=now; if(!VP||TR.paused) continue;
    if(VP.st===1){ if(ad){ ad=false; vCap(x); } played(); used+=dt; }
    // Werbung: YouTube meldet „nicht gestartet“, die Zeit läuft aber
    if(VP.st===-1){ const t=vCall('getCurrentTime')||0; if(t>pos+.05&&pos>0&&!ad){ ad=true; stall=Infinity; vCap(x,'Werbung von YouTube, das Video kommt gleich.'); } pos=t; }
    if(VP.err){ const code=VP.err; errs++; try{ localStorage.setItem('hanzi2-err','Video '+x.v.id+': YouTube-Fehler '+code); }catch(e){}
      if(errs>=3){ VP.err=0; vCap(x,`YouTube spielt die Videos hier nicht ab (Fehler ${esc(code)}). Mit „Weiter“ versuchst du das nächste.`); errs=0; stall=Infinity; continue; }
      i++; load(); continue; }
    if(ran&&(VP.st===0||used>=600000*SC())){ if(trnLeft()<=0) break; i++; load(); continue; }
    if(!ran&&Date.now()-stall>5000*SC()+200){ vCap(x,TAP); stall=Infinity; } }
  if(alive()) trnEnd(); }

// ---------------------------------------------------------------- Auswahlseite
function vTraining(){ const o=TO(), p=trnPool(), hasPack=!!PACKS[U.id];
  const chip=(k,v,l)=>`<button class="chip${o[k]===v?' on':''}" data-to="${k}:${v}">${l}</button>`;
  return `<div class="page"><div><h1 class="h1">Training am Gerät</h1><p class="sub">Derselbe Stoff und derselbe Lernstand wie im Lernpfad, nur anders bedient. Am Schreibtisch lernst du über den Pfad unter „Lernen“.</p></div>${unitChips()}
    <div class="card" style="display:flex;flex-direction:column;gap:14px">
      <div><div class="kind" style="margin-bottom:8px">Dauer</div><div class="chips">${[10,20,30,45].map(m=>chip('min',m,m+' Min.')).join('')}</div></div>
      <div><div class="kind" style="margin-bottom:8px">Stoff am Laufband</div><div class="chips">${chip('scope','unit','Nur Einheit '+U.n)}${chip('scope','all','Alles bisher Gelernte')}</div><div class="note" style="margin-top:6px">${p.words.length} Wörter · ${p.sents.length} Sätze · ${p.lines.length} Buchzeilen${hasPack?'':' · Ohne Paket für diese Einheit fehlen die Buchzeilen und Dialoge.'}</div></div></div>
    <div class="grid2 trn2">
      <button class="tcard" data-trn="lauf"><span class="ic" style="background:var(--coral)">跑</span><b>Laufband</b><span>Ein Finger genügt. Zwei riesige Antwortflächen, der Ton startet von allein, nach der Antwort geht es selbst weiter. Kein Schreiben.</span><span class="btn seal sm">Starten</span></button>
      <button class="tcard" data-trn="cross"><span class="ic" style="background:var(--jade)">听</span><b>Crosstrainer</b><span>Nur Videos, eins nach dem anderen. Einmal antippen, danach laufen sie von allein weiter: zuerst die von Einheit ${U.n}, dann die der anderen Einheiten.</span><span class="btn seal sm">Starten</span></button>
    </div>
    <div class="note">Der Bildschirm bleibt während des Trainings an. Mit Kopfhörern läuft der Ton über die Kopfhörer. Du nutzt ${VERSION}.</div></div>`; }
function bindTraining(v){ v.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>{ const [k,val]=b.dataset.to.split(':'); TO()[k]=k==='min'?+val:val; save(); render(); });
  v.querySelectorAll('[data-trn]').forEach(b=>b.onclick=()=>trnStart(b.dataset.trn)); }
