// Cada diagrama es una función dibuja(t) con t de 0 a 1: la misma función da la animación, el cuadro fijo y la impresión.
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const IMPRIME=/imprimir/.test(location.search),QUIETO=IMPRIME||matchMedia('(prefers-reduced-motion:reduce)').matches;
const seg=(t,a,b)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)};
const mix=(a,b,t)=>a+(b-a)*t;
if(IMPRIME)document.documentElement.classList.add('imp');
const visibles=new Set(),VER=new IntersectionObserver(es=>es.forEach(e=>{const d=e.target._d;if(!d)return;if(e.isIntersecting){visibles.add(d);if(!d.visto){d.visto=1;if(!QUIETO)d.play()}}else visibles.delete(d)}),{threshold:.3});
class Diagrama{
 constructor(el,{dibuja,dur=9,fin=1,ciclo=false,auto=true,rotulo}){Object.assign(this,{el,dibuja,dur,fin,ciclo,rotulo});this.t=fin;this.on=false;this.visto=!auto;el._d=this;
  const c=$('.ctl',el);if(c){this.b=$('button.play',c);this.r=$('input[type=range]',c);
   this.b.onclick=()=>this.on?this.stop():this.play();this.r.oninput=()=>{this.stop();this.pon(this.r.value/1000)}}
  $$('[data-t]',el).forEach(b=>b.onclick=()=>this.ve(+b.dataset.t));this.pon(fin);VER.observe(el)}
 pon(t){this.t=t;this.dibuja(t);if(this.r)this.r.value=Math.round(t*1000);
  const s=$$('[data-t]',this.el);let k=0;s.forEach((b,i)=>{if(t>=b.dataset.t-.02)k=i});s.forEach((b,i)=>b.setAttribute('aria-pressed',i===k))}
 play(){this.on=true;this.meta=null;if(this.t>=this.fin-.001)this.t=0;this.icono();arranca()}
 stop(){this.on=false;this.icono()}
 ve(t){if(QUIETO)return this.pon(t);this.meta=t;this.on=true;this.icono();arranca()}
 icono(){if(this.b){this.b.textContent=this.on?'Pausa':'Reproducir'}}
 paso(dt){if(this.meta!=null){const d=this.meta-this.t,p=dt/this.dur*2.2;if(Math.abs(d)<=p){this.pon(this.meta);this.stop()}else this.pon(this.t+Math.sign(d)*p);return}
  let t=this.t+dt/this.dur;if(t>=this.fin){if(this.ciclo)t=0;else{this.pon(this.fin);this.stop();return}}this.pon(t)}}
