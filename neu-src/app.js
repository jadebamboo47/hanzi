(function(){
'use strict';
// =====================================================================================
// 汉字 · neue App (Mustereinheit). Ein Weg pro Lektion, ein Lernstand, eine Tonquelle.
// Buchtexte und Buchaufnahmen kommen nur aus dem privaten Paket (IndexedDB), nie aus diesem Code.
// =====================================================================================
const VERSION='Buch 1 · Fassung 11';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shuf=a=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const PUN=/[，。！？、；：,.!?…“”"'‘’（）()\s]/g;
const UNITS=window.UNITS; let U=UNITS[0];

// ---------------------------------------------------------------- Wörter
const WD={}; (window.WORDS||[]).forEach(w=>{ if(!WD[w[0]]) WD[w[0]]=w; });
// W: alle Wörter aller Einheiten (zum Nachschlagen), WU: Wörter je Einheit, CHU/CHALL: Zeichen je Einheit und insgesamt
const W={}, WU={}, SENT={}, GAP={}, PICK={}, CHU={}, CHALL=[];
UNITS.forEach(u=>{
  WU[u.id]=u.words.map(x=>{ const zh=x[0], w=WD[zh]; const o={zh,les:x[1],u:u.id,py:x[2]||(w?w[1]:''),num:x[3]||(w?w[2]:''),de:(u.gloss&&u.gloss[zh])||x[4]||(w?w[3]:'')}; if(!W[zh]||W[zh].extra) W[zh]=o; return o; });
  (u.extra||[]).forEach(([zh,py,de])=>{ if(!W[zh]) W[zh]={zh,py,de,num:'',les:0,u:u.id,extra:true}; });
  u.sents.forEach(x=>{ const id=u.id+'/'+x[0]; SENT[id]={id,u:u.id,tk:x[1],end:x[2],py:x[3],de:x[4],les:x[5],zh:x[6]||(x[1].join('')+x[2])}; });
  u.gaps.forEach(g=>{ const id=u.id+'/'+g[0]; GAP[id]={id,u:u.id,zh:g[1],de:g[2],opts:g[3],why:g[4],les:g[5]}; });
  u.picks.forEach(c=>{ const id=u.id+'/'+c[0]; PICK[id]={id,u:u.id,q:c[1],opts:c[2],why:c[3],les:c[4]}; });
  CHU[u.id]=u.chars.map(c=>{ const o={zh:c[0],py:c[1],de:c[2]}; if(!CHALL.some(x=>x.zh===o.zh)) CHALL.push(o); return o; });
});
const UW=()=>WU[U.id];

// ---------------------------------------------------------------- Töne und Pinyin
const T1='āēīōūǖĀĒĪŌŪ',T2='áéíóúǘÁÉÍÓÚ',T3='ǎěǐǒǔǚǍĚǏǑǓ',T4='àèìòùǜÀÈÌÒÙ';
const toneOf=s=>{ for(const c of s){ if(T1.includes(c)) return 1; if(T2.includes(c)) return 2; if(T3.includes(c)) return 3; if(T4.includes(c)) return 4; } return 5; };
const VW='aeiouüAEIOUÜ'+T1+T2+T3+T4;
const SYL=new RegExp('(?:zh|ch|sh|Zh|Ch|Sh|[bpmfdtnlgkhjqxrzcsywBPMFDTNLGKHJQXRZCSYW])?['+VW+']+(?:ng(?!['+VW+'])|n(?!['+VW+'])|r(?!['+VW+']))?','g');
const pyH=py=>esc(py||'').replace(SYL,m=>`<span class="t${toneOf(m)}">${m}</span>`);
const TONE_NAME={1:'1. Ton · hoch und eben',2:'2. Ton · steigend',3:'3. Ton · tief, dann steigend',4:'4. Ton · fallend',5:'ohne Ton · leicht'};

// ---------------------------------------------------------------- Lernstand
const KEY='hanzi2-v1';
let ST={done:{},mem:{},xp:{},opt:{py:true,de:false,rate:1}};
try{ const o=JSON.parse(localStorage.getItem(KEY)||'null'); if(o) ST=Object.assign(ST,o,{opt:Object.assign(ST.opt,o.opt||{})}); }catch(e){}
const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(ST)); }catch(e){} };
// Lernstand der ersten Fassung (nur Einheit 1) auf Einheiten-Schlüssel umstellen
if(!ST.v){ const pre='ce1-e1/'; const d={}; Object.keys(ST.done).forEach(k=>{ d[k.includes('/')?k:pre+k]=ST.done[k]; }); ST.done=d;
  const m={}; Object.keys(ST.mem).forEach(k=>{ const x=/^([sgk]):([^/]+)$/.exec(k); m[x?x[1]+':'+pre+x[2]:k]=ST.mem[k]; }); ST.mem=m; ST.v=2; save(); }
U=UNITS.find(u=>u.id===ST.unit)||UNITS[0];
const sid=se=>se.review?se.id:U.id+'/'+se.id;
const day=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const XPGOAL=40;
const xpToday=()=>ST.xp[day()]||0;
function addXP(n){ ST.xp[day()]=xpToday()+n; const ks=Object.keys(ST.xp).sort(); while(ks.length>90) delete ST.xp[ks.shift()]; save(); }
function streak(){ let n=0; const d=new Date(); if(!ST.xp[day(d)]) d.setDate(d.getDate()-1); while(ST.xp[day(d)]){ n++; d.setDate(d.getDate()-1); } return n; }
const STEP=[0,1,2,4,8,16];
function memUp(keys,ok){ const now=Date.now(); (keys||[]).forEach(k=>{ const m=ST.mem[k]||(ST.mem[k]={s:0,ok:0,err:0,w:0});
  if(ok){ m.ok++; m.s=Math.min(5,m.s+1); if(m.w>0) m.w--; } else { m.err++; m.s=Math.max(0,m.s-2); m.w=2; }
  m.t=now; m.due=now+STEP[m.s]*864e5; }); }
const memOf=k=>ST.mem[k]||null;
const wrongKeys=()=>Object.keys(ST.mem).filter(k=>ST.mem[k].w>0);
const dueKeys=()=>{ const now=Date.now(); return Object.keys(ST.mem).filter(k=>!ST.mem[k].w&&ST.mem[k].due<=now); };

// ---------------------------------------------------------------- privates Paket (IndexedDB)
const DB=(()=>{ let p=null;
  const open=()=>p||(p=new Promise((res,rej)=>{ let r; try{ r=indexedDB.open('hanzi2',1); }catch(e){ rej(e); return; }
    r.onupgradeneeded=()=>{ const d=r.result; d.createObjectStore('packs'); d.createObjectStore('media'); }; r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }));
  const run=async(st,mode,fn)=>{ const d=await open(); return new Promise((res,rej)=>{ const t=d.transaction(st,mode); const rq=fn(t.objectStore(st)); t.oncomplete=()=>res(rq?rq.result:undefined); t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error); }); };
  return { get:(st,k)=>run(st,'readonly',s=>s.get(k)), put:(st,k,v)=>run(st,'readwrite',s=>s.put(v,k)), del:(st,k)=>run(st,'readwrite',s=>s.delete(k)), keys:st=>run(st,'readonly',s=>s.getAllKeys()) }; })();
const PACKS={}, MEDIA={};
function dataBlob(u){ const m=/^data:([^;,]+)?(;base64)?,(.*)$/s.exec(u); if(!m) throw new Error('Eine Aufnahme im Paket ist beschädigt.'); const bin=m[2]?atob(m[3]):decodeURIComponent(m[3]); const a=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) a[i]=bin.charCodeAt(i); return new Blob([a],{type:m[1]||'application/octet-stream'}); }
async function loadPacks(){ for(const u of UNITS){ try{ const p=await DB.get('packs',u.id); if(!p) continue; PACKS[u.id]=p; MEDIA[u.id]=MEDIA[u.id]||{};
    for(const path of p.mediaList||[]){ if(MEDIA[u.id][path]) continue; const b=await DB.get('media',u.id+'|'+path); if(b) MEDIA[u.id][path]=URL.createObjectURL(b); } }catch(e){} } }
async function importPack(file){ const txt=await file.text(); let o; try{ o=JSON.parse(txt); }catch(e){ throw new Error('Die Datei ist kein gültiges Paket.'); }
  if(o&&o.v===3&&Array.isArray(o.packs)){ let last=null, n=0; for(const p of o.packs){ if(UNITS.some(u=>u.id===p.id)){ last=await importOne(p); n++; } } if(!last) throw new Error('In dieser Datei ist kein passendes Paket.'); last.count=n; return last; }
  return importOne(o); }
async function importOne(o){
  if(!o||o.v!==3||!o.id||!Array.isArray(o.texts)) throw new Error('Das ist kein Paket für die neue App.');
  if(!UNITS.some(u=>u.id===o.id)) throw new Error('Zu diesem Paket gibt es in der App noch keine Einheit.');
  const media=o.media||{}, list=Object.keys(media);
  for(const path of list){ await DB.put('media',o.id+'|'+path,dataBlob(media[path])); }
  const meta=Object.assign({},o,{mediaList:list}); delete meta.media; await DB.put('packs',o.id,meta);
  const old=MEDIA[o.id]||{}; Object.keys(old).forEach(k=>{ try{ URL.revokeObjectURL(old[k]); }catch(e){} }); MEDIA[o.id]={}; await loadPacks(); return meta; }
