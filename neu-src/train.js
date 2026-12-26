// ---------------------------------------------------------------- Training am Gerät
// Laufband: alles mit einem Finger, zwei riesige Antwortflächen, der Ton führt.
// Crosstrainer: ganz ohne Hände. Ansage, Sprechpause, Lösung, Nachsprechen.
// Beide Modi nutzen denselben Stoff und denselben Lernstand wie der Lernpfad.
const TO=()=>{ const o=ST.opt.trn||(ST.opt.trn={min:30,scope:'unit',de:true}); if(!o.v6){ o.v6=1; if(o.min===20) o.min=30; o.vid=true; } return o; };
let TR=null, wakeL=null, trnTick=0;
const SC=()=>window.__fast||1;                       // nur für Tests: Wartezeiten verkürzen
const tw=ms=>new Promise(r=>setTimeout(r,ms*SC()));
const once=fn=>{ let d=false; return ()=>{ if(!d){ d=true; fn(); } }; };
async function wake(on){ try{ if(on){ if(navigator.wakeLock) wakeL=await navigator.wakeLock.request('screen'); } else if(wakeL){ await wakeL.release(); wakeL=null; } }catch(e){} }
document.addEventListener('visibilitychange',()=>{ if(TR&&document.visibilityState==='visible') wake(true); });
let deV=null; const deVoice=()=>{ if(deV) return deV; try{ const vs=speechSynthesis.getVoices().filter(v=>/^de/i.test(v.lang)); deV=vs.find(v=>/Anna|Petra|Helena|Markus|Viktor/i.test(v.name))||vs[0]||null; }catch(e){} return deV; };
function sayDe(text,done){ Snd.stop(); try{ const u=new SpeechSynthesisUtterance(text); u.lang='de-DE'; const v=deVoice(); if(v) u.voice=v; u.rate=1; const f=once(()=>done&&done()); u.onend=f; u.onerror=f; speechSynthesis.speak(u); }catch(e){ done&&done(); } }
// Ton als Versprechen, jeweils mit Zeitgrenze, damit die Schleife nie hängen bleibt
const P={
  word:zh=>new Promise(r=>{ const f=once(r); Snd.word(zh,null,f); setTimeout(f,(1800+[...zh].length*650)*SC()); }),
  zh:t=>new Promise(r=>{ const f=once(r); Snd.say(t,null,f); setTimeout(f,(2200+[...t].length*480)*SC()); }),
  de:t=>new Promise(r=>{ const f=once(r); if(!TO().de){ setTimeout(f,700*SC()); return; } sayDe(t,f); setTimeout(f,(2000+t.length*95)*SC()); }),
  seg:(tr,a,b)=>new Promise(r=>{ const f=once(r); Snd.seg(tr,a,b,null,f,1); setTimeout(f,((b-a)*1000+2500)*SC()); })
};
const deSay=s=>String(s).replace(/\(.*?\)/g,'').replace(/;.*$/,'').trim();   // für die Ansage: Klammern und Zweitbedeutungen weglassen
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
      :`<button class="ctop" id="ttop" aria-label="Pause oder weiter"></button><div class="tvid" id="tvid"><div class="tvcap" id="tvcap"></div><div class="tvbox" id="tvbox"></div></div><div class="cbtn"><button data-c="replay">↻<span>Nochmal</span></button><button data-c="pause" id="cpause">❚❚<span>Pause</span></button><button data-c="skip">⏭<span>Weiter</span></button></div>`);
  $('tq').onclick=()=>trnEnd(); $('tp').onclick=()=>trnCmd('pause');
  if(mode==='lauf'){ el.querySelectorAll('.to').forEach(b=>b.onclick=()=>{ if(TR&&TR.answer&&!TR.paused){ const a=TR.answer; TR.answer=null; a(+b.dataset.i); } }); $('ttop').onclick=()=>{ if(TR&&TR.cur&&TR.answer) laufPlay(TR.cur); }; }
  else { el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>trnCmd(b.dataset.c)); $('ttop').onclick=()=>trnCmd('pause'); }
  clearInterval(trnTick); trnTick=setInterval(trnClock,500); trnClock();
  (mode==='lauf'?laufLoop():crossLoop()).catch(e=>{ if(e!=='stop'){ try{ localStorage.setItem('hanzi2-err','Training: '+String(e&&e.message||e)); }catch(x){} trnEnd(); } }); }