let ult=0,corre=false;const extra=new Set();
function arranca(){if(!corre){corre=true;ult=performance.now();requestAnimationFrame(cuadro)}}
function cuadro(n){const dt=Math.min(.05,(n-ult)/1000);ult=n;let v=false;visibles.forEach(d=>{if(d.on){d.paso(dt);v=true}});extra.forEach(f=>{if(f(dt))v=true});if(v)requestAnimationFrame(cuadro);else corre=false}
// ---------- utilidades de planta
const K=40,px=x=>(x*K).toFixed(1),py=y=>((YB+1.1-y)*K).toFixed(1);
const poli=p=>'M'+p.map(([x,y])=>px(x)+' '+py(y)).join('L')+'Z';
const caja=([a,b,c,d],x='')=>`<rect x="${px(a)}" y="${py(d)}" width="${px(c-a)}" height="${px(d-b)}" ${x}/>`;
const VB=`-30 0 ${20.25*K+60} ${(YB+1.1+2.4)*K}`;
const calle=c=>`<path d="M-30 ${py(-1.5)}H${20.25*K+30}" stroke="${c}" stroke-width="1"/><text x="${px(10)}" y="${py(-1.05)}" fill="${c}" font-size="15" text-anchor="middle">Calle</text>`;
// ---------- 1. De la casa que había a la que será
function transforma(svg){svg.setAttribute('viewBox',VB);
 svg.innerHTML=`<defs><pattern id="ry${svg.id}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V9" stroke="#7a4b28" stroke-width="1.4"/></pattern></defs>
 ${calle('#8D9188')}<g class="zona">${caja([.5,4.9,15.5,11.73],`fill="url(#ry${svg.id})" opacity=".45"`)}${caja([.5,11.73,4.94,18.2],`fill="url(#ry${svg.id})" opacity=".45"`)}</g>
 <g class="piso">${ROOMS.map(r=>caja(r.slice(2),`fill="${Z[r[1]][1]}" opacity=".28"`)).join('')}${caja([3.05,4.9,15.35,6.65],'fill="#45C143" opacity=".28"')}</g>
 <g class="viejo" fill="#B9BDB4">${VIEJO.map(p=>`<path d="${poli(p)}"/>`).join('')}${VCOL.map(c=>caja(c)).join('')}</g>
 <g class="queda" fill="#7a4b28">${MP.map(p=>`<path d="${poli(p)}"/>`).join('')}</g>
 <g class="abre" fill="#7a4b28">${ABRE.map(c=>caja(c)).join('')}</g><g class="puerta">${caja([7.15,0,8.1,.5],'fill="#fff"')}</g>
 <g class="nuevo">${M15.map(p=>`<path d="${poli(p)}" fill="#121412" stroke="#121412" stroke-width="1.5" pathLength="1"/>`).join('')}${COL.map(c=>caja(c,'fill="#121412"')).join('')}${VENT.map(c=>caja(c,'fill="#fff" stroke="#121412" stroke-width="1.5"')).join('')}</g>
 <g class="luz">${DOMOS.map(d=>caja(d.slice(0,4),'fill="#ffc21a" fill-opacity=".55" stroke="#121412" stroke-width="1.6" stroke-dasharray="6 4"')).join('')}</g>`;
 const g=c=>$('.'+c,svg),N=[...g('nuevo').children],V=[...g('viejo').children],A=[...g('abre').children],D=[...g('luz').children],o=(e,v)=>e.setAttribute('opacity',v.toFixed(3));
 return t=>{o(g('zona'),seg(t,.1,.2)*(1-seg(t,.36,.46)));V.forEach((e,i)=>{const k=seg(t,.2+i*.012,.32+i*.012);o(e,1-k);e.setAttribute('transform',`translate(0 ${(k*14).toFixed(1)})`)});
  A.forEach((e,i)=>{const k=seg(t,.36+i*.02,.46+i*.02);o(e,1-k)});o(g('puerta'),1-seg(t,.42,.5));
  N.forEach((e,i)=>o(e,seg(t,.5+i*.016,.58+i*.016)));o(g('piso'),seg(t,.74,.86));D.forEach((e,i)=>o(e,seg(t,.84+i*.04,.9+i*.04)))}}
// ---------- 2. Recorridos
const RUTAS=[['Familia','#45C143','M17.6 -1.4L17.6 5.5L14.2 5.5L3.9 5.75L4.1 5.75L4.1 8.4',['17.6 -1.4']],
 ['Familia','#45C143','M13 5.5L13.4 8.6L13.6 12L5.9 12L5.9 14.4L3.6 14.4'],['Familia','#45C143','M7.85 5.7L7.85 8.4'],['Familia','#45C143','M8.9 5.7L8.9 8.4'],['Familia','#45C143','M9.6 5.6L9.4 3.6'],
 ['Clientes','#E4B740','M3.2 -1.4L3.2 2.6'],['Clientes','#E4B740','M3.4 2.6L4.1 3.95L5.4 3.4'],['Paso interior','#F3F1EB','M3.9 3.6L3.9 5.5']];
