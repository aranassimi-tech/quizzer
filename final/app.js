'use strict';
const URL_='https://gjnwnswgimbmejyrzthx.supabase.co',NYCKEL='sb_publishable_gcLZIHFu3FPGOnCFV9VGgg_7fP64y8j';
const LOKAL=location.port=='8123',$=(s,e=document)=>e.querySelector(s),E=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FARG=[['#ffd52e','#2a1f00'],['#5cc8e8','#06222d'],['#ff7f50','#2a0d00'],['#f7a8d0','#3a0a22'],['#a6e07a','#12290a'],['#c9b3ff','#1d0f42'],['#ffffff','#1d0f16'],['#e0b07a','#2c1700']],col=i=>`--c:${FARG[i%8][0]};--k:${FARG[i%8][1]}`,ABC='ABCDEFGH';
const minne={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const TD=d=>d<0?'−'+-d:d?'+'+d:'0';
const poang=n=>n+' poäng',app=$('#app');
let D=null,skev=0,roll='',KOD='',HN=null,TOK=null,felr=0,sb=null;
const sb_=()=>sb||(sb=window.supabase.createClient(LOKAL?location.origin:URL_,NYCKEL,{auth:{persistSession:false,autoRefreshToken:false}}));

// Prata med databasen. Äldre svar än det vi redan har kastas.
async function rpc(f,o){const c=new AbortController(),t=setTimeout(()=>c.abort(),7000);try{const r=await fetch((LOKAL?'':URL_+'/rest/v1')+'/rpc/'+f,{method:'POST',signal:c.signal,headers:{'content-type':'application/json',apikey:NYCKEL},body:JSON.stringify(o)});if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(t)}}
let rtt=1e9;
function ta(d,t0){if(d&&d.now){const n=Date.now(),l=n-t0;if(l<=rtt+30){rtt=Math.min(rtt,l);skev=d.now-(t0+l/2)}}
 felr=0;$('#nat').hidden=true;if(d.fel=='saknas'||d.fel=='nyckel')return slut(d.fel);if(D&&d.rev<D.rev)return d;D=d;rita();matt();return d}
// Mätläge med ?mat i adressen: tid från värdens tryck till att den här skärmen visar frågan
let mk='';const MAT=/mat/.test(location.search);function matt(){if(!MAT)return;const k=D.q+':'+D.s+':'+D.ends;if(D.s==1&&D.ends&&k!=mk&&mk)document.title='Fördröjning '+Math.round(Date.now()+skev-(D.ends-(D.t+1)*1000))+' ms, svarstid '+Math.round(rtt)+' ms, direktkanal '+(kanal?'på':'av');mk=k}
let hamtar=false,igen=false;
async function hamta(){if(hamtar){igen=true;return}hamtar=true;const t0=Date.now();try{ta(await rpc('hamta',{p_code:KOD,p_tok:roll=='spel'?TOK:null,p_host:roll=='styr'?HN:null}),t0)}catch{if(++felr>1)$('#nat').hidden=false}hamtar=false;if(igen){igen=false;hamta()}}
async function gor(f,o){const t0=Date.now();for(let n=0;n<3;n++)try{return ta(await rpc(f,{p_code:KOD,...o}),t0)}catch{$('#nat').hidden=false;await new Promise(r=>setTimeout(r,500*(n+1)))}return null}
let kanal=false;
function koppla(){try{sb_().channel('spel:'+KOD).on('broadcast',{event:'ny'},m=>{if(!D||!(m.payload?.r<=D.rev))hamta()}).subscribe(s=>{kanal=s=='SUBSCRIBED';if(kanal)hamta()})}catch{}
 const p=()=>{if(!document.hidden)hamta();setTimeout(p,felr?1500:kanal?5000:1500)};setTimeout(p,1500);
 addEventListener('visibilitychange',()=>document.hidden||hamta());addEventListener('online',hamta);hamta()}
const kvar=()=>D?.ends?Math.max(0,D.ends-(Date.now()+skev)):0;
function vaken(){let l;const f=async()=>{try{if(!document.hidden)l=await navigator.wakeLock?.request('screen')}catch{}};f();addEventListener('visibilitychange',f)}
function slut(f){app.innerHTML=`<div class="m"><div class="mitt"><h1>${f=='nyckel'?'Länken stämmer inte':'Spelet hittades inte'}</h1><p class="s">${f=='nyckel'?'Be om en ny värdlänk.':'Skanna koden på teven en gång till.'}</p></div></div>`}

// Bygg bara om skärmen när något har ändrats, så att fält behåller fokus
let sist='';const satt=(k,h,f)=>{if(k===sist)return false;sist=k;app.innerHTML=h;f&&f();return true};
const rita=()=>roll=='tv'?tv():roll=='styr'?styr():spel();

/* ---------- Spelare ---------- */
let bet=null,svar=null,fk='',spT,redi=false,skickas=false;
const topp=()=>{const t=D.teams[D.me];return`<div class="topp"><span class="lp">${E(t.n)}</span><span class="pp">${poang(t.p??0)}</span></div>`};
function spel(){const me=D.me;if(D.v=='lobby'||me==null)return lobbyM();
 const k=D.q+':'+D.s,m=D.mitt||{};if(k!=fk){fk=k;redi=false;bet=m.bet??D.gl;svar=m.ans??''}
 const st=col(me);
 if(D.v=='end')return satt('end'+D.rs+JSON.stringify(D.teams.map(t=>t.p)),`<div class="m" style="${st}">${topp()}<div class="mitt"><p class="s">${D.rs>=D.teams.length?'Slutresultat':'Titta på teven!'}</p>${D.rs>=D.teams.length?`<div class="stor">Plats ${1+D.teams.filter(t=>t.p>D.teams[me].p).length}</div><p>${poang(D.teams[me].p)}</p>`:'<div class="stor">Nu avslöjas vinnaren</div>'}</div></div>`);
 if(D.s==0){const l=m.bl&&!redi;return satt('b'+k+l+D.max+D.teams[me].p,l?`<div class="m" style="${st}">${topp()}<div class="mitt las"><p class="s">Ni satsar på ${E(D.ti)}</p><div class="stor" style="font-size:110px">${m.bet}</div><p>Insatsen är låst</p></div><div class="ner"><button class="kn t" data-a="andra">Ändra</button></div></div>`:
  `<div class="m" style="${st}">${topp()}<div><p class="s">Ämne</p><h1>${E(D.ti)}</h1></div><p>Hur mycket vill ni satsa?</p><div class="ins"><button data-b="-1" aria-label="Minska">−</button><output aria-live="polite">${bet}</output><button data-b="1" aria-label="Öka">+</button></div><div class="snab"><button data-bs="${D.gl}">Minst</button><button data-bs="${Math.max(D.gl,Math.round(D.max/2))}">Hälften</button><button data-bs="${D.max}">${D.tk&&D.max>=D.tk?'Max':'Allt'}</button></div><p class="s" style="text-align:center">Minst ${D.gl}, högst ${D.max}</p><div class="ner"><button class="kn" data-a="lasb">Lås insatsen</button></div></div>`)}
 if(D.s==1){const ute=D.ends&&!kvar(),l=(m.al&&!redi)||ute;return satt('s'+k+l+ute+(l?m.ans:''),l?`<div class="m" style="${st}">${topp()}<div class="mitt las"><p class="s">Ert svar</p><div class="stor">${E(svarText(ute?svar||m.ans:m.ans))||'Inget svar'}</div><p>${ute?'Tiden är ute':'Svaret är låst'}</p></div>${ute?'':'<div class="ner"><button class="kn t" data-a="andra">Ändra</button></div>'}</div>`:
  `<div class="m" style="${st}">${topp()}${D.ends?'<div class="topp"><div class="tidm" style="flex:1"><b></b></div><span class="tidt"></span></div>':''}<h1 style="font-size:26px">${E(D.fr)}</h1><div id="falt"></div><p class="fel" aria-live="polite"></p><div class="ner"><p class="s" style="text-align:center">Ni har satsat ${poang(m.bet??D.gl)}</p><button class="kn" data-a="lass">Lås svaret</button></div></div>`,falt)}
 const t=D.teams[me];if(D.s==2)return satt('v'+k,`<div class="m" style="${st}">${topp()}<div class="mitt"><p class="s">Ert svar</p><div class="stor">${E(svarText(t.ans))||'Inget svar'}</div><p>Titta på teven!</p></div></div>`);
 satt('r'+k+t.ok+t.d+t.p,`<div class="m" style="${st}">${topp()}<div class="mitt las"><div class="stor" style="font-size:96px;color:${t.ok?'#a6e07a':'#ff9d7a'}">${TD(t.d)}</div><h1>${t.ok?'Rätt!':'Fel den här gången'}</h1><p class="s">Rätt svar: ${E(facit())}</p></div></div>`)}
const svarText=a=>D.k=='ordning'?String(a||'').split('').filter(c=>/[A-H]/.test(c)).join(', '):a||'',facit=()=>D.k=='ordning'?svarText(D.a):D.a;
function falt(){const f=$('#falt');if(!f)return;if(D.k=='text'){f.innerHTML=`<input class="sv" aria-label="Ert svar" placeholder="Skriv ert svar" maxlength="80" autocomplete="off" autocapitalize="sentences" enterkeyhint="done">`;const i=$('input',f);i.value=svar;i.oninput=()=>{svar=i.value;$('.fel').textContent='';utkast()};i.onkeydown=e=>{if(e.key=='Enter')las_()};return}
 if(D.k=='val'){f.innerHTML=`<div class="alt">${D.o.map((o,n)=>`<button data-v="${n}" aria-pressed="${o==svar}" class="${o==svar?'v':''}"><i>${ABC[n]}</i>${E(o)}</button>`).join('')}</div>`;return}
 const v=svar.split('').filter(c=>/[A-H]/.test(c));f.innerHTML=`<p class="s" style="margin-bottom:10px">Tryck på händelserna i rätt ordning. Tryck igen för att ta bort.</p><div class="alt">${D.o.map((o,n)=>{const p=v.indexOf(ABC[n]);return`<button data-o="${ABC[n]}" class="${p<0?'':'v'}"><i>${p<0?'':p+1}</i>${E(o)}</button>`}).join('')}</div>`}
function utkast(){clearTimeout(spT);spT=setTimeout(()=>{if(D.s==1&&!skickas)rpc('skicka',{p_code:KOD,p_tok:TOK,p_q:D.q,p_bet:null,p_ans:svar,p_lock:false}).catch(()=>{})},350)}
async function las_(){if(skickas)return;if(!svar.trim()||(D.k=='ordning'&&svarText(svar).split(', ').length<D.o.length)){$('.fel').textContent=D.k=='ordning'?'Välj plats för alla först.':'Fyll i ett svar först.';return}clearTimeout(spT);skickas=true;redi=false;const d=await gor('skicka',{p_tok:TOK,p_q:D.q,p_bet:null,p_ans:svar,p_lock:true});skickas=false;if(!d&&$('.fel'))$('.fel').textContent='Svaret kom inte fram. Försök igen.'}
function lobbyM(){const me=D.me;if(me!=null)return satt('l'+JSON.stringify(D.teams.map(t=>t.n)),`<div class="m" style="${col(me)}"><div class="mitt las"><p class="s">Ni är med!</p><div class="lp stor" style="padding:16px 28px">${E(D.teams[me].n)}</div><p>Vänta på att quizet startar.<br>Håll den här sidan öppen.</p></div><div class="ner"><button class="kn t" data-a="byt">Byt lag</button></div></div>`);
 satt('v'+JSON.stringify(D.teams.map(t=>[t.n,t.upp])),`<div class="m"><div><p class="s">${E(D.title)}</p><h1>Vilket lag är ni?</h1></div><div class="lagv">${D.teams.map((t,i)=>`<button class="kn" style="${col(i)}" data-l="${i}" ${t.upp?'disabled':''}><span>${E(t.n)}</span>${t.upp?'<small>Upptaget</small>':''}</button>`).join('')}</div><p class="fel" aria-live="polite"></p><p class="s">En mobil per lag räcker. Är ert lag upptaget kan värden släppa det.</p></div>`)}
setInterval(()=>{if(!D)return;if(roll=='spel'&&D.v=='q'&&D.s==1&&D.ends){const k=kvar(),b=$('.tidm b');if(b){b.style.transform=`scaleX(${Math.min(1,k/1000/Math.max(D.t,1))})`;$('.tidt').textContent=Math.ceil(Math.min(k/1000,Math.max(D.t,k/1000-1)))+' s'}if(!k)rita();if(k&&k<300&&!D.mitt?.al&&svar){clearTimeout(spT);if(!skickas)utkastNu()}}if(roll=='tv')klocka();if(roll=='styr'&&$('#kv'))$('#kv').textContent=D.ends?(kvar()?Math.ceil(kvar()/1000)+' s kvar':'Tiden är ute'):''},100);
let nuK='';function utkastNu(){const k=D.q+svar;if(k==nuK)return;nuK=k;rpc('skicka',{p_code:KOD,p_tok:TOK,p_q:D.q,p_bet:null,p_ans:svar,p_lock:false}).catch(()=>{})}

/* ---------- Fjärrkontroll ---------- */
let red=false,arm=0;
const nasta=()=>D.v=='lobby'?'Starta':D.v=='end'?(D.rs<D.teams.length?(D.rs==D.teams.length-1?'Visa vinnaren':`Visa plats ${D.teams.length-D.rs}`):'Klart'):D.s==0?`Visa frågan${D.t?`, ${D.t} s`:''}`:D.s==1?'Visa lagens svar':D.s==2?'Visa rätt svar':D.q+1<D.n?'Nästa ämne':'Till resultatet';
const vid=()=>[D.v,D.q,D.s,D.rs].join(':');
function styr(){if(red)return;const q=D.v=='q',kl=q?D.teams.filter(t=>D.s==0?t.bl:t.al).length:D.teams.filter(t=>t.upp).length,N_=D.teams.length,sida=location.origin+location.pathname;
 let mi='';if(D.v=='lobby')mi=`<div><h1>${E(D.title)}</h1><p class="s">${kl} av ${N_} lag är med</p></div><div class="ruta"><p>Skriv lagens namn och poäng från quizet hittills.</p></div><div class="lagv">${D.teams.map((t,i)=>`<div class="rad" style="${col(i)}"><input data-n="${i}" value="${E(t.n)}" maxlength="24" aria-label="Namn på lag ${i+1}"><input class="p" data-p="${i}" value="${t.start}" inputmode="numeric" aria-label="Poäng"><button data-sl="${i}" ${t.upp?'':'disabled'} aria-label="Släpp ${E(t.n)}">${t.upp?'Släpp':'Ledig'}</button></div>`).join('')}</div><div class="par"><button class="lit" data-a="laggtill" ${N_>=8?'disabled':''}>Fler lag</button><button class="lit" data-a="tabort" ${N_<=2?'disabled':''}>Färre lag</button></div>`;
 else if(q)mi=`<div><p class="s">Fråga ${D.q+1} av ${D.n}, ${E(D.ti)}</p><h1 style="font-size:23px">${E(D.fr)}</h1></div><div class="ruta"><p><b>Rätt svar:</b> ${E(facit())}</p>${D.d?`<p class="s">${E(D.d)}</p>`:''}</div>${D.s==1?`<div class="topp"><b id="kv"></b><button class="lit" data-a="tid">+15 s</button></div>`:''}<p class="s">${D.s<2?`${kl} av ${N_} lag klara`:'Ändra rätt eller fel om det behövs'}</p><div class="lagv">${D.teams.map((t,i)=>`<div class="rad" style="${col(i)}"><div><b>${E(t.n)}</b><small>${D.s==0?(t.bl?`Satsar ${t.bet}`:'Väljer insats'):`${E(svarText(t.ans))||'Inget svar'}${D.s==1&&!t.al?' (skriver)':''}, satsar ${t.bet}`}</small></div>${D.s>=1?`<button class="ja" data-d="${i}" data-ok="1" aria-pressed="${!!t.ok}">Rätt</button><button class="nej" data-d="${i}" data-ok="0" aria-pressed="${!t.ok}">Fel</button>`:`<span></span><b>${t.p} p</b>`}</div>`).join('')}</div>`;
 else mi=`<div><h1>Resultat</h1><p class="s">Teven visar ett lag i taget, sista plats först.</p></div><div class="lagv">${D.teams.map((t,i)=>({...t,i})).sort((a,b)=>b.p-a.p).map((t,n)=>`<div class="rad" style="${col(t.i)}"><b>${n+1}. ${E(t.n)}</b><span></span><b>${t.p} p</b></div>`).join('')}</div>`;
 const bort=q||D.v=='end'?`<div class="lagv">${D.teams.map((t,i)=>t.upp?`<button class="lit" data-sl="${i}">Släpp ${E(t.n)}</button>`:'').join('')}</div><p class="s">Släpp ett lag om de behöver byta mobil.</p>`:'';
 const op=$('details')?.open,y=scrollY;if(satt(JSON.stringify([vid(),D.rev,D.teams]),`<div class="m">${mi}<details ${op?'open':''}><summary>Teven och mer</summary><p class="s">Öppna den här adressen på datorn vid teven:</p><p><b>${E(sida.replace(/^https?:\/\//,''))}#tv=${E(D.code)}</b></p><button class="lit" data-a="kopiera">Kopiera tevens adress</button>${bort}<button class="lit" data-a="om">Börja om från början</button></details><div class="fast"><button class="kn t" data-a="bak" ${D.v=='lobby'?'disabled':''}>Tillbaka</button><button class="kn" data-a="fram" ${D.v=='end'&&D.rs>=N_?'disabled':''}>${nasta()}</button></div></div>`))scrollTo(0,y)}
const lagU=()=>D.teams.map((t,i)=>({n:$(`[data-n="${i}"]`)?.value??t.n,p:parseInt($(`[data-p="${i}"]`)?.value??t.start)||0}));
const S_=(a,d={})=>gor('styr',{p_host:HN,p_act:a,p_data:d});

/* ---------- Teve ---------- */
let ac,ljud=false,forra={};
const pip=(f,t=.12,d=0,typ='triangle',v=.16,til)=>{if(!ljud||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+d;o.type=typ;o.frequency.setValueAtTime(f,n);if(til)o.frequency.exponentialRampToValueAtTime(til,n+t);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.01);g.gain.exponentialRampToValueAtTime(.0008,n+t);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+t+.03)};
const LJ={klar(){pip(660,.12);pip(990,.2,.09)},amne(){[392,523,659,784].forEach((f,i)=>pip(f,.3,i*.09,'triangle',.18))},fraga(){pip(180,.5,0,'sawtooth',.1,520)},svar(i){pip(300+i*60,.14,i*.28,'square',.07)},facit(r){for(let i=0;i<16;i++)pip(110+i*4,.07,i*.04,'square',.05);(r?[523,659,784,1047]:[330,311,294,262]).forEach((f,i)=>pip(f,.45,.7+i*.1,r?'triangle':'sawtooth',r?.2:.09))},tick(n){pip(n<=3?1200:880,.06,0,'square',.09)},ute(){pip(220,.7,0,'sawtooth',.14,90)},plats(){for(let i=0;i<14;i++)pip(120,.06,i*.05,'square',.05);[523,784].forEach((f,i)=>pip(f,.4,.75+i*.12))},vinst(){for(let i=0;i<24;i++)pip(110+i*5,.06,i*.045,'square',.05);[523,523,523,659,784,659,784,1047].forEach((f,i)=>pip(f,.42,1.1+i*.15,'triangle',.22))}};
const PAKET='<svg viewBox="0 0 24 24" style="S"><path d="M2 8h9v4H2zM13 8h9v4h-9zM3 13.500h8V22H3zM13 13.500h8V22h-8zM12 7C9 7 6 6 6.500 3.500 7 1.500 10.500 2 12 5.500 13.500 2 17 1.500 17.500 3.500 18 6 15 7 12 7z"/></svg>';
const DEK='<div class="dek">'+[[4,12],[22,4],[41,14],[62,3],[80,13],[93,38],[88,68],[70,80],[48,72],[27,82],[6,66],[13,38],[33,42],[74,42]].map(([x,y],i)=>PAKET.replace('S',`left:${x}%;top:${y}%;animation-delay:-${i*1.3}s`)).join('')+'</div>';
const bar=()=>`<div class="bar">${D.teams.map((t,i)=>{const e=D.v=='lobby'?(t.upp?'Med':''):D.v=='q'?(D.s==0?(t.bl?'Klar':''):D.s==1?(t.al?'Klar':''):''):'';return`<div style="${col(i)}" class="${t.upp||D.v=='end'?'':'bort'}"><span>${E(t.n)}</span>${e?`<em>${e}</em>`:''}</div>`}).join('')}</div>`;
const alt=r=>D.o.length?`<div class="op">${D.o.map((o,n)=>`<div class="in ${r&&D.k=='val'?(o==D.a?'ratt':'fe'):''}" style="--i:${n+2}"><i>${ABC[n]}</i>${E(o)}</div>`).join('')}</div>`:'';
const lng=t=>{t=String(t||'');const o=Math.max(...t.split(/[\s-]+/).map(x=>x.length));return o>13?' class="xl"':o>9||t.length>14?' class="lng"':''};
const ordn=r=>`<div class="od">${(r?svarText(D.a).split(', '):ABC.slice(0,D.o.length).split('')).map((c,n)=>`<div class="${r?'ratt in':''}" style="--i:${n*2}"><i>${c}</i>${E(D.o[ABC.indexOf(c)])}</div>`).join('')}</div>`;
function tv(){document.body.style.setProperty('--bg',D.bg);if(!ljud&&!tv.ok)return satt('start',`<div class="start" style="--bg:${E(D.bg)}"><h1>${E(D.title)}</h1><p>Tryck en gång så att ljudet fungerar och teven fyller skärmen.</p><button class="kn" data-a="starta">Starta teven</button></div>`);
 const v=vid(),spr=location.origin+location.pathname+'#'+D.code;let h='',hd=`<div class="hd"><b>${E(D.title)}${D.sub?': '+E(D.sub):''}</b>${D.v=='q'?`<span>${D.q+1} av ${D.n}</span>`:''}</div>`;
 if(D.v=='lobby'){const q=qrcode(0,'M');q.addData(spr);q.make();h=`<div class="sc"><div class="lob"><div class="qr in">${q.createSvgTag({scalable:true,margin:0,cellSize:4})}</div><div class="in" style="--i:1"><h1>Skanna och välj lag</h1><p>${E(D.intro)}</p><p class="kod">${E(spr.replace(/^https?:\/\//,''))}</p></div></div></div>`}
 else if(D.v=='end'){const T=D.teams.map((t,i)=>({...t,i})).sort((a,b)=>b.p-a.p),N_=T.length,vis=n=>N_-n<=D.rs;h=`<div class="sc">${D.rs>=N_?konf():''}<div class="pal">${T.map((t,n)=>{const pl=1+T.filter(x=>x.p>t.p).length;return`<div class="${vis(n)?'':'dold'} ${n?'':'ett'} ${N_-n==D.rs?'ny':''}" style="${vis(n)?col(t.i):''}"><span>${vis(n)?pl:n+1}</span><span>${vis(n)?E(t.n):'?'}</span><span>${vis(n)?poang(t.p):''}</span></div>`}).join('')}</div></div>`}
 else if(D.s==0)h=`<div class="sc"><p class="in" style="font-size:calc(var(--u)*2.8)">Ämnet är</p><h1 class="in" style="--i:2${D.ti.length>10?';font-size:calc(var(--u)*10)':''}">${E(D.ti)}</h1><p class="in" style="--i:5">${D.tk?`Satsa mellan ${D.gl} och ${D.tk} poäng`:'Ni får satsa allt ni har!'}</p></div>`;
 else if(D.s==1)h=`<div class="kl" hidden><b></b></div><div class="sc"><h2 class="in ${D.o.length>4?'l':''}">${E(D.fr)}</h2>${alt()}</div>`;
 else h=`<div class="sc"><h2 class="${D.s==3||D.o.length?'l':''}">${E(D.fr)}</h2>${D.k=='ordning'?ordn(D.s==3):''}${D.s==3?`${D.k=='ordning'?'':`<div class="fac in">${E(facit())}</div>`}${D.d?`<p class="in" style="--i:2">${E(D.d)}</p>`:''}`:''}<div class="ko">${D.teams.map((t,i)=>`<div class="${D.s==2?'vand':t.ok?'r':'f_'}" style="${col(i)};--i:${i}"><small>${E(t.n)}</small><b${lng(svarText(t.ans))}>${E(svarText(t.ans))||'Inget svar'}</b><s>Satsar ${t.bet}</s>${D.s==3?`<u>${TD(t.d)}</u>`:''}</div>`).join('')}</div></div>${D.s==3&&D.src?`<div class="src">* Källa: ${E(D.src)}</div>`:''}`;
 // Samma scen: byt bara lagraden, så att animationerna inte börjar om
 const sk=v+JSON.stringify([D.title,D.sub,D.intro,D.bg,D.fr,D.v=='q'&&D.s<2?0:D.teams.map(t=>[t.n,t.ans,t.bet,t.ok,t.d,t.p])]);
 const ny=satt('tv'+sk,`<div class="tv" style="--bg:${E(D.bg)}">${DEK}${hd}${h}${bar()}</div>`);if(!ny){const b=bar(),e=$('.bar');if(e._h!=b){const d=document.createElement('div');d.innerHTML=b;const n=d.firstChild;[...n.children].forEach((c,i)=>{const o=e.children[i];if(!o||o.outerHTML!=c.outerHTML)o?o.replaceWith(c.cloneNode(true)):e.append(c.cloneNode(true))});e._h=b}}else $('.bar')._h=bar();
 const kl=D.teams.map(t=>D.v=='lobby'?t.upp:D.s==0?t.bl:t.al);if(forra.v!=undefined){if(forra.v!=v){tk=99;if(D.v=='q')[LJ.amne,LJ.fraga,()=>D.teams.forEach((_,i)=>LJ.svar(i)),()=>LJ.facit(D.teams.some(t=>t.ok))][D.s]();else if(D.v=='end'&&D.rs)D.rs>=D.teams.length?LJ.vinst():LJ.plats()}else if((D.v=='lobby'||D.s<2)&&D.v!='end'&&kl.some((k,i)=>k&&!forra.kl[i]))LJ.klar()}forra={v,kl};klocka()}