const pack=()=>PACKS[U.id]||null;
const textOf=id=>pack()&&(pack().texts||[]).find(t=>t.id===id)||null;
const trackUrl=tr=>{ const s=String(tr), i=s.indexOf('|'); return i<0?((MEDIA[U.id]||{})['audio/'+s+'.mp3']||null):((MEDIA[s.slice(0,i)]||{})['audio/'+s.slice(i+1)+'.mp3']||null); };

// ---------------------------------------------------------------- Ton: immer nur eine Quelle
const A=new Audio(); A.preload='auto';
let tok=0, raf=0, tmr=0, unlocked=false;
const SILENT='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
function unlock(){ if(unlocked) return; unlocked=true; try{ if(!A.src){ A.src=SILENT; const p=A.play(); if(p&&p.catch) p.catch(()=>{}); } }catch(e){}
  // Sprachausgabe einmal bei der ersten Berührung anstoßen, damit sie später auch von selbst sprechen darf (iPad)
  try{ const u=new SpeechSynthesisUtterance(' '); u.volume=0; u.lang='zh-CN'; speechSynthesis.speak(u); }catch(e){} }
['touchend','pointerup','click'].forEach(ev=>document.addEventListener(ev,unlock,{capture:true,passive:true}));
const AW=new Set(window.AUD_W||[]), AS=new Set(window.AUD_S||[]);
const BASE='../audio/';
function wordFiles(zh){ const w=W[zh]||(WD[zh]?{num:WD[zh][2]}:null);
  // Mehrsilbige Wörter nie aus einzelnen Silben zusammensetzen: nur die ganze Aufnahme, sonst die Sprachausgabe.
  if([...zh].length>1) return AW.has(zh)?[BASE+'w/'+encodeURIComponent(zh)+'.mp3']:null;
  if(w&&w.num){ const k=w.num.toLowerCase().trim().replace('u:','v').replace('ü','v'); if(AS.has(k)) return [BASE+'s/'+k+'.mp3']; }
  if(AW.has(zh)) return [BASE+'w/'+encodeURIComponent(zh)+'.mp3'];
  return null; }
let zv=null; function zhVoice(){ if(zv) return zv; try{ const vs=speechSynthesis.getVoices().filter(v=>/^zh[-_]?(CN|Hans)?/i.test(v.lang)&&!/HK|TW|yue/i.test(v.lang)); zv=vs.find(v=>/Tingting|Ting-Ting|婷婷/i.test(v.name))||vs[0]||null; }catch(e){} return zv; }
try{ speechSynthesis.onvoiceschanged=()=>{ zv=null; zhVoice(); }; }catch(e){}
const Snd={
  stop(){ tok++; cancelAnimationFrame(raf); clearTimeout(tmr); try{ A.pause(); }catch(e){} A.onended=null; A.onerror=null; try{ speechSynthesis.cancel(); }catch(e){} document.querySelectorAll('.playing').forEach(x=>x.classList.remove('playing')); },
  _tts(text,el,done){ const my=tok; try{ const u=new SpeechSynthesisUtterance(text); u.lang='zh-CN'; const v=zhVoice(); if(v) u.voice=v; u.rate=.8; const fin=()=>{ if(my!==tok) return; el&&el.classList.remove('playing'); done&&done(); }; u.onend=fin; u.onerror=fin; el&&el.classList.add('playing'); speechSynthesis.speak(u); }catch(e){ el&&el.classList.remove('playing'); done&&done(); } },
  _files(list,el,done){ const my=tok; let i=0; el&&el.classList.add('playing');
    const fail=()=>{ if(my!==tok) return; A.onended=null; A.onerror=null; done(false); };
    const nx=()=>{ if(my!==tok) return; if(i>=list.length){ A.onended=null; A.onerror=null; el&&el.classList.remove('playing'); done(true); return; }
      A.onended=()=>{ i++; nx(); }; A.onerror=fail; A.src=list[i]; try{ A.playbackRate=1; }catch(e){} const p=A.play(); if(p&&p.catch) p.catch(fail); }; nx(); },
  // einzelnes Wort: Aufnahme, sonst Silben, sonst Sprachausgabe
  word(zh,el,done){ Snd.stop(); const z=String(zh).replace(PUN,''); const f=wordFiles(z); const my=tok;
    if(f) Snd._files(f,el,ok=>{ if(my!==tok) return; if(ok){ done&&done(); } else Snd._tts(z,el,done); }); else Snd._tts(z,el,done); },
  // eigener Satz der App: Sprachausgabe
  say(zh,el,done){ Snd.stop(); Snd._tts(String(zh),el,done); },
  // Ausschnitt aus einer Buchaufnahme
  seg(track,t0,t1,el,done,rate){ Snd.stop(); const url=trackUrl(track); if(!url){ toast('Diese Aufnahme fehlt im Paket.'); done&&done(false); return; }
    const my=tok, a=Math.max(0,t0-0.1), b=t1+0.15, r=rate||ST.opt.rate||1; let started=false;
    A.src=url; const go=()=>{ if(my!==tok) return; try{ A.currentTime=a; A.playbackRate=r; }catch(e){} const p=A.play(); if(p&&p.then) p.then(()=>{ started=true; try{ A.playbackRate=r; }catch(e){} }).catch(()=>{ if(my===tok){ el&&el.classList.remove('playing'); done&&done(false); } }); else started=true; };
    if(A.readyState>=1) go(); else A.addEventListener('loadedmetadata',go,{once:true});
    el&&el.classList.add('playing');
    const loop=()=>{ if(my!==tok) return; if(started&&(A.currentTime>=b||A.ended||A.paused)){ try{ A.pause(); }catch(e){} el&&el.classList.remove('playing'); done&&done(true); return; } raf=requestAnimationFrame(loop); };
    raf=requestAnimationFrame(loop); },
  later(ms,fn){ const my=tok; tmr=setTimeout(()=>{ if(my===tok) fn(); },ms); }
};

