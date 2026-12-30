'use strict';
// Kopplar quizmotorn till databasen. Motorn pratar med två dokument, innehåll och spelläge, och med ett fillager
const QID=new URLSearchParams(location.search).get('id')||'';
const BU=id=>API.bu(id);
window.claude={use:async n=>{const u=await API.vem();if(!u||!/^[0-9a-f-]{36}$/.test(QID)){location.replace('./');return new Promise(()=>{})}
 if(n=='assets')return{upload:b=>API.ladda(b)};
 if(n=='db')return{doc:p=>{const kol=p.endsWith('innehall')?'data':'live';let sist='',forst=true;return{
  set:v=>API.spara(QID,kol,v),
  onSnapshot(f,fel){let pa=false,om=false;const h=async()=>{if(pa){om=true;return}pa=true;try{const d=await API.hamta(QID,kol);if(d===null){if(window._borta)return;window._borta=1;alert('Quizet finns inte, eller så hör det till ett annat konto.');location.replace('./');return}
     if(kol=='data')await API.signera(API.idn(d));const j=JSON.stringify(d);if(forst||j!=sist){sist=j;const f0=forst;forst=false;f({exists:Object.keys(d).length>0||!f0,data:()=>JSON.parse(j),metadata:{}});}document.body.classList.remove('utan')}catch(e){console.warn(e);document.body.classList.add('utan');if(forst)setTimeout(h,1500)}pa=false;if(om){om=false;h()}};
    h();API.lyssna('quiz:'+QID,m=>{if(m.pa||m.d==kol)h()});setInterval(()=>{if(!document.hidden)h()},PROV?400:kol=='live'?8000:30000);document.addEventListener('visibilitychange',()=>document.hidden||h());addEventListener('online',h)}}}};
 return null}};