function trnClock(){ if(!TR||!$('tt')) return; const left=trnLeft(); $('tt').textContent=fmtT(left); $('tpi').style.width=Math.min(100,100*(1-left/TR.len))+'%'; }
function trnCmd(c){ if(!TR) return;
  if(c==='pause'){ if(TR.paused){ TR.paused=false; TR.pausedMs+=Date.now()-TR.pauseAt; } else { TR.paused=true; TR.pauseAt=Date.now(); TR.cmd='pause'; }
    const b=$('cpause'); if(b) b.innerHTML=TR.paused?'▶︎<span>Weiter</span>':'❚❚<span>Pause</span>'; $('tp').textContent=TR.paused?'▶︎':'❚❚'; $('trn').classList.toggle('paused',TR.paused); if(!TR.paused) return; }
  else TR.cmd=c;
  TR.ep++; Snd.stop(); const r=TR.cmdR; TR.cmdP=new Promise(x=>{ TR.cmdR=x; }); r(); }
function trnEnd(){ if(!TR) return; const t=TR; TR=null; vCall('destroy'); VP=null; clearInterval(trnTick); Snd.stop(); wake(false); save();
  const mins=Math.max(1,Math.round((Date.now()-t.t0-t.pausedMs)/60000)), later=CHU[U.id].filter(c=>!ST.mem['c:'+c.zh]).slice(0,8);
  const el=$('trn'); el.className='tend';
  el.innerHTML=`<div class="tendc">${BAO(120)}<h2>Training geschafft</h2><div class="tstats"><div><b>${mins}</b><span>${mins===1?'Minute':'Minuten'}</span></div><div><b>${t.n}</b><span>${t.mode==='lauf'?'Aufgaben':'Durchgänge'}</span></div>${t.mode==='lauf'?`<div><b>${t.n?Math.round(100*t.ok/t.n):0}%</b><span>richtig</span></div>`:''}</div>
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

// ---------------------------------------------------------------- Video am Crosstrainer
// Ein Player für das ganze Training: Safari erlaubt Ton erst nach einem Fingertipp auf das Video selbst.
// Deshalb wird er vor dem Start einmal angetippt und danach immer wieder verwendet.
let VP=null, ytP=null;
const vKey=v=>v.id+'@'+(v.start||0);
function trnVideos(){ const seen=TO().vseen||{}; return navigator.onLine===false||!TO().vid?[]:U.videos.slice().sort((a,b)=>(seen[vKey(a)]||0)-(seen[vKey(b)]||0)); }
function ytApi(){ if(window.YT&&window.YT.Player) return Promise.resolve(true); if(ytP) return ytP;
  ytP=new Promise(r=>{ const prev=window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady=()=>{ prev&&prev(); r(true); };
    const sc=document.createElement('script'); sc.src='https://www.youtube.com/iframe_api'; sc.onerror=()=>{ ytP=null; r(false); }; document.head.appendChild(sc); setTimeout(()=>{ if(!(window.YT&&window.YT.Player)){ ytP=null; r(false); } },10000*SC()+50); });
  return ytP; }
const vCall=(f,...a)=>{ try{ return VP&&VP.p&&VP.p[f]?VP.p[f](...a):undefined; }catch(e){ return undefined; } };
function vidShow(on,cap){ const b=$('tvid'); if(!b) return; b.classList.toggle('on',!!on); if(cap!==undefined) $('tvcap').innerHTML=cap; }
async function vidPrep(){ TR.vids=trnVideos(); if(!TR.vids.length) return; const my=TR.tok, alive=()=>TR&&TR.tok===my; let v=TR.vids[0];
  crossShow({block:'Video',kind:'Das Video wird vorbereitet'});
  let no=false; const cp=TR.cmdP.then(()=>{ no=true; });
  const ok=await Promise.race([ytApi(),cp.then(()=>false)]); if(!alive()) return; if(no){ TR.vids=[]; return; }
  const org=/^http/.test(location.origin)?'&origin='+encodeURIComponent(location.origin):'', ttl=()=>`<b>Tippe auf das Video, dann läuft es.</b> ${esc(v.title)} `;
  const btn=(id,t)=>` <button class="btn sm" id="${id}">${t}</button>`, wait=async(f,ms)=>{ const t=Date.now(); while(alive()&&!no&&!f()&&Date.now()-t<ms*SC()) await Promise.race([new Promise(r=>setTimeout(r,150)),cp]); };
  $('tvbox').innerHTML=`<iframe id="tvf" src="${ytUrl(v)}${ok?'&enablejsapi=1'+org:''}" title="${esc(v.title)}" allow="autoplay; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  const start=()=>{ TR.t0=Date.now(); TR.pausedMs=0; if(TR.paused) TR.pauseAt=Date.now(); };
  // Steuerung nicht erreichbar: Video normal zeigen, weiter geht es per Taste
  if(!ok){ vidShow(true,ttl()+btn('tvno','Fertig, weiter')); start(); $('tvno').onclick=()=>{ no=true; }; await wait(()=>false,8*60000); if(!alive()) return; const seen=TR.vids[0]; TR.vids=[]; TR.first=seen; vidShow(false); $('tvbox').innerHTML=''; return; }
  const vp=VP={p:null,st:-1,err:0,cur:vKey(v)};
  try{ vp.p=new YT.Player('tvf',{events:{onStateChange:e=>{ vp.st=e.data; },onError:e=>{ vp.err=e.data||1; }}}); }catch(e){ TR.vids=[]; VP=null; vidShow(false); return; }
  for(;;){ vidShow(true,ttl()+btn('tvno','Ohne Videos')); $('tvno').onclick=()=>{ no=true; };
    await wait(()=>vp.err||vp.st===1,120000); if(!alive()) return;
    if(vp.st===1&&!vp.err){ TR.live=true; start(); return; }
    if(vp.err&&!no){ const code=vp.err; try{ localStorage.setItem('hanzi2-err','Video '+v.id+': YouTube-Fehler '+code); }catch(e){}
      TR.vids.shift(); if(TR.vids.length){ v=TR.vids[0]; vp.err=0; vp.st=-1; vp.cur=vKey(v); vCall('cueVideoById',Object.assign({videoId:v.id,startSeconds:v.start||0},v.end?{endSeconds:v.end}:{})); continue; }
      vidShow(true,`<b>YouTube spielt das Video hier nicht ab (Fehler ${esc(code)}).</b>`+btn('tvno','Ohne Videos starten')); $('tvno').onclick=()=>{ no=true; }; await wait(()=>false,60000); if(!alive()) return; }
    TR.vids=[]; vidShow(false); start(); return; } }