// ---------------------------------------------------------------- Bausteine der Oberfläche
const IC={
  path:'<svg viewBox="0 0 24 24"><path d="M4 18c3 0 3-5 6-5s3 4 6 4 2-9 4-11"/><circle cx="4" cy="18" r="1.6"/><circle cx="20" cy="6" r="1.6"/></svg>',
  redo:'<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4"/></svg>',
  vid:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="4"/><path d="M10 9.5v5l4.5-2.5z"/></svg>',
  book:'<svg viewBox="0 0 24 24"><path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/></svg>',
  check:'<svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg>',
  cross:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  word:'<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 10h8M8 14h5"/></svg>',
  ear:'<svg viewBox="0 0 24 24"><path d="M4 10v4h3l5 4V6L7 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
  tone:'<svg viewBox="0 0 24 24"><path d="M3 8h5M9 16l5-8M15 8l2.5 6L20 8M3 16l4-2"/></svg>',
  puzzle:'<svg viewBox="0 0 24 24"><rect x="3" y="9" width="7" height="6" rx="2"/><rect x="14" y="4" width="7" height="6" rx="2"/><rect x="14" y="14" width="7" height="6" rx="2"/></svg>',
  pen:'<svg viewBox="0 0 24 24"><path d="M4 20l4-1 11-11-3-3L5 16z"/></svg>',
  play:'<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>',
  star:'<svg viewBox="0 0 24 24"><path d="M12 3l2.4 5 5.6.6-4.2 3.8 1.2 5.6L12 15.2 7 18l1.2-5.6L4 8.6l5.6-.6z"/></svg>'
};
const SPK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
const PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
const BAO=(w=96)=>`<svg class="bao" width="${w}" height="${Math.round(w*.89)}" viewBox="0 0 90 80" aria-hidden="true"><path d="M8 52c0-24 17-42 37-42s37 18 37 42c0 12-10 18-37 18S8 64 8 52z" fill="#FFF8EE" stroke="#14142B" stroke-width="3"/><path d="M45 12c-3 5-3 10 0 14M45 12c3 5 3 10 0 14M35 15c1 5 4 9 10 11M55 15c-1 5-4 9-10 11" fill="none" stroke="#14142B" stroke-width="2.4" stroke-linecap="round"/><circle cx="33" cy="46" r="4" fill="#14142B"/><circle cx="57" cy="46" r="4" fill="#14142B"/><ellipse cx="25" cy="55" rx="5" ry="3" fill="#FF9FB0"/><ellipse cx="65" cy="55" rx="5" ry="3" fill="#FF9FB0"/><path d="M39 54q6 6 12 0" fill="none" stroke="#14142B" stroke-width="3" stroke-linecap="round"/></svg>`;
let toastT=0; function toast(s){ const t=$('toast'); t.textContent=s; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'),2600); }
const head=(kind,q,right)=>`<div class="qh">${BAO(84)}<div style="flex:1;min-width:0"><div class="kind">${esc(kind)}</div><h2 class="q">${q}</h2></div>${right||''}</div>`;
const wordSol=w=>`<span class="zh">${esc(w.zh)}</span> ${pyH(w.py)} · ${esc(w.de)}`;

// ---------------------------------------------------------------- Aufgaben erzeugen
const wk=w=>'w:'+w.zh;
function others(w,field,n,pool){ const seen=new Set([w[field]]); const out=[]; for(const x of shuf(pool||WU[w.u]||UW())){ if(!x[field]||seen.has(x[field])||x.zh===w.zh) continue; seen.add(x[field]); out.push(x); if(out.length>=n) break; } return out; }
const I={
  teach:w=>({t:'teach',w}),
  meaning:w=>({t:'mc',kind:'Bedeutung',q:'Was bedeutet das Wort?',big:w.zh,play:{w:w.zh},after:{w:w.zh},keys:[wk(w)],sol:wordSol(w),
    opts:shuf([{h:esc(w.de),ok:true}].concat(others(w,'de',3).map(x=>({h:esc(x.de)}))))}),
  listen:w=>({t:'mc',kind:'Hören',q:'Welches Wort hörst du?',play:{w:w.zh,auto:true,big:true},z:true,keys:[wk(w)],sol:wordSol(w),
    opts:shuf([{h:esc(w.zh),py:w.py,ok:true}].concat(others(w,'zh',3).map(x=>({h:esc(x.zh),py:x.py}))))}),
  reverse:w=>({t:'mc',kind:'Übersetzen',q:`Wie heißt „${esc(w.de)}“?`,z:true,keys:[wk(w)],sol:wordSol(w),after:{w:w.zh},
    opts:shuf([{h:esc(w.zh),py:w.py,ok:true}].concat(others(w,'zh',3).map(x=>({h:esc(x.zh),py:x.py}))))}),
  tone:(w,ci)=>{ const ch=[...w.zh][ci||0], tn=+((w.num||'').split(/\s+/)[ci||0]||'').slice(-1)||5; const many=[...w.zh].length>1;
    return {t:'mc',kind:'Töne',q:many?`Welchen Ton hat <span class="zh">${esc(ch)}</span> in diesem Wort?`:'Welchen Ton hörst du?',big:w.zh,play:{w:w.zh,auto:true},keys:['t:'+w.zh],noshuf:true,
      sol:wordSol(w),why:TONE_NAME[tn],opts:[1,2,3,4,5].map(n=>({h:`<span class="t${n}">${TONE_NAME[n]}</span>`,ok:n===tn}))}; },
  pairs:ws=>({t:'pairs',ws}),
  build:s=>({t:'build',s,keys:['s:'+s.id]}),
  gap:g=>({t:'mc',kind:'Lücke',q:`„${esc(g.de)}“`,sent:g.zh,z:true,small:true,keys:['g:'+g.id],why:g.why,
    sol:`<span class="zh">${esc(g.zh.replace('_',g.opts[0]))}</span>`,after:{s:g.zh.replace('_',g.opts[0])},
    opts:shuf(g.opts.map((o,i)=>({h:esc(o),py:(W[o]||{}).py,ok:i===0})))}),
  pick:c=>{ const zh=/[\u4e00-\u9fff]/.test(c.opts[0]); return {t:'mc',kind:'Auswahl',q:esc(c.q),zrow:zh,keys:['k:'+c.id],why:c.why,
    sol:zh?`<span class="zh">${esc(c.opts[0])}</span>`:esc(c.opts[0]),after:zh?{s:c.opts[0]}:null,
    opts:shuf(c.opts.map((o,i)=>({h:zh?`<span class="zh" style="font-size:26px">${esc(o)}</span>`:esc(o),ok:i===0})))}; },
  tip:p=>({t:'tip',p})
};
const lineZh=l=>l.tk.map(t=>t[0]).join('');
// Zeilen ohne Schnittpunkte (Tabellen, Kurznachrichten): ganze Aufnahme zum Hören, einzelne Zeile mit der Gerätestimme
const lineSay=l=>l.tk.filter(t=>t.length>1||/[\u4e00-\u9fff0-9]/.test(t[0])).map(t=>t[0]).join('');
const linePlay=(tx,l)=>l.t?{seg:[tx.track,l.t[0],l.t[1]]}:{s:lineSay(l)};
function playLineOf(tx,l,el,done,rate){ if(l.t) Snd.seg(tx.track,l.t[0],l.t[1],el,done,rate); else Snd.say(lineSay(l),el,()=>done&&done(true)); }
function playWhole(tx,el,done){ const ls=tx.lines; if(ls[0].t) return Snd.seg(tx.track,ls[0].t[0],ls[ls.length-1].t[1],el,done,1);
  if(tx.track&&trackUrl(tx.track)) return Snd.seg(tx.track,(tx.span||[0])[0],(tx.span||[0,3600])[1],el,done,1);
  let i=0; const nx=()=>{ if(i>=ls.length){ done&&done(true); return; } Snd.say(lineSay(ls[i++]),el,()=>Snd.later(350,nx)); }; nx(); }
const wholePlay=tx=>tx.lines[0].t?{seg:[tx.track,tx.lines[0].t[0],tx.lines[tx.lines.length-1].t[1]],label:'Nochmal hören'}:(tx.track?{seg:[tx.track,(tx.span||[0])[0],(tx.span||[0,3600])[1]],label:'Nochmal hören'}:null);
function textItems(tx){
  const ls=tx.lines, it=[];
  it.push({t:'hear',tx});
  (tx.qs||[]).forEach((q,qi)=>it.push({t:'mc',kind:'Verstehen',q:esc(q.q),why:q.why,sol:esc(q.o[q.a]),
    play:wholePlay(tx),opts:shuf(q.o.map((o,i)=>({h:esc(o),ok:i===q.a})))}));
  it.push({t:'reader',tx});
  const uniq=ls.filter((l,i)=>ls.findIndex(x=>lineZh(x)===lineZh(l))===i);
  shuf(uniq).slice(0,Math.min(4,uniq.length)).forEach(l=>{ const o=[l].concat(shuf(uniq.filter(x=>x!==l)).slice(0,2));
    it.push({t:'mc',kind:'Hören',q:'Welche Zeile hörst du?',play:Object.assign({auto:true,big:true},linePlay(tx,l)),zrow:true,
      sol:`<span class="zh">${esc(lineZh(l))}</span>`,why:l.de,opts:shuf(o.map(x=>({h:`<span class="zh" style="font-size:24px">${esc(lineZh(x))}</span>`,ok:x===l})))}); });
  shuf(uniq).slice(0,Math.min(4,uniq.length)).forEach(l=>{ const o=[l].concat(shuf(uniq.filter(x=>x!==l&&x.de!==l.de)).slice(0,2));
    it.push({t:'mc',kind:'Verstehen',q:'Was bedeutet die Zeile?',mid:lineZh(l),play:linePlay(tx,l),
      sol:esc(l.de),opts:shuf(o.map(x=>({h:esc(x.de),ok:x===l})))}); });
  ls.forEach((l,i)=>{ if([...lineZh(l)].length<=30) it.push({t:'shadow',tx,i}); });
  return it;
}
function genItems(se){
  const P=U.id+'/', ws=(se.words||[]).map(z=>UW().find(w=>w.zh===z)||W[z]), ss=(se.sents||[]).map(i=>SENT[P+i]), gs=(se.gaps||[]).map(i=>GAP[P+i]), cs=(se.picks||[]).map(i=>PICK[P+i]);
  const mine=o=>Object.values(o).filter(x=>x.u===U.id);
  let it=[];
  const teachBlock=list=>{ for(let i=0;i<list.length;i+=3){ const c=list.slice(i,i+3); c.forEach(w=>it.push(I.teach(w))); shuf(c).forEach(w=>it.push(I.meaning(w))); } };
  if(se.kind==='words'){
    teachBlock(ws); it.push(I.pairs(shuf(ws).slice(0,5)));
    shuf(ws).forEach(w=>it.push(I.listen(w))); shuf(ws).forEach(w=>it.push(I.reverse(w)));
    shuf(ws.filter(w=>w.num&&[...w.zh].length===1)).slice(0,4).forEach(w=>it.push(I.tone(w,0)));
    ss.forEach(s=>it.push(I.build(s)));
  } else if(se.kind==='pattern'){
    if(ws.length){ teachBlock(ws); if(ws.length>=4) it.push(I.pairs(shuf(ws).slice(0,5))); shuf(ws).forEach(w=>it.push(I.reverse(w))); }
    (se.patterns||[]).forEach(p=>it.push(I.tip(U.patterns[p])));
    (se.tones||[]).forEach(z=>it.push(I.tone(W[z],0)));
    const rest=shuf(ss.map(I.build).concat(gs.map(I.gap)).concat(cs.map(I.pick))); it=it.concat(rest);
  } else if(se.kind==='mix'){
    const ph=(se.phrases||[]).map(z=>W[z]); teachBlock(ph);
    (se.tones||[]).forEach(z=>it.push(I.tone(W[z],0)));
    it=it.concat(shuf(ss.map(I.build).concat(gs.map(I.gap)).concat(cs.map(I.pick))));
  } else if(se.kind==='text'){
    const tx=textOf(se.text); it=tx?textItems(tx):[{t:'nopack'}];
  } else if(se.kind==='write'){
    const cs2=(se.chars||[]).map(z=>CHU[U.id].find(c=>c.zh===z)).filter(Boolean);
    cs2.forEach(c=>it.push({t:'write',c,outline:true,keys:['c:'+c.zh]})); shuf(cs2).forEach(c=>it.push({t:'write',c,outline:false,keys:['c:'+c.zh]}));
  } else if(se.kind==='apply'){
    const weak=shuf(UW()).sort((a,b)=>((memOf(wk(a))||{s:0}).s)-((memOf(wk(b))||{s:0}).s)).slice(0,5);
    it=shuf(weak.map(w=>Math.random()<.5?I.reverse(w):I.listen(w)).concat(shuf(mine(SENT)).slice(0,4).map(I.build)).concat(shuf(mine(GAP)).slice(0,2).map(I.gap)).concat(shuf(mine(PICK)).slice(0,2).map(I.pick)));
    const v=U.videos[0]; if(v) it.push({t:'vprep',v},{t:'vwatch',v},{t:'vrate',v});
  } else if(se.kind==='check'){
    const w5=shuf(UW()).slice(0,6);
    it=shuf(w5.slice(0,2).map(I.meaning).concat(w5.slice(2,4).map(I.listen)).concat(w5.slice(4,6).map(I.reverse)).concat(shuf(mine(SENT)).slice(0,4).map(I.build)).concat(shuf(mine(GAP)).slice(0,3).map(I.gap)).concat(shuf(mine(PICK)).slice(0,2).map(I.pick)));
  } else if(se.kind==='review'){
    it=se.items;
  }
  return it;
}
function itemFromKey(k){ const [t,a]=[k.slice(0,k.indexOf(':')),k.slice(k.indexOf(':')+1)];
  if(t==='w'&&W[a]) return [I.meaning,I.listen,I.reverse][Math.floor(Math.random()*3)](W[a]);
  if(t==='t'&&W[a]&&W[a].num&&[...a].length===1) return I.tone(W[a],0);
  if(t==='s'&&SENT[a]) return I.build(SENT[a]);
  if(t==='g'&&GAP[a]) return I.gap(GAP[a]);
  if(t==='k'&&PICK[a]) return I.pick(PICK[a]);
  if(t==='c'&&CHALL.find(c=>c.zh===a)) return {t:'write',c:CHALL.find(c=>c.zh===a),outline:false,keys:[k]};
  return null; }
function reviewSession(kind){ let keys;
  if(kind==='err') keys=wrongKeys(); else if(kind==='tone') keys=shuf(Object.keys(ST.mem).filter(k=>k.startsWith('w:')&&W[k.slice(2)]&&W[k.slice(2)].num&&[...k.slice(2)].length===1).map(k=>'t:'+k.slice(2)));
  else if(kind==='write') keys=CHALL.map(c=>'c:'+c.zh).filter(k=>ST.mem[k]);
  else { const seen=Object.keys(ST.mem).filter(k=>!/^(q|l):/.test(k)); keys=wrongKeys().concat(dueKeys()).concat(shuf(seen).sort((a,b)=>ST.mem[a].s-ST.mem[b].s)); }
  const out=[], used=new Set(); for(const k of keys){ if(used.has(k)) continue; used.add(k); const x=kind==='write'?{t:'write',c:CHALL.find(c=>'c:'+c.zh===k),outline:false,keys:[k]}:itemFromKey(k); if(x&&(x.t!=='write'||x.c)) out.push(x); if(out.length>=12) break; }
  return out.length?{id:'rv-'+kind,kind:'review',review:true,title:{mix:'Persönlicher Mix',err:'Meine Fehler',tone:'Töne',write:'Schreiben'}[kind],items:kind==='write'?out:shuf(out)}:null; }

// ---------------------------------------------------------------- Sitzung
let R=null;
function startSession(se){ const items=genItems(se); if(!items.length){ toast('Dafür gibt es noch nichts zu üben.'); return; }
  R={se,items,i:0,ok:0,err:0,combo:0,best:0,wrong:[],retry:new Set(),t0:Date.now(),check:se.kind==='check'};
  $('run').hidden=false; document.body.style.overflow='hidden'; showItem(); }
function closeRun(){ Snd.stop(); if(hw){ try{ hw.cancelQuiz(); }catch(e){} hw=null; } R=null; $('run').hidden=true; document.body.style.overflow=''; render(); }
const api={
  done(ok,sol,why){ const it=R.items[R.i]; if(it._done) return; it._done=true;
    if(ok){ R.ok++; R.combo++; R.best=Math.max(R.best,R.combo); addXP(1); } else { R.err++; R.combo=0; R.wrong.push({sol:sol||'',why:why||''}); if(!R.check&&!R.retry.has(it.keys&&it.keys.join())){ R.retry.add(it.keys&&it.keys.join()); const c=Object.assign({},it); delete c._done; if(c.opts&&!c.noshuf) c.opts=shuf(c.opts); R.items.push(c); } }
    memUp(it.keys,ok); save(); setCombo();
    const fb=$('fb'); fb.className=ok?'ok':'bad'; fb.hidden=false; $('foot').hidden=true;
    const praise=['Richtig! 很好！','Genau! 对！','Super! 太棒了！','Klasse! 不错！'][R.ok%4];
    fb.innerHTML=`<div class="fi">${ok?IC.check:IC.cross}</div><div style="flex:1;min-width:0"><div class="ft">${ok?praise:'Fast! So ist es richtig:'}</div><div class="fs">${sol||''}${why?`<div>${esc(why)}</div>`:''}</div></div><button class="fgo" id="fgo">${ok?'Weiter':'Verstanden'}</button>`;
    $('fgo').onclick=next; },
  cont(label,fn,disabled){ const f=$('foot'); f.hidden=false; f.innerHTML=`<button class="btn seal" id="go"${disabled?' disabled':''}>${esc(label||'Weiter')}</button>`; $('go').onclick=()=>{ if(fn) fn(); else next(); }; },
  foot(html){ const f=$('foot'); f.hidden=false; f.innerHTML=html; }
};
function setCombo(){ const c=$('combo'); c.hidden=R.combo<3; c.textContent='Serie ×'+R.combo; }
function next(){ if(!R) return; R.i++; if(R.i>=R.items.length) finish(); else showItem(); }
function showItem(){ Snd.stop(); if(hw){ try{ hw.cancelQuiz(); }catch(e){} hw=null; }
  const it=R.items[R.i]; $('rbar').style.width=Math.round(100*R.i/R.items.length)+'%'; setCombo();
  $('fb').hidden=true; $('foot').hidden=true; $('foot').innerHTML='';
  const st=$('stage'); st.scrollTop=0; st.innerHTML='<div class="wrap" id="wrap"></div>'; RI[it.t](it,$('wrap')); }
function finish(){ Snd.stop(); const se=R.se, graded=R.ok+R.err, pct=graded?Math.round(100*R.ok/Math.max(1,R.ok+R.wrong.length)):100;
  const secs=Math.round((Date.now()-R.t0)/1000), first=!ST.done[sid(se)];
  const pass=!R.check||pct>=80;
  if(!se.review&&pass){ ST.done[sid(se)]={t:Date.now(),p:pct}; }
  addXP(se.review?3:5); save();
  $('rbar').style.width='100%'; $('fb').hidden=true; $('combo').hidden=true;
  const neu=(se.words||[]).slice(0,8);
  const title=R.check?(pass?'Einheit bestanden!':'Noch nicht ganz'):se.review?'Runde geschafft!':'Knoten geschafft!';
  const line=R.check?(pass?'Du hast die Einheit sicher im Griff.':'Ab 80 % ist der Check bestanden. Wiederhol die Fehler und versuch es noch einmal.'):se.kind==='text'?'Du hast den Text gehört, verstanden und nachgesprochen.':'Weiter so, der nächste Schritt wartet schon.';
  $('stage').innerHTML=`<div class="wrap end">${BAO(120)}<h2 class="h1">${title}</h2><p class="sub" style="font-size:16px">${line}</p>
    <div class="stats"><div class="stat"><small>TREFFER</small><b>${pct} %</b></div><div class="stat"><small>ZEIT</small><b>${Math.floor(secs/60)}:${String(secs%60).padStart(2,'0')}</b></div><div class="stat"><small>BESTE SERIE</small><b>${R.best}</b></div></div>
    ${neu.length&&first?`<div><div class="note" style="margin-bottom:8px">Neu in deinem Wortschatz</div><div class="newz">${neu.map(z=>`<span>${esc(z)}</span>`).join('')}</div></div>`:''}
    <div class="errs" id="errs" hidden>${R.wrong.map(w=>`<div>${w.sol}${w.why?`<div class="note">${esc(w.why)}</div>`:''}</div>`).join('')}</div></div>`;
  api.foot(`<button class="btn seal" id="go">Weiter zum Pfad</button>${R.wrong.length?`<button class="btn lite" id="er">Fehler ansehen (${R.wrong.length})</button>`:''}`);
  $('go').onclick=closeRun; if($('er')) $('er').onclick=()=>{ $('errs').hidden=!$('errs').hidden; }; }

// ---------------------------------------------------------------- Aufgabentypen
const RI={}; let hw=null;
function playBtn(p,big){ return `<button class="spk${big?'':' sm'}" id="pb" aria-label="Anhören">${SPK}</button>`; }
function doPlay(p,el,done){ if(!p) return; if(p.seg) Snd.seg(p.seg[0],p.seg[1],p.seg[2],el,done); else if(p.w) Snd.word(p.w,el,done); else if(p.s) Snd.say(p.s,el,done); }
RI.teach=(it,el)=>{ const w=it.w;
  el.innerHTML=head('Neues Wort','Merk dir dieses Wort')+`<div class="show"><div class="big zh">${esc(w.zh)}</div><div class="py">${pyH(w.py)}</div><div class="de">${esc(w.de)}</div><div style="margin-top:10px">${playBtn({w:w.zh},true)}</div></div>`;
  $('pb').onclick=()=>Snd.word(w.zh,$('pb')); Snd.later(250,()=>Snd.word(w.zh,$('pb'))); api.cont('Weiter'); it._auto=()=>next(); };
RI.mc=(it,el)=>{ const p=it.play;
  let h=head(it.kind,it.q,p&&p.big?playBtn(p,true):'');
  if(it.big) h+=`<div class="show"><div class="big zh">${esc(it.big)}</div>${p&&!p.big?playBtn(p):''}</div>`;
  else if(it.mid) h+=`<div class="show"><div class="mid zh">${esc(it.mid)}</div>${p?playBtn(p):''}</div>`;
  else if(it.sent) h+=`<div class="sent">${esc(it.sent).replace('_','<span class="gapb">&nbsp;</span>')}</div>`;
  else if(p&&!p.big) h+=`<div><button class="btn lite sm" id="pb">${esc(p.label||'Anhören')}</button></div>`;
  h+=`<div class="opts ${it.z?'z':'x'}${it.small?' s':''}" id="opts">${it.opts.map((o,i)=>`<button class="opt${it.z?' zh':''}" data-o="${i}"><span>${o.h}</span>${o.py?`<span class="opy">${pyH(o.py)}</span>`:''}</button>`).join('')}</div>`;
  el.innerHTML=h;
  if($('pb')) $('pb').onclick=()=>doPlay(p,$('pb')); if(p&&p.auto) Snd.later(300,()=>doPlay(p,$('pb')));
  const box=$('opts'); const answer=i=>{ if(box.classList.contains('locked')) return; box.classList.add('locked'); const ok=!!it.opts[i].ok;
    box.querySelectorAll('.opt').forEach((b,j)=>{ if(it.opts[j].ok) b.classList.add('ok'); else if(j===i) b.classList.add('bad'); });
    Snd.stop(); if(it.after) Snd.later(200,()=>doPlay(it.after)); api.done(ok,it.sol,it.why); };
  box.querySelectorAll('.opt').forEach(b=>b.onclick=()=>answer(+b.dataset.o));
  it._auto=ok=>answer(it.opts.findIndex(o=>ok?o.ok:!o.ok)); };
RI.pairs=(it,el)=>{ const L=shuf(it.ws), Rr=shuf(it.ws); let sel=null, left=it.ws.length, miss=0;
  el.innerHTML=head('Paare','Was gehört zusammen?')+`<div class="pairs"><div class="pcol">${L.map(w=>`<button class="pr zh" data-l="${esc(w.zh)}">${esc(w.zh)}</button>`).join('')}</div><div class="pcol">${Rr.map(w=>`<button class="pr" data-r="${esc(w.zh)}">${esc(w.de)}</button>`).join('')}</div></div>`;
  const fin=()=>{ it.ws.forEach(w=>memUp([wk(w)],true)); R.ok++; R.combo++; R.best=Math.max(R.best,R.combo); addXP(1); save(); setCombo(); api.cont('Weiter'); };
  const match=(l,r)=>{ const a=el.querySelector(`[data-l="${l}"]`), b=el.querySelector(`[data-r="${r}"]`);
    if(l===r){ a.classList.add('gone'); b.classList.add('gone'); a.classList.remove('sel'); if(--left===0) fin(); }
    else { miss++; memUp(['w:'+l],false); b.classList.add('no'); setTimeout(()=>b.classList.remove('no'),450); a.classList.remove('sel'); } sel=null; };
  el.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{ el.querySelectorAll('[data-l]').forEach(x=>x.classList.remove('sel')); b.classList.add('sel'); sel=b.dataset.l; Snd.word(sel); });
  el.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{ if(sel) match(sel,b.dataset.r); else toast('Tipp zuerst links ein Wort an.'); });
  it._auto=()=>{ it.ws.forEach(w=>{ if(left>0&&!el.querySelector(`[data-l="${w.zh}"]`).classList.contains('gone')) match(w.zh,w.zh); }); }; };