const konf=()=>'<div class="konf">'+Array.from({length:70},(_,i)=>`<i style="left:${(i*37)%100}%;background:${FARG[i%6][0]};animation-duration:${3+i%5}s;animation-delay:-${(i*.37)%5}s"></i>`).join('')+'</div>';
let tk=99;function klocka(){const e=$('.kl');if(!e||!D.ends||D.s!=1)return;const n=Math.min(Math.ceil(kvar()/1000),Math.max(D.t,Math.ceil(kvar()/1000)-1)),b=$('b',e);e.hidden=false;if(b.textContent!=n){b.textContent=n;e.classList.toggle('sn',n<=5)}if(n<tk){if(n>0&&n<=5)LJ.tick(n);if(!n&&tk<99)LJ.ute()}tk=n}

/* ---------- Tryck ---------- */
app.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
 if(d.l!=null){const r=await gor('ta_lag',{p_team:+d.l,p_tok:TOK});if(r?.fel=='upptaget'&&$('.fel'))$('.fel').textContent='Någon annan hann före. Välj ett annat lag.';return}
 if(d.b||d.bs){bet=Math.max(D.gl,Math.min(D.max,d.b?bet+ +d.b:+d.bs));$('.ins output').textContent=bet;clearTimeout(spT);spT=setTimeout(()=>{if(D.s==0&&!skickas)rpc('skicka',{p_code:KOD,p_tok:TOK,p_q:D.q,p_bet:bet,p_ans:null,p_lock:false}).catch(()=>{})},300);return}
 if(d.v!=null&&roll=='spel'){svar=D.o[+d.v];$('.fel').textContent='';falt();utkast();return}
 if(d.o){const v=svar.split('').filter(c=>/[A-H]/.test(c));svar=(v.includes(d.o)?v.filter(c=>c!=d.o):[...v,d.o]).join('');$('.fel').textContent='';falt();utkast();return}
 if(d.d!=null)return S_('dom',{lag:+d.d,ok:d.ok=='1'});
 if(d.sl!=null)return S_('slapp',{lag:+d.sl});
 const a=d.a;if(a=='andra'){redi=true;sist='';rita()}
 else if(a=='lasb'){if(skickas)return;clearTimeout(spT);skickas=true;redi=false;await gor('skicka',{p_tok:TOK,p_q:D.q,p_bet:bet,p_ans:null,p_lock:true});skickas=false}
 else if(a=='lass')las_();
 else if(a=='byt')gor('ta_lag',{p_team:null,p_tok:TOK});
 else if(a=='fram'||a=='bak'){if(skickas)return;skickas=true;b.disabled=true;if(D.v=='lobby'&&a=='fram'){red=false;await S_('lag',{lag:lagU()})}await S_(a,{vid:vid()});skickas=false;if(b.isConnected)b.disabled=false;scrollTo(0,0)}
 else if(a=='tid')S_('tid');
 else if(a=='laggtill'){red=false;const l=lagU();S_('lag',{lag:[...l,{n:'Lag '+(l.length+1),p:0}]})}
 else if(a=='tabort'){red=false;S_('lag',{lag:lagU().slice(0,-1)})}
 else if(a=='om'){if(Date.now()-arm<4000){arm=0;S_('om')}else{arm=Date.now();b.textContent='Säker? Alla svar tas bort. Tryck igen'}}
 else if(a=='kopiera'){try{await navigator.clipboard.writeText(location.origin+location.pathname+'#tv='+D.code);b.textContent='Kopierad'}catch{b.textContent='Skriv av adressen ovanför'}}
 else if(a=='starta'){ljud=tv.ok=true;try{ac=new(window.AudioContext||webkitAudioContext)();ac.resume()}catch{}try{document.documentElement.requestFullscreen?.().catch(()=>{})}catch{}forra={};sist='';vaken();rita()}
 else if(a=='ga'){const k=$('#kod').value.trim().toUpperCase();if(/^[A-Z0-9]{3,8}$/.test(k)){location.hash=k}else $('.fel').textContent='Koden står på teven.'}});