function recorre(svg){svg.setAttribute('viewBox',VB);const R=RUTAS.map(r=>'M'+r[2].slice(1).split('L').map(q=>{const[a,b]=q.trim().split(' ').map(Number);return px(a)+' '+py(b)}).join('L'));
 const et=(x,y,s)=>`<text x="${px(x)}" y="${py(y)}" text-anchor="middle" fill="#C9CDC5" font-size="15">${s}</text>`;
 svg.innerHTML=calle('#8D9188')+`<g fill="#5B625A">${MP.map(p=>`<path d="${poli(p)}"/>`).join('')}</g><g fill="#A9AEA5">${M15.map(p=>`<path d="${poli(p)}"/>`).join('')}${COL.map(c=>caja(c)).join('')}</g>
 ${VENT.map(c=>caja(c,'fill="none" stroke="#A9AEA5"')).join('')}${caja([5.3,11.5,19.75,12.5],'fill="#fff" opacity=".07"')}${caja([5.3,12.5,6.3,YB],'fill="#fff" opacity=".07"')}
 ${et(2.7,13.4,'Rec. principal')}${et(2.7,10,'Recámara 01')}${et(6.8,10,'Rec. 02')}${et(9.95,10,'Rec. 03')}${et(14.6,9.6,'Estancia')}${et(9.1,1.9,'Cocina')}${et(13.7,2.6,'Comedor')}${et(2,3.2,'Tienda')}${et(5.42,1.6,'Bodega').replace('15"','13"')}${et(1.7,5.5,'Baño')}${et(17.6,9.4,'Cochera')}${et(13,14.8,'Patio')}
 ${R.map((d,i)=>`<path class="r" d="${d}" fill="none" stroke="${RUTAS[i][1]}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" ${i==7?'data-p="1"':''}/>`).join('')}
 ${R.map((d,i)=>`<circle class="b" r="9" fill="${RUTAS[i][1]}" stroke="#0D0F0D" stroke-width="3"/>`).join('')}`;
 const P=$$('.r',svg),B=$$('.b',svg),L=P.map(p=>p.getTotalLength()),T=[[0,.34],[.34,.66],[.3,.42],[.3,.42],[.3,.42],[.68,.8],[.8,.9],[.9,1]];
 return t=>P.forEach((p,i)=>{const k=seg(t,...T[i]),q=p.getPointAtLength(L[i]*k);p.style.strokeDasharray=L[i];p.style.strokeDashoffset=L[i]*(1-k);p.style.opacity=k>0?1:0;B[i].setAttribute('cx',q.x);B[i].setAttribute('cy',q.y);B[i].style.opacity=k>0?1:0})}