RI.build=(it,el)=>{ const s=it.s, target=s.tk.join('');
  const extra=shuf((WU[s.u]||UW()).map(w=>w.zh).filter(z=>!s.tk.includes(z)&&!target.includes(z)&&[...z].length<=2)).slice(0,Math.min(3,Math.max(2,6-s.tk.length)));
  const bank=shuf(s.tk.concat(extra)); const placed=[];
  el.innerHTML=head('Satz bauen',`„${esc(s.de)}“`)+`<div class="tray" id="tray"></div><div class="bank" id="bank">${bank.map((z,i)=>`<button class="tile" data-i="${i}">${esc(z)}</button>`).join('')}</div>`;
  const draw=()=>{ $('tray').innerHTML=placed.map((i,k)=>`<button class="tile" data-k="${k}">${esc(bank[i])}</button>`).join('')||'<span class="note">Tipp die Wörter in der richtigen Reihenfolge an.</span>';
    $('bank').querySelectorAll('.tile').forEach(b=>b.classList.toggle('used',placed.includes(+b.dataset.i)));
    $('tray').querySelectorAll('.tile').forEach(b=>b.onclick=()=>{ if(it._done) return; placed.splice(+b.dataset.k,1); draw(); });
    const g=$('go'); if(g) g.disabled=!placed.length; };
  const check=()=>{ if(it._done) return; const got=placed.map(i=>bank[i]).join(''); const ok=got===target; Snd.say(s.zh);
    api.done(ok,`<span class="zh">${esc(s.zh)}</span><div>${pyH(s.py)}</div>`,ok?'':'Deine Antwort: '+(got||'leer')); };
  $('bank').querySelectorAll('.tile').forEach(b=>b.onclick=()=>{ if(it._done) return; const i=+b.dataset.i; if(placed.includes(i)) return; placed.push(i); Snd.word(bank[i]); draw(); });
  api.cont('Prüfen',check,true); draw();
  it._auto=ok=>{ placed.length=0; const order=ok?s.tk.slice():s.tk.slice().reverse(); const used=new Set(); order.forEach(z=>{ const i=bank.findIndex((b,j)=>b===z&&!used.has(j)); used.add(i); placed.push(i); }); if(!ok&&s.tk.length<2) placed.push(bank.findIndex(b=>extra.includes(b))); draw(); check(); }; };