async function vidRun(it,g){ const v=it.v, vp=VP, left=trnLeft(), min=60000*SC();
  if(!vp||left<4*min) return; const cap=Math.min(TR.len*.25,8*min,left-2*min), t0=v.start||0; it.used=it.used||0; const from=it.pos==null?t0:it.pos;
  const live=TR.live; TR.live=false; Snd.stop(); vp.err=0; if(!live) vp.st=-1; vidShow(true,`<b>${esc(v.title)}</b> <span>${esc(v.src)}</span>`);
  if(live){} else if(vp.cur===vKey(v)&&it.pos==null&&!it.again){ vCall('seekTo',t0,true); vCall('playVideo'); } else vCall('loadVideoById',Object.assign({videoId:v.id,startSeconds:from},v.end?{endSeconds:v.end}:{})); vp.cur=vKey(v);
  let run=false, idle=Date.now(), last=Date.now();
  try{ for(;;){ await g(new Promise(r=>setTimeout(r,250))); const now=Date.now(), pos=vCall('getCurrentTime')||0;
      if(vp.err) return; if(vp.st===1){ if(!run){ run=true; it.seen=true; const o=TO(); (o.vseen=o.vseen||{})[vKey(v)]=now; save(); } it.used+=now-last; idle=now; }
      last=now; if(run) it.pos=pos;
      if(run&&(vp.st===0||(v.end&&pos>=v.end-.3)||it.used>=cap)) return;
      if(vp.st!==1&&!(run&&vp.st===2)&&now-idle>20000*SC()){ if(!run) toast('Das Video ist nicht gestartet. Es geht ohne weiter.'); return; }
      if(trnLeft()<=0) return; } }
  finally{ vCall('pauseVideo'); vidShow(false); if(TR&&TR.cmd==='replay'){ it.pos=null; it.again=true; it.used=0; } } }