// ---------- 3. El sol en el corte a-a'
const LAT=16.93*Math.PI/180,FRENTE=102*Math.PI/180,DECL={jun:23.44,equ:0,dic:-23.44};
function sol(h,d){const D=DECL[d]*Math.PI/180,H=(h-12)*Math.PI/12,sa=Math.sin(LAT)*Math.sin(D)+Math.cos(LAT)*Math.cos(D)*Math.cos(H),alt=Math.asin(sa),az=Math.atan2(-Math.cos(D)*Math.sin(H),Math.sin(D)*Math.cos(LAT)-Math.cos(D)*Math.sin(LAT)*Math.cos(H));return{alt,az,u:Math.cos(alt)*Math.cos(az-FRENTE),z:sa}}
const orto=d=>12-Math.acos(-Math.tan(LAT)*Math.tan(DECL[d]*Math.PI/180))*12/Math.PI;
const C=58,cx=y=>((17-y)*C),cz=z=>((6.6-z)*C),pt=(y,z)=>cx(y).toFixed(1)+','+cz(z).toFixed(1);
const HIT=[[6.65,0,6.65,4.33],[4.9,3.05,4.9,4.33],[.5,0,.5,3.85],[.5,0,6.65,0],[6.8,0,6.8,3.05],[6.8,0,11.35,0]];
function choca(y,z,dy,dz){let m=1e9;for(const[a,b,c,d]of HIT){const ey=c-a,ez=d-b,den=dy*ez-dz*ey;if(Math.abs(den)<1e-9)continue;const s=((a-y)*ez-(b-z)*ey)/den,r=((a-y)*dz-(b-z)*dy)/den;if(s>1e-4&&r>=-1e-6&&r<=1+1e-6&&s<m)m=s}return m<50?[y+dy*m,z+dz*m]:null}
function haz(y0,z0,y1,z1,s){const n=44,A=[],B=[];for(let i=0;i<=n;i++){const e=.004+(i/n)*.992,y=mix(y0,y1,e),z=mix(z0,z1,e),h=choca(y,z,s.u,-s.z);if(h){A.push(pt(y,z));B.unshift(pt(...h))}}return A.length>1?`<polygon points="${A.join(' ')} ${B.join(' ')}"/>`:''}
let FECHA='equ';
function corte(svg,mini){svg.setAttribute('viewBox',`0 ${mini?40:35} ${20.4*C} ${mini?7.2*C:7.05*C}`);
 const con='fill="#C9CDC5" stroke="#F3F1EB" stroke-width="2"',pol=(p,a)=>`<polygon points="${p.map(q=>pt(...q)).join(' ')}" ${a}/>`,tx=(y,z,s,a='middle',c='#C9CDC5',f=17)=>mini?'':`<text x="${cx(y)}" y="${cz(z)}" text-anchor="${a}" fill="${c}" font-size="${f}">${s}</text>`;
 svg.innerHTML=`<g class="arco"></g><g class="haz" fill="#ffc21a" fill-opacity=".92"></g>
 ${pol([[17,-.2],[12.5,-.2],[12.5,-.1],[11.5,-.1],[11.5,-.45],[0,-.45],[0,0],[-1.6,0],[-1.6,-.15],[-3.4,-.15],[-3.4,-.8],[17,-.8]],'fill="#2B302B"')}
 ${pol([[11.5,-.45],[11.35,-.45],[11.35,.5],[11.5,.5]],con)}${pol([[11.5,2.55],[11.5,3.8],[11.35,3.8],[11.35,3.3],[6.8,3.3],[6.8,4.33],[6.65,4.33],[6.65,2.55],[6.8,2.55],[6.8,3.05],[11.35,3.05],[11.35,2.55]],con)}
 ${pol([[4.9,3.05],[4.75,3.05],[4.75,3.85],[-.5,3.85],[-.5,4.33],[.15,4.33],[.15,4.1],[4.75,4.1],[4.75,4.33],[4.9,4.33]],con)}
 ${pol([[.5,-.45],[.5,3.85],[0,3.85],[0,3],[.35,3],[.35,.5],[0,.5],[0,-.45]],'fill="#7a4b28" stroke="#F3F1EB" stroke-width="2"')}
 <path d="M${pt(11.42,.5)}L${pt(11.42,2.55)}M${pt(6.72,0)}L${pt(6.72,2.55)}" stroke="#8fb0bd" stroke-width="3"/><rect x="${cx(6.91)}" y="${cz(4.42)}" width="${2.25*C}" height="6" fill="#8fb0bd"/>
 <path d="M${pt(17,3.05)}L${pt(11.5,3.05)}" stroke="#5B625A" stroke-width="1.5"/>
 <g fill="none" stroke="#9DA39A" stroke-width="2"><path d="M${pt(10.1,0)}V${cz(.45)}H${cx(8.4)}V${cz(0)}M${cx(10.1)} ${cz(.45)}V${cz(.95)}H${cx(9.95)}V${cz(.45)}"/><path d="M${pt(3.6,0)}V${cz(.9)}H${cx(2.5)}V${cz(0)}M${pt(1.1,0)}V${cz(.9)}H${cx(.5)}"/></g>
 <path d="M${pt(.18,.5)}q-14 -50 -34 -62M${pt(.18,.5)}q-3 -60 8 -84M${pt(.18,.5)}q10 -40 26 -52" stroke="#7fa65a" stroke-width="5" fill="none"/>
 <g class="fach" stroke="#ffc21a" stroke-width="7" stroke-linecap="round"></g>
 ${tx(14.4,.5,'Patio')}${tx(9.1,2,'Recámara 03')}${tx(7.25,4.62,'Domo 01','end','#F3F1EB')}${tx(2.6,3.2,'Cocina')}${tx(5.78,-.3,'Pasillo')}${tx(-2.2,.4,'Calle')}`;
 const H=$('.haz',svg),F=$('.fach',svg),A=$('.arco',svg),R=4.75*C,ox=cx(6.6),oz=cz(.1);
 return t=>{const a=orto(FECHA),h=mix(a+.35,24-a-.35,t),s=sol(h,FECHA),el=Math.atan2(s.z,s.u);
  H.innerHTML=haz(6.65,4.33,4.9,4.33,s)+(s.u<0?haz(11.35,.5,11.35,2.55,s):'');
  let f='';if(s.u>.02){const zt=3.85-.5*s.z/s.u;if(zt>.05){f=`<path d="M${pt(-.03,0)}V${cz(Math.min(zt,.5))}"/>`;if(zt>3)f+=`<path d="M${pt(-.03,3)}V${cz(Math.min(zt,3.83))}"/>`;const zn=Math.min(3,zt-.35*s.z/s.u);if(zn>.55)f+=`<path d="M${pt(.31,.55)}V${cz(zn)}"/>`}}F.innerHTML=f;
  if(mini)return;let p='';for(let i=0;i<=60;i++){const q=sol(mix(a,24-a,i/60),FECHA),e=Math.atan2(q.z,q.u);p+=(i?'L':'M')+(ox+Math.cos(e)*R*1.5).toFixed(1)+' '+(oz-Math.sin(e)*R).toFixed(1)}
  const X=ox+Math.cos(el)*R*1.5,Y=oz-Math.sin(el)*R,hh=Math.floor(h),mm=Math.floor((h-hh)*60);
  A.innerHTML=`<path d="${p}" fill="none" stroke="#5B625A" stroke-width="1.5" stroke-dasharray="3 7"/><circle cx="${X}" cy="${Y}" r="24" fill="#ffc21a"/><text x="${X+(X>ox?38:-38)}" y="${Y+7}" text-anchor="${X>ox?'start':'end'}" fill="#fff" font-size="24">${hh}:${String(mm).padStart(2,'0')} h</text>`;
  const L=$('#sol-lee');if(L)L.textContent=`Hora solar ${hh}:${String(mm).padStart(2,'0')}. Sol a ${Math.round(s.alt*180/Math.PI)}° de altura.`}}