RI.tip=(it,el)=>{ const p=it.p;
  el.innerHTML=head('Satzmuster',esc(p.title))+`<div class="tip"><p style="margin:0 0 10px">${esc(p.text)}</p>${p.ex.map((e,i)=>`<button class="exr" data-e="${i}"><span class="spk sm" style="pointer-events:none">${SPK}</span><span><span class="z">${esc(e[0])}</span><br><span class="p">${pyH(e[1])}</span><br><span class="d">${esc(e[2])}</span></span></button>`).join('')}</div>`;
  el.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>Snd.say(p.ex[+b.dataset.e][0],b.querySelector('.spk'))); api.cont('Verstanden'); it._auto=()=>next(); };
RI.nopack=(it,el)=>{ el.innerHTML=head('Dein Paket fehlt','Für diesen Schritt brauchst du dein Paket')+`<div class="tip"><p style="margin:0 0 14px">Den Text und die Aufnahme aus deinem Buch liest die App aus einem privaten Paket, das nur auf diesem Gerät liegt. Importier es einmal, danach geht es hier weiter.</p><button class="btn seal" id="imp">Paket importieren</button></div>`;
  $('imp').onclick=()=>pickPack(()=>{ R.items=genItems(R.se); R.i=0; showItem(); }); api.cont('Zurück zum Pfad',closeRun); it._auto=()=>closeRun(); };
RI.hear=(it,el)=>{ const tx=it.tx, ls=tx.lines; let n=0;
  el.innerHTML=head('Erst hören',esc(tx.title))+`<div class="show"><div class="de" style="max-width:520px">Hör zu, ohne mitzulesen. Worum geht es? Wer spricht? Du kannst die Aufnahme so oft starten, wie du möchtest.</div><div style="margin-top:14px">${playBtn({},true)}</div><div class="note" id="hn">${esc(tx.sub||'')}</div></div>`;
  const play=()=>playWhole(tx,$('pb'),ok=>{ if(ok){ n++; $('hn').textContent=n===1?'Einmal gehört. Hör ruhig ein zweites Mal.':n+'-mal gehört.'; } });
  $('pb').onclick=play; api.cont('Gehört, weiter'); it._auto=()=>next(); };
