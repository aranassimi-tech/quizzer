'use strict';
// Gemensam grund: kontakt med databasen, inloggning och filer
const DB_URL='https://gjnwnswgimbmejyrzthx.supabase.co',DB_NYCKEL='sb_publishable_gcLZIHFu3FPGOnCFV9VGgg_7fP64y8j',PROV=location.hostname=='localhost'&&location.port=='8124';
const API=(()=>{const sb=window.supabase.createClient(PROV?location.origin:DB_URL,DB_NYCKEL,{auth:{storageKey:'quizzer-inlogg',detectSessionInUrl:true,...(window.SPELARE?{persistSession:false,autoRefreshToken:false}:{})}}),url={};
 const ok=r=>{if(r.error)throw r.error;return r.data},q=()=>sb.from('quiz');
 const A={sb,
  rpc:async(f,o)=>ok(await sb.rpc(f,o)),
  vem:async()=>(await sb.auth.getSession()).data.session?.user||null,
  konto:async id=>ok(await sb.from('konton').select('admin,sparrad').eq('id',id).maybeSingle()),
  lista:async bort=>ok(await(bort?q().select('id,titel,andrad,borta,data').not('borta','is',null).order('borta',{ascending:false}):q().select('id,titel,andrad,data').is('borta',null).order('andrad',{ascending:false}))),
  hamta:async(id,kol)=>{const d=ok(await q().select(kol).eq('id',id).maybeSingle());return d?d[kol]:null},
  spara:async(id,kol,v)=>{const d=ok(await q().update({[kol]:v}).eq('id',id).select('id'));if(!d.length)throw Error('Quizet finns inte längre')},
  ny:async data=>ok(await q().insert({data}).select('id').single()).id,
  andra:async(id,o)=>ok(await q().update(o).eq('id',id)),
  radera:async id=>ok(await q().delete().eq('id',id)),
  kopior:async id=>ok(await sb.from('quiz_kopior').select('id,skapad,data').eq('quiz_id',id).order('skapad',{ascending:false}).limit(40)),
  lyssna(amne,f){const c=sb.channel(amne).on('broadcast',{event:'ny'},m=>f(m.payload||{})).subscribe(s=>{if(s=='SUBSCRIBED')f({pa:1})});return()=>sb.removeChannel(c)},
  url,bu:id=>url[id]||'',
  async signera(ids){ids=[...new Set(ids)].filter(i=>i&&!url[i]);for(let n=0;n<ids.length;n+=100){const d=ok(await sb.storage.from('media').createSignedUrls(ids.slice(n,n+100),43200));d.forEach((x,k)=>{if(x.signedUrl)url[ids[n+k]]=x.signedUrl})}},
  async ladda(blob,id){if(blob.size>50*1048576)throw Error('Filen är för stor. Gränsen är 50 MB.');id||=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');const typ=(blob.type||'application/octet-stream').split(';')[0];ok(await sb.from('media').insert({id,typ,storlek:blob.size}));const r=await sb.storage.from('media').upload(id,blob,{contentType:typ,cacheControl:'31536000'});if(r.error){await sb.from('media').delete().eq('id',id);throw r.error}await A.signera([id]);return{id}},
  harMedia:async ids=>new Set(ok(await sb.from('media').select('id').in('id',ids)).map(x=>x.id)),
  idn:o=>[...new Set((JSON.stringify(o).match(/"[0-9a-f]{32}"/g)||[]).map(x=>x.slice(1,-1)))]};
 return A})();
// Ungefär hur lång tid ett quiz tar i minuter: läsa frågan, tiden som går, visa svar och dela ut poäng
const tidQ=d=>{if(!d||!Array.isArray(d.data))return 0;const n=(v,r)=>{v=+v;return Number.isFinite(v)&&v>0?v:r},A=x=>Array.isArray(x)?x:[],w=n(d.tw,0),lag=n(d.lag,5);let s=0;
 for(const r of d.data){if(r.k=='stand'){s+=40;continue}if(r.k=='mob'){if(d.mob?.on)s+=90;continue}const I=A(r.i);if(!I.length)continue;s+=25;
  for(const i of I){const t=n(i.t,0),c=Math.max(1,A(i.c).length),o=Math.max(1,A(i.o).length),T=(t||25)+w;switch(i.k){
   case'qr':s+=60;break;case'text':case'media':s+=25;break;case'clues':case'bild':s+=12+w+c*(t||20)+25;break;
   case'ord':s+=i.sl=='ar'?20+o*8+n(i.tt,60)+o*25:20+o*(t||20)+35;break;
   case'vq':s+=15+n(+i.ve>+i.vs?i.ve-(+i.vs||0):0,20)*1.4+T+25;break;case'ljud':s+=10+(t||35)+25;break;
   case'feud':s+=20+(t||0)+o*15;break;case'rita':s+=30+Math.min(n(i.rv,10),o)*75;break;case'task':s+=20+(t||120)+30;break;case'peek':s+=15+(t||60)+20;break;
   case'bet':s+=30+10+T+30;break;case'lin':case'pro':case'tid':case'pris':case'karta':s+=10+T+15+lag*3;break;default:s+=10+T+22}}}
 return s/60};
const tidT=d=>{const m=tidQ(d);if(!m)return'';const a=m<20?Math.max(1,Math.round(m)):Math.round(m/5)*5,h=Math.floor(a/60),r=a%60;return[h?h+' h':'',r?r+' min':''].filter(Boolean).join(' ')};