// ---------- 4. El muro que se vuelve jardín (D-01)
function muro(svg){const E=108,X=x=>((x+2.1)*E).toFixed(1),Y=z=>((4.75-z)*E).toFixed(1),q=(p,a)=>`<polygon points="${p.map(([x,z])=>X(x)+','+Y(z)).join(' ')}" ${a}/>`;
 svg.setAttribute('viewBox',`0 0 ${5.05*E} ${5.4*E}`);
 const ll=(x,z,tx,tz,s)=>{const l=s.split('|');return`<path d="M${X(x)} ${Y(z)}L${X(tx)} ${Y(tz)}" stroke="#8D9188" stroke-width="1.2"/><circle cx="${X(x)}" cy="${Y(z)}" r="3.5" fill="#121412"/>${l.map((v,i)=>`<text x="${+X(tx)+7}" y="${+Y(tz)+5+i*18}" font-size="${i?14:16}" ${i?'fill="#5F655E"':'font-weight="600"'}>${v}</text>`).join('')}`};
 svg.innerHTML=`<defs><pattern id="pi" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#7a4b28"/><path d="M0 0V12" stroke="#a87b52" stroke-width="1.5"/></pattern></defs>
 <path d="M0 ${Y(0)}H${X(0)}M${X(.5)} ${Y(0)}H${X(1.2)}" stroke="#121412" stroke-width="2"/>
 <g>${q([[0,-.45],[.5,-.45],[.5,3.85],[0,3.85]],'fill="url(#pi)"')}${ll(.3,3.45,.85,3.45,'Muro existente|Mampostería de 0.50 m')}</g>
 <g>${q([[-.01,.5],[.35,.5],[.35,3],[-.01,3]],'fill="#fff"')}<path d="M${X(0)} ${Y(3)}V${Y(.5)}" stroke="#8D9188" stroke-dasharray="4 5"/>${ll(.12,2.72,-.45,2.72,'')}<text x="${X(-.5)}" y="${Y(2.68)}" font-size="16" font-weight="600" text-anchor="end">Nicho</text><text x="${X(-.5)}" y="${+Y(2.68)+18}" font-size="14" fill="#5F655E" text-anchor="end">7.30 × 2.50 m</text></g>
 <g>${q([[.3,.5],[.35,.5],[.35,3],[.3,3]],'fill="#d8c3a0" stroke="#121412"')}${ll(.33,2,.85,2,'Travertino|Placa de 0.05 m')}</g>
 <g>${q([[0,.4],[.3,.4],[.3,.5],[0,.5]],'fill="#4b3527"')}<path d="M${X(.14)} ${Y(.5)}q-34 -70 -60 -84M${X(.14)} ${Y(.5)}q-6 -90 -20 -136M${X(.14)} ${Y(.5)}q14 -80 6 -118M${X(.14)} ${Y(.5)}q-20 -30 -46 -26" stroke="#5f8a3c" stroke-width="7" fill="none" stroke-linecap="round"/>${ll(.2,.45,.85,.6,'Jardinera|A 0.50 m, fondo de 0.30 m')}</g>
 <g>${q([[-.5,3.83],[-.5,4.33],[.15,4.33],[.15,4.1],[1.2,4.1],[1.2,3.85],[0,3.85],[0,3.83]],'fill="#c9c6c1" stroke="#121412" stroke-width="1.5"')}<text x="${X(-.5)}" y="${Y(4.42)}" font-size="16" font-weight="600">Pórtico, volado de 0.50 m</text>${ll(.9,3.97,1.35,3.97,'Losa|0.25 m, según cálculo')}</g>
 <g>${q([[-.48,3.76],[0,3.76],[0,3.83],[-.48,3.83]],'fill="#8a5a35"')}<text x="${X(-.58)}" y="${Y(3.72)}" font-size="16" font-weight="600" text-anchor="end">Plafón de duela</text><text x="${X(-.58)}" y="${+Y(3.72)+18}" font-size="14" fill="#5F655E" text-anchor="end">Tono nogal</text></g>
 <g>${q([[.1,2.97],[.2,2.97],[.36,1.1],[-.28,1.1]],'fill="#ffc21a" fill-opacity=".45"')}<rect x="${X(.09)}" y="${Y(3)}" width="13" height="6" fill="#121412"/><path d="M${X(-.44)} ${Y(3.74)}h34" stroke="#ffc21a" stroke-width="5"/><text x="${X(-.35)}" y="${Y(1.6)}" font-size="16" font-weight="600" text-anchor="end">Luz cálida</text><text x="${X(-.35)}" y="${+Y(1.6)+18}" font-size="14" fill="#5F655E" text-anchor="end">Empotrada en el nicho</text></g>`;
 const G=[...svg.children].filter(e=>e.tagName==='g');return t=>G.forEach((g,i)=>{const k=i?seg(t,.1+i*.125,.19+i*.125):1;g.setAttribute('opacity',k);g.setAttribute('transform',`translate(0 ${((1-k)*-16).toFixed(1)})`)})}