// Text lesen: jedes Wort antippbar, Zeile für Zeile mit der Buchaufnahme
function readerHTML(tx){ return `<div class="rd-bar chips"><button class="chip" data-a="all">▶︎ Alles abspielen</button><button class="chip${ST.opt.py?' on':''}" data-a="py">Pinyin</button><button class="chip${ST.opt.de?' on':''}" data-a="de">Deutsch</button><button class="chip${ST.opt.rate!==1?' on':''}" data-a="rate">Tempo ${String(ST.opt.rate).replace('.',',')}×</button></div>
  <div class="rd${ST.opt.py?'':' nopy'}${ST.opt.de?'':' node-hide'}" style="display:flex;flex-direction:column;gap:10px">${tx.lines.map((l,i)=>`<div class="rl" data-i="${i}"><button class="pl" data-p="${i}" aria-label="Zeile anhören">${PLAY}</button><div class="sp">${esc(l.sp||'')}<small>${esc(l.spd||'')}</small></div><div class="tx"><div class="tks">${l.tk.map((t,j)=>t.length>1||/[\u4e00-\u9fff]/.test(t[0])?`<span class="tk w" data-j="${j}"><i>${pyH(t[1]||'')}</i><b>${esc(t[0])}</b></span>`:/[A-Za-z]/.test(t[0])?`<span class="tk lat"><i></i><b>${esc(t[0])}</b></span>`:`<span class="tk"><i></i><b>${esc(t[0])}</b></span>`).join('')}</div><div class="de">${esc(l.de)}</div><div class="wc"></div></div></div>`).join('')}</div>`; }
function readerBind(el,tx){ const rd=el.querySelector('.rd'); let all=false;
  const line=i=>el.querySelector(`.rl[data-i="${i}"]`);
  const playLine=(i,chain)=>{ const l=tx.lines[i]; playLineOf(tx,l,line(i),ok=>{ if(chain&&ok&&all){ if(i+1<tx.lines.length) Snd.later(450,()=>{ try{ line(i+1).scrollIntoView({block:'nearest',behavior:'smooth'}); }catch(e){} playLine(i+1,true); }); else setAll(false); } else if(chain) setAll(false); }); };
  const setAll=on=>{ all=on; const b=el.querySelector('[data-a="all"]'); b.textContent=on?'❚❚ Stopp':'▶︎ Alles abspielen'; b.classList.toggle('on',on); };
  el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{ setAll(false); playLine(+b.dataset.p,false); });
  el.querySelector('[data-a="all"]').onclick=()=>{ if(all){ Snd.stop(); setAll(false); } else { setAll(true); playLine(0,true); } };
  el.querySelector('[data-a="py"]').onclick=e=>{ ST.opt.py=!ST.opt.py; save(); e.currentTarget.classList.toggle('on',ST.opt.py); rd.classList.toggle('nopy',!ST.opt.py); };
  el.querySelector('[data-a="de"]').onclick=e=>{ ST.opt.de=!ST.opt.de; save(); e.currentTarget.classList.toggle('on',ST.opt.de); rd.classList.toggle('node-hide',!ST.opt.de); };
  el.querySelector('[data-a="rate"]').onclick=e=>{ const rs=[1,0.8,0.65]; ST.opt.rate=rs[(rs.indexOf(ST.opt.rate)+1)%rs.length]||1; save(); e.currentTarget.textContent='Tempo '+String(ST.opt.rate).replace('.',',')+'×'; e.currentTarget.classList.toggle('on',ST.opt.rate!==1); };
  el.querySelectorAll('.tk.w').forEach(s=>s.onclick=()=>{ const rl=s.closest('.rl'), l=tx.lines[+rl.dataset.i], t=l.tk[+s.dataset.j]; const was=s.classList.contains('sel');
    el.querySelectorAll('.tk.sel').forEach(x=>x.classList.remove('sel')); el.querySelectorAll('.wc').forEach(x=>x.innerHTML=''); if(was) return; s.classList.add('sel'); setAll(false);
    rl.querySelector('.wc').innerHTML=`<div class="wcard"><span class="z">${esc(t[0])}</span><span>${pyH(t[1]||'')}</span><span class="d">${esc(t[2]||(W[t[0]]||{}).de||'')}</span></div>`; Snd.word(t[0]); }); }
RI.reader=(it,el)=>{ const tx=it.tx; el.innerHTML=head('Lesen',esc(tx.title))+`<div class="note">Tipp ein Wort an, um Aussprache und Bedeutung zu sehen. ${tx.lines[0].t?'Der Pfeil spielt die Zeile aus deiner Buchaufnahme.':'Dieser Text ist im Buch eine Tabelle oder Nachricht. Die einzelnen Zeilen liest die Stimme deines iPads, die ganze Aufnahme hörst du im Schritt davor.'}</div>`+readerHTML(tx); readerBind(el,tx); api.cont('Gelesen, weiter'); it._auto=()=>next(); };
RI.shadow=(it,el)=>{ const tx=it.tx, l=tx.lines[it.i];
  el.innerHTML=head('Nachsprechen',`Zeile ${it.i+1} von ${tx.lines.length}`)+`<div class="show"><div class="note">${esc(l.sp||'')} ${esc(l.spd||'')}</div><div class="mid zh">${esc(lineZh(l))}</div><div class="py" style="font-size:19px">${pyH(l.tk.map(t=>t[1]||'').filter(Boolean).join(' '))}</div><div class="de">${esc(l.de)}</div><div style="display:flex;gap:12px;margin-top:12px;align-items:center">${playBtn({},true)}<button class="btn lite sm" id="slow">Langsam</button></div><div class="note">Hör zu und sprich die Zeile laut nach.</div></div>`;
  const play=r=>playLineOf(tx,l,$('pb'),null,r);
  $('pb').onclick=()=>play(1); $('slow').onclick=()=>play(0.7); Snd.later(300,()=>play(1)); api.cont('Nachgesprochen'); it._auto=()=>next(); };
function gridSvg(s){ const m=s/2; return `<svg class="grid" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true"><g fill="none" stroke="#E8EAF2" stroke-width="2" stroke-dasharray="8 8"><path d="M${m} 0V${s}M0 ${m}H${s}M0 0L${s} ${s}M${s} 0L0 ${s}"/></g></svg>`; }
RI.write=(it,el)=>{ const c=it.c, outline=it.outline; const s=Math.max(240,Math.min(420,window.innerWidth-80,window.innerHeight-360));
  el.innerHTML=head(outline?'Schreiben · nachzeichnen':'Schreiben · aus dem Gedächtnis',`Schreib „${esc(c.de)}“`)+`<div class="wrow"><div class="winfo"><div class="show" style="align-items:flex-start"><div class="py">${pyH(c.py)}</div><div class="de">${esc(c.de)}</div></div><div style="display:flex;gap:10px"><button class="btn lite sm" id="anim">Vorführen</button><button class="btn lite sm" id="wsnd">Anhören</button></div><div class="note" id="wm">${outline?'Zeichne die Striche in der richtigen Reihenfolge nach.':'Schreib das Zeichen ohne Vorlage. Mit dem Pencil oder dem Finger.'}</div></div><div class="pad" style="width:${s}px;height:${s}px">${gridSvg(s)}<div id="hw" style="position:relative"></div></div></div>`;
  let miss=0, shown=false;
  const end=()=>{ const ok=outline||(!shown&&miss<=3); api.done(ok,`<span class="zh">${esc(c.zh)}</span> ${pyH(c.py)} · ${esc(c.de)}`,miss?miss+' Fehlstrich'+(miss>1?'e':'')+(shown?', Vorlage angesehen':''):shown?'Vorlage angesehen':'Sauber geschrieben.'); };
  const mk=()=>{ $('hw').innerHTML=''; if(!window.HanziWriter||!window.CHARS||!window.CHARS[c.zh]){ $('wm').textContent='Für dieses Zeichen fehlen die Strichdaten.'; api.cont('Weiter'); return; }
    hw=HanziWriter.create('hw',c.zh,{width:s,height:s,padding:Math.round(s*.06),showCharacter:false,showOutline:outline,strokeColor:'#14142B',outlineColor:'#DDE0EC',drawingColor:'#14142B',drawingWidth:Math.max(14,Math.round(s/26)),highlightColor:'#16C784',charDataLoader:(ch,ok,er)=>{ const d=window.CHARS[ch]; d?ok(d):er(new Error('keine Daten')); }});
    hw.quiz({leniency:1.4,showHintAfterMisses:outline?1:3,onMistake:()=>{ miss++; $('wm').textContent=miss+' Fehlstrich'+(miss>1?'e':''); },onComplete:()=>setTimeout(()=>{ if(R&&R.items[R.i]===it) end(); },350)}); };
  mk(); $('wsnd').onclick=()=>Snd.word(c.zh); $('anim').onclick=()=>{ if(!hw) return; shown=true; try{ hw.cancelQuiz(); }catch(e){} hw.animateCharacter({onComplete:()=>setTimeout(mk,300)}); };
  Snd.later(300,()=>Snd.word(c.zh)); it._auto=ok=>{ if(!ok) miss=9; end(); }; };
