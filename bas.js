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