// ---------- 5. Agua sobre la azotea
const AGUA=[['M2.6 12.2L2.6 15.6',2.6,15.9],['M12.2 8.6L19.4 8.2',19.88,8],['M9.6 2.1L.8 1.9',.4,1.9],['M10.6 2.1L19.4 1.9',19.88,1.9]];
function agua(svg){svg.setAttribute('viewBox','0 0 1088 1440');const a=x=>48+x*48.35,b=y=>1058-y*48.9;
 svg.innerHTML=AGUA.map(([d,x,y])=>{const p='M'+d.slice(1).split('L').map(q=>{const[m,n]=q.split(' ').map(Number);return a(m).toFixed(0)+' '+b(n).toFixed(0)}).join('L');return`<path d="${p}" stroke="#0f5f86" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 20" class="gota"/><circle cx="${a(x)}" cy="${b(y)}" r="15" fill="#0f5f86" stroke="#fff" stroke-width="4"/>`}).join('');
 const P=$$('.gota',svg);return t=>P.forEach(p=>p.style.strokeDashoffset=(-t*440).toFixed(1))}
// ---------- 6. Sol sobre el sitio
function sitio(svg){svg.setAttribute('viewBox','0 0 600 600');const c=300,R=262,p=(g,r=R)=>{const a=g*Math.PI/180;return[(c+Math.sin(a)*r).toFixed(1),(c-Math.cos(a)*r).toFixed(1)]};
 const az=d=>{const o=sol(orto(d),d).az*180/Math.PI;return[o,360-o]},J=az('jun'),D=az('dic'),arc=(a,b,s,w)=>`<path d="M${p(a)}A${R} ${R} 0 0 1 ${p(b)}" stroke="${s}" stroke-width="${w}" fill="none"/>`;
 svg.innerHTML=`<circle cx="300" cy="300" r="${R}" fill="none" stroke="#121412" stroke-width="1"/>${arc(J[0],D[0],'#ffc21a',16)}${arc(D[1],J[1],'#ffc21a',16)}
 <path d="M${p(102,34)}L${p(102,150)}" stroke="#121412" stroke-width="13"/><path d="M${p(102,176)}L${p(94,146)}L${p(110,146)}Z" fill="#fff" stroke="#121412" stroke-width="8" style="paint-order:stroke"/><path d="M${p(102,37)}L${p(102,150)}" stroke="#fff" stroke-width="6"/>
 <g font-size="17" font-weight="600" fill="#121412"><text x="300" y="20" text-anchor="middle">Norte</text><text x="300" y="594" text-anchor="middle">Sur</text></g>
 <circle id="solito" r="17" fill="#ffc21a" stroke="#121412" stroke-width="2"/>`;
 const S=$('#solito',svg);return t=>{const o=orto('equ'),s=sol(mix(o,24-o,t),'equ'),g=s.az*180/Math.PI,q=p(g,R*Math.cos(s.alt));S.setAttribute('cx',q[0]);S.setAttribute('cy',q[1])}}