const ytUrl=v=>`https://www.youtube-nocookie.com/embed/${v.id}?playsinline=1&rel=0&modestbranding=1${v.start?'&start='+v.start:''}${v.end?'&end='+v.end:''}`;
const videoHTML=v=>navigator.onLine===false?`<div class="tip">Du bist gerade offline. Videos laufen nur mit Internet.</div>`:`<div class="video"><iframe src="${ytUrl(v)}" title="${esc(v.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><div class="note">Eingebettet von ${esc(v.src)} · läuft nur online · Untertitel im Player über „CC“</div>`;
const phrasesHTML=v=>v.ph.map((e,i)=>`<button class="exr" data-e="${i}"><span class="spk sm" style="pointer-events:none">${SPK}</span><span><span class="z">${esc(e[0])}</span><br><span class="p">${pyH(e[1])}</span><br><span class="d">${esc(e[2])}</span></span></button>`).join('');
RI.vprep=(it,el)=>{ const v=it.v; el.innerHTML=head('Video · Vorbereiten',esc(v.title))+`<div class="tip"><p style="margin:0 0 10px">${v.ph.length?'Gleich siehst du ein echtes Video. Achte auf diese Sätze:':'Gleich siehst du ein echtes Video. Du musst nicht alles verstehen.'}</p>${phrasesHTML(v)}</div>`;
  el.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>Snd.say(v.ph[+b.dataset.e][0],b.querySelector('.spk'))); api.cont('Zum Video'); it._auto=()=>next(); };
RI.vwatch=(it,el)=>{ const v=it.v; el.innerHTML=head('Video · Ansehen',esc(v.title))+videoHTML(v); api.cont(navigator.onLine===false?'Überspringen':'Angesehen'); it._auto=()=>next(); };
RI.vrate=(it,el)=>{ el.innerHTML=head('Video · Verstehen','Wie viel hast du verstanden?')+`<div class="opts x" id="opts">${['Fast alles','Einiges','Wenig'].map((o,i)=>`<button class="opt" data-o="${i}">${o}</button>`).join('')}</div><div class="note">Bei echten Videos ist „Wenig“ am Anfang normal. Entscheidend ist, dass du die geübten Sätze wiedererkennst.</div>`;
  $('opts').querySelectorAll('.opt').forEach(b=>b.onclick=()=>{ $('opts').querySelectorAll('.opt').forEach(x=>x.classList.remove('ok')); b.classList.add('ok'); api.cont('Weiter'); }); it._auto=()=>next(); };

// ---------------------------------------------------------------- Seiten
let VIEW='lernen', BTAB='woerter';
const unitChips=()=>`<div class="chips">${UNITS.map(u=>`<button class="chip${u.id===U.id?' on':''}" data-u="${u.id}">Buch ${u.band} · Einheit ${u.n}</button>`).join('')}</div>`;
const isDone=s=>!!ST.done[U.id+'/'+s.id];
const nextSession=()=>U.sessions.find(s=>!isDone(s))||null;
function vLernen(){ const nx=nextSession(), dn=U.sessions.filter(isDone).length, tot=U.sessions.length;
  const xp=xpToday(), pc=Math.min(100,Math.round(100*xp/XPGOAL)), st=streak(), wr=wrongKeys().length, du=dueKeys().length;
  const les=[...new Set(U.sessions.map(s=>s.les))].map(n=>`<div class="les"><h3>Lektion ${n}</h3><div class="nodes">${U.sessions.filter(s=>s.les===n).map(s=>{ const done=isDone(s), cur=nx&&nx.id===s.id; const miss=s.kind==='text'&&!textOf(s.text);
      return `<button class="node ${done?'done':cur?'cur':'todo'}" data-s="${s.id}">${cur?'<span class="tag">WEITER</span>':''}<span class="ball">${done?IC.check:IC[s.icon]||IC.word}</span><span class="nt">${esc(s.title)}</span><span class="ns zh">${esc(s.sub)}</span>${miss?'<span class="miss">Paket fehlt</span>':''}</button>`; }).join('')}</div></div>`).join('');
  const wd=['Mo','Di','Mi','Do','Fr','Sa','So'], now=new Date(), mon=new Date(now); mon.setDate(now.getDate()-((now.getDay()+6)%7));
  const week=wd.map((n,i)=>{ const d=new Date(mon); d.setDate(mon.getDate()+i); return `<div><i class="${ST.xp[day(d)]?'on':''}"></i>${n}</div>`; }).join('');
  return `<div class="home"><div class="mainc">
    ${unitChips()}
    <div class="hero"><div class="b1"></div><div class="b2"></div><div class="ghost">${esc(U.zh)}</div><div class="ey">Buch ${U.band} · Einheit ${U.n}</div><div class="tt">${esc(U.title)}</div><div class="goal">${esc(U.goal)}</div>
      <div class="row"><div class="bar"><i style="width:${Math.round(100*dn/tot)}%"></i></div><span style="font-weight:700;font-size:14px">${dn} von ${tot} Knoten · je ca. 10 Min.</span><button class="go" id="goNext">${nx?(dn?'Weiterlernen':'Los geht’s'):'Alles geschafft'}</button></div></div>
    <div class="card path">${les}</div></div>
    <div class="side">
      <div class="card rowc"><div class="ring" style="background:conic-gradient(var(--jade) 0 ${pc}%, #E3F8EF ${pc}% 100%)"><div>${pc}%</div></div><div><div style="font-weight:800;font-size:17px">Tagesziel</div><div class="note">${xp} von ${XPGOAL} Punkten</div></div></div>
      <div class="card dark"><div style="display:flex;align-items:baseline;gap:10px"><span style="font-weight:800;font-size:22px">${st} ${st===1?'Tag':'Tage'}</span><span style="font-size:13px;color:#A9ABC7;font-weight:600">Serie</span></div><div class="week">${week}</div></div>
      <div class="card" style="display:flex;flex-direction:column;gap:10px"><div style="font-weight:800;font-size:17px">Für dich</div>
        <button class="fy" style="background:#FFF1EC" data-rv="err"><span class="ic" style="background:var(--coral)">错</span><span><b>Meine Fehler</b><span>${wr?wr+' offen':'keine offen'}</span></span></button>
        <button class="fy" style="background:#E8FAF2" data-rv="mix"><span class="ic" style="background:var(--jade)">复</span><span><b>Wiederholen</b><span>${du?du+' fällig':'nichts fällig'}</span></span></button>
      </div></div></div>`; }
function vUeben(){ const seen=Object.keys(ST.mem).length, wr=wrongKeys().length, du=dueKeys().length, cw=CHALL.filter(c=>ST.mem['c:'+c.zh]).length;
  const tile=(k,bg,ch,t,s,on)=>`<button class="tile2${on?'':' off'}" data-rv="${k}"><span class="ic" style="background:${bg}">${ch}</span><span><b>${t}</b><span>${s}</span></span></button>`;
  return `<div class="page"><div><h1 class="h1">Üben</h1><p class="sub">Alles aus deinen Fehlern und dem, was wieder fällig ist. Ein Lernstand für Wörter, Sätze und Zeichen.</p></div>
    <div class="mixc"><div style="flex:1;min-width:220px"><div style="font-size:13px;font-weight:800;letter-spacing:.12em;opacity:.8">PERSÖNLICHER MIX</div><div style="font-size:26px;font-weight:800;margin-top:4px">Bis zu 12 Aufgaben, das Schwächste zuerst</div><div style="opacity:.85;font-weight:600;margin-top:4px">${seen?`${wr} Fehler offen · ${du} fällig`:'Lern zuerst den ersten Knoten, dann füllt sich dein Mix.'}</div></div><button class="btn" style="background:#fff;color:var(--ink)" data-rv="mix"${seen?'':' disabled'}>Starten</button></div>
    <div class="grid2">${tile('err','var(--coral)','错','Meine Fehler',wr?wr+' offen':'keine offen',wr>0)}${tile('tone','var(--amber)','调','Töne','Töne der gelernten Wörter',seen>0)}${tile('write','var(--jade)','写','Schreiben',cw?cw+' Zeichen gelernt':'noch keine Zeichen gelernt',cw>0)}</div></div>`; }