app.addEventListener('focusin',e=>{if(e.target.matches('.rad input'))red=true});
app.addEventListener('focusout',e=>{if(e.target.matches('.rad input'))setTimeout(()=>{if(!red||document.activeElement?.matches?.('.rad input'))return;red=false;S_('lag',{lag:lagU()})},60)});

function borja(){const h=decodeURIComponent(location.hash.slice(1));let m;if(m=h.match(/^tv=([a-z0-9]+)$/i)){roll='tv';KOD=m[1]}else if(m=h.match(/^styr=([a-z0-9]+)\.(.+)$/i)){roll='styr';KOD=m[1];HN=m[2]}else if(m=h.match(/^[a-z0-9]{3,8}$/i)){roll='spel';KOD=m[0]}
 else{app.innerHTML='<div class="m"><div class="mitt" style="align-items:stretch"><h1>Quizzer</h1><p>Skriv koden som står på teven.</p><input class="sv" id="kod" aria-label="Kod" maxlength="8" autocapitalize="characters" autocomplete="off" style="text-align:center"><p class="fel" aria-live="polite"></p><button class="kn" data-a="ga">Gå med</button></div></div>';return}
 KOD=KOD.toUpperCase();document.title=roll=='styr'?'Quizzer, styr':roll=='tv'?'Quizzer, teve':'Quizzer';
 if(roll=='spel'){TOK=minne.get('quizzer-tok');if(!TOK){TOK=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');minne.set('quizzer-tok',TOK)}}
 if(roll!='tv')vaken();koppla()}
addEventListener('hashchange',()=>location.reload());borja();