function afterVideo(v){ const B='Nach dem Video'; const out=v.ph.slice(0,5).map(e=>({k:'satz',s:{zh:e[0].replace(/…+/g,''),py:e[1].replace(/…+/g,''),de:e[2].replace(/…+/g,'').trim()},block:'Aus dem Video'}));
  const p=TR.pool; if(!TR.wq) TR.wq=byWeak(p.words,w=>'w:'+w.zh); if(!TR.sq) TR.sq=byWeak(p.sents,s=>'s:'+s.id);
  for(let i=0;i<4;i++) out.push({k:'abruf',w:TR.wq[TR.wp++%TR.wq.length],block:B}); if(!v.ph.length) for(let i=0;i<3&&TR.sq.length;i++) out.push({k:'satz',s:TR.sq[TR.sp++%TR.sq.length],block:B});
  return out; }

// ---------------------------------------------------------------- Crosstrainer
// Ablauf: Video (läuft direkt nach dem Antippen), Sätze daraus, Wörter und Sätze abrufen, Dialog als Rollenspiel. Danach abrufen, zweites Video, Dialog.
function crossRound(){ const c=TR.cyc=(TR.cyc||0)+1, v=(TR.vids||[]).shift(), vi=v?[{k:'video',v,block:'Video'}]:[]; let rec=[];
  if(c===1&&TR.first){ rec=afterVideo(TR.first); TR.first=null; } rec=rec.concat(crossRecall());
  return c===1?vi.concat(rec,crossDialog()):rec.concat(vi,crossDialog()); }
function crossRecall(){ const p=TR.pool, out=[];
  const take=(arr,ptr,n)=>{ const r=[]; for(let i=0;i<n&&arr.length;i++){ r.push(arr[TR[ptr]%arr.length]); TR[ptr]++; } return r; };
  if(!TR.wq) TR.wq=byWeak(p.words,w=>'w:'+w.zh); if(!TR.sq) TR.sq=byWeak(p.sents,s=>'s:'+s.id);
  take(TR.wq,'wp',6).forEach(w=>out.push({k:'abruf',w,block:'Wörter abrufen'}));
  take(TR.wq,'wp',5).forEach(w=>out.push({k:'hoer',w,block:'Hören und verstehen'}));
  take(TR.sq,'sp',4).forEach(s=>out.push({k:'satz',s,block:'Sätze bilden'}));
  return out; }
function crossDialog(){ const p=TR.pool, out=[];
  const take=(arr,ptr,n)=>{ const r=[]; for(let i=0;i<n&&arr.length;i++){ r.push(arr[TR[ptr]%arr.length]); TR[ptr]++; } return r; };
  if(p.dialogs.length){ const d=p.dialogs[TR.dp%p.dialogs.length]; TR.dp++; const me=d.tx.lines[1]?d.tx.lines[1].sp:d.tx.lines[0].sp;
    d.tx.lines.forEach((l,i)=>out.push({k:'zeile',l,tr:d.tr,tx:d.tx,i,block:'Dialog nachsprechen'}));
    d.tx.lines.forEach((l,i)=>out.push({k:l.sp===me?'rolleB':'rolleA',l,tr:d.tr,tx:d.tx,i,me,block:'Rollenspiel: Du bist '+((l.sp===me?l.spd:(d.tx.lines.find(x=>x.sp===me)||{}).spd)||me)})); }
  else if(p.lines.length){ if(!TR.lq) TR.lq=shuf(p.lines); take(TR.lq,'lp',5).forEach(x=>out.push({k:'zeile',l:x.l,tr:x.tr,tx:x.tx,block:'Buchzeilen nachsprechen'})); }
  return out; }
