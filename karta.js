'use strict';
// Kartan i Gissa på kartan. Ritas i en canvas från kartdata.js, med egna gester och inga externa kartor
const Karta=(()=>{const RAD=Math.PI/180,bas=new URL('lib/kartdata.js?v=1',document.currentScript.src).href;let D=null,lad=null;
 const OMR={varlden:['Hela världen',[-168,-56,180,77]],europa:['Europa',[-25,34,43,71.5]],norden:['Norden',[3,54.3,32,71.4]],sverige:['Sverige',[10,55,25,69.3]],asien:['Asien',[26,-11,147,58]],afrika:['Afrika',[-20,-36,53,38]],nordamerika:['Nordamerika',[-168,6,-52,72]],sydamerika:['Sydamerika',[-93,-56,-33,14]],oceanien:['Oceanien',[108,-48,180,4]]};
 const X=lon=>(lon+180)/360,Y=lat=>.5-Math.log(Math.tan(Math.PI/4+Math.max(-85,Math.min(85,lat))*RAD/2))/(2*Math.PI),LAT=y=>(2*Math.atan(Math.exp((.5-y)*2*Math.PI))-Math.PI/2)/RAD,LON=x=>x*360-180;
 const las=s=>{const o=[];let i=0,x=0,y=0;const n=()=>{let b,q=0,r=0;do{b=s.charCodeAt(i++)-63;r|=(b&31)<<q;q+=5}while(b>=32);return r&1?~(r>>1):r>>1};while(i<s.length){x+=n();y+=n();o.push([X(x/1000),Y(y/1000)])}return o};
 const glesa=(p,d)=>{const o=[p[0]];let q=p[0];for(let i=1;i<p.length-1;i++)if(Math.hypot(p[i][0]-q[0],p[i][1]-q[1])>d)o.push(q=p[i]);if(p.length>1)o.push(p[p.length-1]);return o};
 function bygg(R){const A=R.a.map(las),G=A.map(a=>glesa(a,.0003)),ring=(r,K)=>{const o=[];for(const i of r){const a=i>=0?K[i]:[...K[~i]].reverse();o.push(...(o.length?a.slice(1):a))}return o},vag=(P,p)=>{p.forEach((q,i)=>i?P.lineTo(q[0],q[1]):P.moveTo(q[0],q[1]));P.closePath()};
  // Öar över datumlinjen ritas hela på båda sidor
  const hel=p=>{let d=0;const o=p.map((q,i)=>{if(i){const e=q[0]-p[i-1][0];if(e>.5)d--;else if(e<-.5)d++}return[q[0]+d,q[1]]});return o.some(q=>q[0]<0)?o.map(q=>[q[0]+1,q[1]]):o};
  // Varje ö får en egen bana så att bara det som syns ritas
  const L=[];R.l.forEach(([n,lx,ly,z,rs])=>{if(n=='Antarktis')return;const e={n,x:X(lx),y:Y(ly),z,d:[]};let fin=null,grov=null,b=null,c=0;const klar=()=>{if(fin)e.d.push({fin,grov,b})};const halv=[];for(const r of rs){const p=hel(ring(r,A));if(!fin||c>400){klar();fin=new Path2D();grov=new Path2D();b=[9,9,-9,-9];c=0}c+=p.length;for(const q of p){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1]}vag(fin,p);const g=hel(ring(r,G));if(g.length>3)vag(grov,g);if(p.some(q=>q[0]>1))halv.push([p,g])}klar();for(const[p,g]of halv){const f=q=>[q[0]-1,q[1]];fin=new Path2D();grov=new Path2D();b=[-1,0,0,1];vag(fin,p.map(f));vag(grov,g.map(f));klar()}L.push(e)});
  const S=R.s.map(s=>{const p=las(s),P=new Path2D();vag(P,p);const x=p.map(q=>q[0]),y=p.map(q=>q[1]);return{P,b:[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]}});return{L,S}}
 const ladda=()=>lad||=new Promise((ok,fel)=>{const s=document.createElement('script');s.src=bas;s.onload=()=>{D=bygg(window.KARTDATA);window.KARTDATA=null;ok()};s.onerror=()=>{lad=null;s.remove();fel(Error('Kartan gick inte att ladda'))};document.head.append(s)});
 const tolka=v=>{const m=String(v??'').trim().match(/^\(?\s*(-?\d{1,3}(?:[.,]\d+)?)\s*(?:[,;]\s*|\s+)(-?\d{1,3}(?:[.,]\d+)?)\s*\)?$/);if(!m)return null;const a=+m[1].replace(',','.'),b=+m[2].replace(',','.');return Math.abs(a)<=85&&Math.abs(b)<=180?[a,b]:null};
 // En plats som ett enda tal, så att den kan sparas som vilken gissning som helst
 const kod=v=>{const p=tolka(v);return p?Math.round((p[0]+90)*1e4)*1e7+Math.round((p[1]+180)*1e4):null},ur=n=>[Math.floor(n/1e7)/1e4-90,(n%1e7)/1e4-180];
 const km=(a,b)=>{const[p,q]=a,[r,s]=b,h=Math.sin((r-p)*RAD/2)**2+Math.cos(p*RAD)*Math.cos(r*RAD)*Math.sin((s-q)*RAD/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(h)))};
 const kmT=d=>d<1?'under 1 km':d<10?d.toFixed(1).replace('.',',')+' km':Math.round(d).toLocaleString('sv-SE')+' km';
 const NAL='M0 0C-3.500-8-11-13-11-22A11 11 0 1 1 11-22C11-13 3.500-8 0 0Z';
 function nal(c,x,y,s,f,k){c.save();c.translate(x,y);c.fillStyle='#0004';c.beginPath();c.ellipse(0,0,7*s,3*s,0,0,7);c.fill();c.scale(s,s);const P=new Path2D(NAL);c.lineWidth=2.6;c.strokeStyle='#160410';c.stroke(P);c.fillStyle=f;c.fill(P);c.fillStyle=k;c.beginPath();c.arc(0,-22,4.4,0,7);c.fill();c.restore()}
 // Kamerafärd som zoomar ut på vägen när det är långt mellan platserna (van Wijk och Nuij)
 function resa(a,b,w){const r=1.35,w0=w/a.k,w1=w/b.k,dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;if(d2<1e-12){const S=Math.log(w1/w0)/r;return t=>({x:a.x+t*dx,y:a.y+t*dy,k:w/(w0*Math.exp(r*t*S))})}
  const d1=Math.sqrt(d2),b0=(w1*w1-w0*w0+r**4*d2)/(2*w0*r*r*d1),b1=(w1*w1-w0*w0-r**4*d2)/(2*w1*r*r*d1),r0=Math.log(Math.sqrt(b0*b0+1)-b0),r1=Math.log(Math.sqrt(b1*b1+1)-b1),S=(r1-r0)/r;return t=>{const s=t*S,c=Math.cosh(r0),u=w0/(r*r*d1)*(c*Math.tanh(r*s+r0)-Math.sinh(r0));return{x:a.x+u*dx,y:a.y+u*dy,k:w/(w0*c/Math.cosh(r*s+r0))}}}
 function ny(cv,o={}){const g=cv.getContext('2d'),V={x:.5,y:.4,k:300};let w=0,h=0,d=1,bild=0,B=[0,0,1,1];const K={v:V,cv,o,pins:o.pins||[],over:null};
  const matt=()=>{d=Math.min(o.maxd||2,devicePixelRatio||1);w=cv.clientWidth;h=cv.clientHeight;const a=Math.round(w*d),b=Math.round(h*d);if(cv.width!=a||cv.height!=b){cv.width=a;cv.height=b}return w>0&&h>0};
  K.rekt=b=>[X(b[0]),Y(b[3]),X(b[2]),Y(b[1])];
  K.pass=(r,pad=0,minst=0)=>{const bw=Math.max(r[2]-r[0],minst),bh=Math.max(r[3]-r[1],minst*h/Math.max(1,w));return{x:(r[0]+r[2])/2,y:(r[1]+r[3])/2,k:Math.min(Math.max(20,w-2*pad)/bw,Math.max(20,h-2*pad)/bh)}};
  K.omr=n=>{B=K.rekt((OMR[n]||OMR.varlden)[1])};K.hel=()=>K.pass(B,o.pad||0);
  const klam=()=>{const m=K.hel().k,mx=w/.0022;V.k=Math.max(m,Math.min(mx,V.k));for(const[a,l,r,s]of[['x',B[0],B[2],w],['y',B[1],B[3],h]]){const z=s/2/V.k;V[a]=r-l<=2*z?(l+r)/2:Math.max(l+z,Math.min(r-z,V[a]))}};
  K.satt=v=>{Object.assign(V,v)};K.klam=klam;K.pt=(lat,lon)=>[(X(lon)-V.x)*V.k+w/2,(Y(lat)-V.y)*V.k+h/2];K.inv=(x,y)=>[LAT((y-h/2)/V.k+V.y),LON((x-w/2)/V.k+V.x)];K.mat=()=>[w,h];K.matt=matt;
  K.rita=flyg=>{bild=0;if(!matt()||!D)return;const k=V.k*d,ox=w*d/2-V.x*k,oy=h*d/2-V.y*k,l=V.x-w/2/V.k,r=V.x+w/2/V.k,t=V.y-h/2/V.k,b=V.y+h/2/V.k,syn=q=>q[2]>l&&q[0]<r&&q[3]>t&&q[1]<b,gr=V.k<(flyg?7000:2500);g.setTransform(1,0,0,1,0,0);g.fillStyle='#2f7f9e';g.fillRect(0,0,cv.width,cv.height);g.setTransform(k,0,0,k,ox,oy);g.lineJoin='round';g.fillStyle='#f3e4c6';g.strokeStyle='#8d7a5c';g.lineWidth=Math.max(.7,Math.min(1.5,w/900))/V.k;
   for(const e of D.L)for(const q of e.d)if(syn(q.b)){const P=gr?q.grov:q.fin;g.fill(P);g.stroke(P)}
   if(V.k>900){g.fillStyle='#2f7f9e';for(const s of D.S)if(syn(s.b)&&(s.b[2]-s.b[0])*V.k>2.500)g.fill(s.P)}
   g.setTransform(d,0,0,d,0,0);
   if(o.namn){const z=Math.log2(V.k/256),f=Math.max(11,Math.min(26,w/70)),tag=[];g.textAlign='center';g.textBaseline='middle';g.font=`600 ${f}px ${o.font||'system-ui'}`;for(const e of[...D.L].sort((a,b)=>a.z-b.z)){if(e.z>z+(w>700?1.500:.9)||!e.n)continue;const x=(e.x-V.x)*V.k+w/2,y=(e.y-V.y)*V.k+h/2,m=g.measureText(e.n).width/2+4;if(x<-m||x>w+m||y<0||y>h||tag.some(q=>Math.abs(q[0]-x)<q[2]+m&&Math.abs(q[1]-y)<f*1.200))continue;tag.push([x,y,m]);g.lineWidth=3;g.strokeStyle='#f3e4c6';g.strokeText(e.n,x,y);g.fillStyle='#5d4c33';g.fillText(e.n,x,y)}}
   K.over?.(g);if(K.pins.length>1&&o.streck){const[a,c]=K.pins.map(p=>K.pt(...p.p));g.setLineDash([7,7]);g.lineWidth=3;g.strokeStyle='#160410';g.beginPath();g.moveTo(...a);g.lineTo(...c);g.stroke();g.setLineDash([])}for(const p of K.pins){const[x,y]=K.pt(...p.p);nal(g,x,y-(p.lyft||0),p.s||1.35,p.f,p.k)}};
  K.snart=()=>{bild||=requestAnimationFrame(()=>K.rita())};
  let vantar=!1;const ro=new ResizeObserver(()=>{if(!cv.isConnected)return;if(!matt())return;if(!vantar||!o.dra){vantar=true;o.vid?.(K)}else klam();K.snart()});
  ladda().then(()=>{ro.observe(cv)}).catch(e=>o.fel?.(e));
  if(o.dra)gester(K,()=>w,()=>h);return K}
 // En fingertopp flyttar kartan, två zoomar, ett tryck sätter pinen och pinen går att dra
 function gester(K,W,H){const cv=K.cv,V=K.v,F=new Map();let s0=null,drar=false,av=0;cv.style.touchAction='none';const pos=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)*(cv.clientWidth/(b.width||1)),(e.clientY-b.top)*(cv.clientHeight/(b.height||1))]};
  const zoom=(f,x,y)=>{const ax=(x-W()/2)/V.k+V.x,ay=(y-H()/2)/V.k+V.y;V.k*=f;K.klam();V.x=ax-(x-W()/2)/V.k;V.y=ay-(y-H()/2)/V.k;K.klam();K.snart()};K.zoom=f=>{const n=8;let i=0;const p=K.pins[0]&&K.pt(...K.pins[0].p),x=p&&p[0]>0&&p[0]<W()&&p[1]>0&&p[1]<H()?p[0]:W()/2,y=p&&x==p[0]?p[1]:H()/2,s=()=>{zoom(f**(1/n),x,y);if(++i<n)requestAnimationFrame(s)};s()};
  const satt=(x,y,klart)=>{const p=K.inv(Math.max(2,Math.min(W()-2,x)),Math.max(2,Math.min(H()-2,y)));K.o.onval?.([Math.max(-85,Math.min(85,p[0])),Math.max(-180,Math.min(180,p[1]))],klart);K.snart()};
  cv.addEventListener('pointerdown',e=>{if(e.button)return;try{cv.setPointerCapture(e.pointerId)}catch{}const p=pos(e);F.set(e.pointerId,p);if(F.size==1){av=0;s0=p;const n=K.pins[0]&&K.pt(...K.pins[0].p);drar=!!n&&Math.abs(p[0]-n[0])<24&&p[1]-n[1]<10&&p[1]-n[1]>-52?[n[0]-p[0],n[1]-p[1]]:false}else{av=99;if(drar){drar=false}}e.preventDefault()});
  cv.addEventListener('pointermove',e=>{const f=F.get(e.pointerId);if(!f)return;const p=pos(e);if(F.size==1){av=Math.max(av,Math.hypot(p[0]-s0[0],p[1]-s0[1]));if(drar){if(av>4)satt(p[0]+drar[0],p[1]+drar[1])}else if(av>7){V.x-=(p[0]-f[0])/V.k;V.y-=(p[1]-f[1])/V.k;K.klam();K.snart()}}else if(F.size==2){const o=[...F].find(([i])=>i!=e.pointerId)[1],a=Math.hypot(f[0]-o[0],f[1]-o[1]),b=Math.hypot(p[0]-o[0],p[1]-o[1]),mx=(p[0]+o[0])/2,my=(p[1]+o[1])/2;V.x-=(p[0]-f[0])/2/V.k;V.y-=(p[1]-f[1])/2/V.k;if(a>8)zoom(b/a,mx,my)}F.set(e.pointerId,p)});
  const upp=e=>{if(!F.has(e.pointerId))return;const p=pos(e);F.delete(e.pointerId);if(e.type=='pointercancel'||F.size)return;if(drar&&av>4)satt(p[0]+drar[0],p[1]+drar[1],true);else if(av<=7&&!drar)satt(p[0],p[1],true);drar=false};cv.addEventListener('pointerup',upp);cv.addEventListener('pointercancel',upp);
  cv.addEventListener('wheel',e=>{e.preventDefault();const p=pos(e);zoom(Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*.006),p[0],p[1])},{passive:false})}
 const txt=p=>p[0].toFixed(4)+', '+p[1].toFixed(4);
 return{OMR,resa,ladda,ny,tolka,kod,ur,km,kmT,txt,X,Y,NAL,klar:()=>!!D}})();