function vVideos(){ return `<div class="page"><div><h1 class="h1">Videos aus dem echten Leben</h1><p class="sub">Passend zu Einheit ${U.n}. Keine Kindervideos.</p></div>${unitChips()}
  ${U.videos.map((v,i)=>`<div class="card"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px"><span class="chip">${esc(v.lvl)}</span><b style="font-size:17px;flex:1;min-width:200px">${esc(v.title)}</b><button class="btn sm seal" data-v="${i}">Ansehen</button></div><div id="vb${i}"></div>${v.ph.length?`<div class="tip" style="box-shadow:none;padding:0">${phrasesHTML(v)}</div>`:''}</div>`).join('')}</div>`; }
function vBuch(){ const tabs=[['woerter','Wörter'],['grammatik','Satzmuster'],['texte','Texte'],['zeichen','Zeichen'],['paket','Paket']];
  let body='';
  if(BTAB==='woerter') body=[...new Set(UW().map(w=>w.les))].map(n=>`<div class="card"><div class="kind" style="margin-bottom:6px">Lektion ${n}</div><table class="wl">${UW().filter(w=>w.les===n).map(w=>{ const m=memOf(wk(w)), s=m?m.s:0; return `<tr data-w="${esc(w.zh)}"><td class="z">${esc(w.zh)}</td><td class="p">${pyH(w.py)}</td><td>${esc(w.de)}</td><td><span class="lv">${[1,2,3,4,5].map(i=>`<i class="${i<=s?'on':''}"></i>`).join('')}</span></td></tr>`; }).join('')}</table></div>`).join('');
  else if(BTAB==='grammatik') body=Object.values(U.patterns).map((p,pi)=>`<div class="tip"><div class="kind">Satzmuster</div><h3 style="margin:2px 0 8px;font-size:20px">${esc(p.title)}</h3><p style="margin:0 0 10px">${esc(p.text)}</p>${p.ex.map((e,i)=>`<button class="exr" data-x="${pi}:${i}"><span class="spk sm" style="pointer-events:none">${SPK}</span><span><span class="z">${esc(e[0])}</span><br><span class="p">${pyH(e[1])}</span><br><span class="d">${esc(e[2])}</span></span></button>`).join('')}</div>`).join('');
  else if(BTAB==='texte') body=pack()?(pack().texts||[]).map((t,i)=>`<div class="card" data-tx="${i}"><div class="kind">Lektion ${t.les} · ${esc(t.page||'')}</div><h3 style="margin:2px 0 12px;font-size:20px">${esc(t.title)}</h3>${readerHTML(t)}</div>`).join(''):packCard();
  else if(BTAB==='zeichen') body=`<div class="card"><div class="note" style="margin-bottom:12px">Tipp ein Zeichen an, um es zu schreiben.</div><div class="cgrid">${CHU[U.id].map(c=>`<button class="cbox" data-c="${esc(c.zh)}"><b>${esc(c.zh)}</b><span>${pyH(c.py)} · ${esc(c.de)}</span></button>`).join('')}</div></div>`;
  else body=packCard()+`<div class="card"><b>Lernstand</b><p class="note">Der Lernstand liegt nur auf diesem Gerät.</p><button class="btn lite sm" id="reset">Lernstand zurücksetzen</button><p class="note" style="margin-top:14px">Version: ${VERSION}</p></div>`;
  return `<div class="page"><div><h1 class="h1">Nachschlagen</h1><p class="sub">Wörter, Satzmuster, Texte und Zeichen von Einheit ${U.n}.</p></div>${unitChips()}<div class="chips">${tabs.map(t=>`<button class="chip${BTAB===t[0]?' on':''}" data-bt="${t[0]}">${t[1]}</button>`).join('')}</div>${body}</div>`; }
const packCard=()=>`<div class="card"><b>Deine Pakete</b><p class="note">Texte und Aufnahmen aus deinem Buch kommen aus privaten Paketen. Sie bleiben auf diesem Gerät und stehen nicht im Internet.</p>${UNITS.map(u=>{ const p=PACKS[u.id]; return `<div class="exr" style="cursor:default"><span class="chip${p?' on':''}">Einheit ${u.n}</span><span class="d">${p?(p.texts||[]).length+' Texte · '+(p.mediaList||[]).length+' Aufnahmen geladen':'noch nicht importiert'}</span></div>`; }).join('')}<div style="margin-top:12px"><button class="btn seal sm" id="imp2">Paket importieren</button></div></div>`;
function pickPack(after){ const f=$('packFile'); f.value=''; f.onchange=async()=>{ const file=f.files[0]; if(!file) return; toast('Paket wird geladen …'); try{ const m=await importPack(file); const mu=UNITS.find(u=>u.id===m.id); toast(m.count>1?m.count+' Pakete geladen.':'Paket für Einheit '+mu.n+' geladen: '+(m.texts||[]).length+' Texte.'); if(pack()&&after) after(); else if(!R){ if(!(m.count>1)&&m.id!==U.id&&VIEW!=='buch'){ U=mu; ST.unit=U.id; save(); } render(); } }catch(e){ toast(e&&e.message||'Das Paket konnte nicht geladen werden.'); } }; f.click(); }
function render(){ Snd.stop(); const v=$('view'); document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('on',b.dataset.v===VIEW));
  const n=wrongKeys().length+dueKeys().length; const d=$('ubDot'); d.hidden=!n; d.textContent=n>99?'99+':n;
  v.innerHTML=VIEW==='lernen'?vLernen():VIEW==='ueben'?vUeben():VIEW==='videos'?vVideos():vBuch(); v.scrollTop=0;
  if($('goNext')) $('goNext').onclick=()=>{ const s=nextSession(); if(s) startSession(s); };
  v.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{ U=UNITS.find(u=>u.id===b.dataset.u)||U; ST.unit=U.id; save(); render(); });
  v.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>startSession(U.sessions.find(s=>s.id===b.dataset.s)));
  v.querySelectorAll('[data-rv]').forEach(b=>b.onclick=()=>{ const s=reviewSession(b.dataset.rv); if(s) startSession(s); else toast(b.dataset.rv==='err'?'Keine offenen Fehler. 很好！':'Dafür gibt es noch nichts zu üben.'); });
  v.querySelectorAll('[data-bt]').forEach(b=>b.onclick=()=>{ BTAB=b.dataset.bt; render(); });
  v.querySelectorAll('[data-w]').forEach(r=>r.onclick=()=>Snd.word(r.dataset.w));
  v.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{ const [pi,i]=b.dataset.x.split(':').map(Number); Snd.say(Object.values(U.patterns)[pi].ex[i][0],b.querySelector('.spk')); });
  v.querySelectorAll('[data-tx]').forEach(c=>readerBind(c,pack().texts[+c.dataset.tx]));
  v.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>startSession({id:'one',kind:'review',review:true,title:'Schreiben',items:[{t:'write',c:CHALL.find(c=>c.zh===b.dataset.c),outline:true,keys:['c:'+b.dataset.c]}]}));
  v.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.v; $('vb'+i).innerHTML=videoHTML(U.videos[i])+'<div style="height:12px"></div>'; b.hidden=true; });
  v.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{ const card=b.closest('.card'), vi=[...v.querySelectorAll('.card')].indexOf(card); const vv=U.videos[vi]; if(vv) Snd.say(vv.ph[+b.dataset.e][0],b.querySelector('.spk')); });
  if($('imp2')) $('imp2').onclick=()=>pickPack();
  if($('reset')) $('reset').onclick=()=>{ if(confirm('Wirklich den ganzen Lernstand löschen? Das lässt sich nicht rückgängig machen.')){ ST={done:{},mem:{},xp:{},opt:ST.opt,v:2,unit:U.id}; save(); render(); toast('Lernstand zurückgesetzt.'); } }; }

// ---------------------------------------------------------------- Start
document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>{ VIEW=b.dataset.v; render(); });
$('rx').onclick=()=>{ if(!R) return; if(R.i>0&&R.i<R.items.length&&!confirm('Die Sitzung abbrechen? Der Fortschritt dieser Sitzung geht verloren.')) return; closeRun(); };
$('me').onclick=()=>{ VIEW='buch'; BTAB='paket'; render(); };
window.addEventListener('error',e=>{ try{ localStorage.setItem('hanzi2-err',String(e.message)+' @'+(e.filename||'').split('/').pop()+':'+e.lineno); }catch(x){} });
window.__hz={ audio:A, snd:Snd, files:wordFiles, cur:()=>R&&R.items[R.i], run:()=>R, auto:ok=>{ const it=R&&R.items[R.i]; if(it&&it._auto) it._auto(ok!==false); }, next, st:()=>ST, start:id=>startSession(U.sessions.find(s=>s.id===id)), unit:id=>{ U=UNITS.find(u=>u.id===id)||U; ST.unit=U.id; save(); render(); }, cur_unit:()=>U.id, pack, importPack, render };
// Selbst aktualisieren: Safari hält die Seite am Home-Bildschirm fest. Nie mitten in einer Sitzung.
async function selfUpdate(){ try{ if(R||navigator.onLine===false||!/^http/.test(location.protocol)) return; const r=await fetch('version.txt?t='+Date.now(),{cache:'no-store'}); if(!r.ok) return; const v=(await r.text()).trim();
  if(!/^\d+$/.test(v)||+v<=+VERSION.match(/\d+$/)[0]||sessionStorage.getItem('hanzi2-upd')===v) return; sessionStorage.setItem('hanzi2-upd',v);
  await fetch(location.pathname,{cache:'reload'}); if(!R) location.replace(location.pathname+'?v='+v); }catch(e){} }
selfUpdate(); document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') selfUpdate(); });
loadPacks().then(render);
})();