function crossShow(o){ $('ttop').innerHTML=`<div class="tk2">${esc(o.block||'')}</div><div class="ckind">${esc(o.kind||'')}</div>${o.de1?`<div class="tbig de">${esc(o.de1)}</div>`:''}${o.q?'<div class="tbig zh">？</div>':''}${o.zh?`<div class="tbig zh${[...o.zh].length>12?' xs':[...o.zh].length>5?' sm':''}">${esc(o.zh)}</div>`:''}${o.py?`<div class="cpy">${pyH(o.py)}</div>`:''}${o.de2?`<div class="cde">${esc(o.de2)}</div>`:''}<div class="cphase" id="cph"></div>`; }
function crossPhase(txt,ms){ const e=$('cph'); if(!e) return; e.innerHTML=`<span>${esc(txt)}</span>${ms?`<i><b style="animation-duration:${Math.max(50,ms*SC())}ms"></b></i>`:''}`; }
const linePy=l=>l.tk.map(t=>t[1]||'').filter(Boolean).join(' ');
async function crossItem(it,g){ const B=it.block;
  if(it.k==='video') return vidRun(it,g);
  if(it.k==='abruf'){ const w=it.w; crossShow({block:B,kind:'Wie heißt das auf Chinesisch?',de1:w.de}); crossPhase('Hör zu'); await g(P.de(deSay(w.de))); crossPhase('Sprich jetzt',3200); await g(tw(3200));
    crossShow({block:B,kind:'Lösung',zh:w.zh,py:w.py,de2:w.de}); crossPhase('Hör zu'); await g(P.word(w.zh)); crossPhase('Sprich nach',2200); await g(tw(2200)); await g(P.word(w.zh)); await g(tw(700)); }
  else if(it.k==='hoer'){ const w=it.w; crossShow({block:B,kind:'Was bedeutet das?',q:true}); crossPhase('Hör zu'); await g(P.word(w.zh)); await g(tw(500)); await g(P.word(w.zh)); crossPhase('Überleg kurz',2400); await g(tw(2400));
    crossShow({block:B,kind:'Lösung',zh:w.zh,py:w.py,de2:w.de}); crossPhase('Hör zu'); await g(P.de(deSay(w.de))); await g(P.word(w.zh)); crossPhase('Sprich nach',2000); await g(tw(2000)); }
  else if(it.k==='satz'){ const s=it.s, n=[...s.zh].length, think=2600+n*380; crossShow({block:B,kind:'Sag den Satz auf Chinesisch',de1:s.de}); crossPhase('Hör zu'); await g(P.de(s.de)); crossPhase('Sprich jetzt',think); await g(tw(think));
    crossShow({block:B,kind:'Lösung',zh:s.zh,py:s.py,de2:s.de}); crossPhase('Hör zu'); await g(P.zh(s.zh)); const rep=1600+n*330; crossPhase('Sprich nach',rep); await g(tw(rep)); await g(P.zh(s.zh)); await g(tw(700)); }
  else { const l=it.l, zh=lineZh(l), dur=(l.t[1]-l.t[0])*1000, sp=(l.sp?(l.spd||l.sp)+': ':'');
    if(it.k==='zeile'){ crossShow({block:B,kind:sp+'Hör zu und sprich nach',zh,py:linePy(l),de2:l.de}); crossPhase('Hör zu'); await g(P.seg(it.tr,l.t[0],l.t[1])); const rep=dur*1.25+900; crossPhase('Sprich nach',rep); await g(tw(rep)); await g(P.seg(it.tr,l.t[0],l.t[1])); await g(tw(600)); }
    else if(it.k==='rolleA'){ crossShow({block:B,kind:sp+'Hör zu',zh,py:linePy(l),de2:l.de}); crossPhase('Hör zu'); await g(P.seg(it.tr,l.t[0],l.t[1])); await g(tw(500)); }
    else { crossShow({block:B,kind:'Du bist dran',zh,py:linePy(l),de2:l.de}); const rep=dur*1.35+1400; crossPhase('Sprich deine Zeile',rep); await g(tw(rep)); crossPhase('So klingt es im Buch'); await g(P.seg(it.tr,l.t[0],l.t[1])); await g(tw(600)); } } }
async function crossLoop(){ const my=TR.tok; let q=[];
  const alive=()=>TR&&TR.tok===my; const done=it=>{ q.shift(); if(it.k==='video'&&it.seen) q.unshift(...afterVideo(it.v)); };
  await vidPrep(); if(!alive()) return;
  while(alive()){ while(alive()&&TR.paused) await new Promise(r=>setTimeout(r,200)); if(!alive()) return;
    if(trnLeft()<=0) break; if(!q.length) q=crossRound(); const it=q[0]; if(!it) break; const ep=TR.ep; TR.cur=it; TR.cmd=null;
    const g=p=>Promise.race([p,TR.cmdP]).then(v=>{ if(!TR||TR.tok!==my) throw 'stop'; if(TR.ep!==ep) throw 'cmd'; return v; });
    try{ await crossItem(it,g); done(it); if(it.k!=='video'){ TR.n++; addXP(1); } }
    catch(e){ if(e==='stop') return; if(e!=='cmd') throw e; if(TR&&TR.cmd==='skip') done(it); } }
  if(alive()) trnEnd(); }

// ---------------------------------------------------------------- Auswahlseite
function vTraining(){ const o=TO(), p=trnPool(), hasPack=!!PACKS[U.id];
  const chip=(k,v,l)=>`<button class="chip${o[k]===v?' on':''}" data-to="${k}:${v}">${l}</button>`;
  return `<div class="page"><div><h1 class="h1">Training am Gerät</h1><p class="sub">Derselbe Stoff und derselbe Lernstand wie im Lernpfad, nur anders bedient. Am Schreibtisch lernst du über den Pfad unter „Lernen“.</p></div>${unitChips()}
    <div class="card" style="display:flex;flex-direction:column;gap:14px">
      <div><div class="kind" style="margin-bottom:8px">Dauer</div><div class="chips">${[10,20,30,45].map(m=>chip('min',m,m+' Min.')).join('')}</div></div>
      <div><div class="kind" style="margin-bottom:8px">Stoff</div><div class="chips">${chip('scope','unit','Nur Einheit '+U.n)}${chip('scope','all','Alles bisher Gelernte')}</div><div class="note" style="margin-top:6px">${p.words.length} Wörter · ${p.sents.length} Sätze · ${p.lines.length} Buchzeilen${hasPack?'':' · Ohne Paket für diese Einheit fehlen die Buchzeilen und Dialoge.'}</div></div>
      <div><div class="kind" style="margin-bottom:8px">Ansage am Crosstrainer</div><div class="chips">${chip('de',true,'Deutsch vorlesen')}${chip('de',false,'Deutsch nur zeigen')}</div></div>
      <div><div class="kind" style="margin-bottom:8px">Videos am Crosstrainer</div><div class="chips">${chip('vid',true,'Mit Videos')}${chip('vid',false,'Ohne Videos')}</div></div></div>
    <div class="grid2 trn2">
      <button class="tcard" data-trn="lauf"><span class="ic" style="background:var(--coral)">跑</span><b>Laufband</b><span>Ein Finger genügt. Zwei riesige Antwortflächen, der Ton startet von allein, nach der Antwort geht es selbst weiter. Kein Schreiben.</span><span class="btn seal sm">Starten</span></button>
      <button class="tcard" data-trn="cross"><span class="ic" style="background:var(--jade)">听</span><b>Crosstrainer</b><span>Ganz ohne Hände. Zuerst ein Video, das du einmal antippst. Danach geht es von allein weiter: Sätze aus dem Video, Wörter und Sätze abrufen, Dialog als Rollenspiel.</span><span class="btn seal sm">Starten</span></button>
    </div>
    <div class="note">Der Bildschirm bleibt während des Trainings an. Mit Kopfhörern läuft der Ton über die Kopfhörer. Die Spracherkennung, die deine Antworten prüft, ist noch nicht eingebaut.</div></div>`; }
function bindTraining(v){ v.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>{ const [k,val]=b.dataset.to.split(':'); TO()[k]=k==='min'?+val:k==='de'||k==='vid'?val==='true':val; save(); render(); });
  v.querySelectorAll('[data-trn]').forEach(b=>b.onclick=()=>trnStart(b.dataset.trn)); }
