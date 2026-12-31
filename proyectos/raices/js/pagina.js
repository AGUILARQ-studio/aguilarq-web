// Página: diagramas, pestañas, áreas y visor de imágenes. El modelo 3D vive en modelo.js.
{
// De la casa que había a la que será
new Diagrama($('#d-cambio'),{dibuja:transforma($('#tr')),dur:12});

// Pestañas: cada diagrama se dibuja la primera vez que se abre
const INI={
 luz(){const co=new Diagrama($('#d-sol'),{dibuja:corte($('#co')),dur:16,ciclo:true});
  $$('[data-f]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.f==='equ');b.onclick=()=>{FECHA=b.dataset.f;$$('[data-f]').forEach(x=>x.setAttribute('aria-pressed',x===b));co.pon(co.t)}});co.pon(.5)},
 rec(){new Diagrama($('#d-rec'),{dibuja:recorre($('#re')),dur:11})},
 mur(){new Diagrama($('#d-mur'),{dibuja:muro($('#mu')),dur:10})},
 agu(){new Diagrama($('#d-agu'),{dibuja:agua($('#ag')),dur:16,ciclo:true})},
 are(){
  const P3={'Recámara principal':[80,345,304,494],'Baño principal':[78,276,212,330],'Recámara 01':[80,512,302,722],'Recámara 02':[312,512,452,722],'Recámara 03':[463,512,602,722],'Estancia':[615,512,768,730],'Baño':[80,735,212,812],'Tienda':[82,838,266,1022],'Bodega':[282,840,348,1022],'Cocina':[358,840,622,1022],'Comedor':[652,824,770,1022]};
  const ar=ROOMS.map(r=>[r[0],Z[r[1]][1],(r[4]-r[2])*(r[5]-r[3])]).sort((a,b)=>b[2]-a[2]),sv=$('#p3d svg'),bar=$('#bar');
  sv.innerHTML=ar.map(([n,c])=>{const[a,b,x,y]=P3[n],e=n==='Baño principal'?'Baño':n==='Recámara principal'?'Rec. principal':n.replace('Recámara','Rec.');return`<g data-n="${n}"><rect x="${a}" y="${b}" width="${x-a}" height="${y-b}" fill="${c}" fill-opacity="0"/><text x="${(a+x)/2}" y="${n==='Cocina'?870:n==='Tienda'?935:n==='Bodega'?935:n==='Comedor'?846:n==='Estancia'?700:n[0]==='B'?(b+y)/2+6:y-44}" text-anchor="middle" font-size="19" font-weight="600" fill="#121412" stroke="#fff" stroke-width="5" style="paint-order:stroke;pointer-events:none">${e}</text></g>`}).join('');
  bar.innerHTML=ar.map(([n,c,m])=>`<button type="button" aria-pressed="false" data-n="${n}"><span>${n}</span><i style="width:${(m/22*100).toFixed(1)}%;background:${c}"></i><span>${m.toFixed(2)} m²</span></button>`).join('');
  const elige=n=>{$$('[data-n]').forEach(e=>{const s=e.dataset.n===n;if(e.tagName==='BUTTON')e.setAttribute('aria-pressed',s);else{const r=e.firstChild;r.setAttribute('fill-opacity',s?.62:0);r.setAttribute('stroke',s?'#121412':'none');r.setAttribute('stroke-width',4)}})};
  $$('[data-n]').forEach(e=>{e.addEventListener('click',()=>elige(e.dataset.n));e.addEventListener('pointerenter',v=>v.pointerType==='mouse'&&elige(e.dataset.n))});elige('Cocina');
  const k=38,b=(x,h,n,c)=>`<rect x="${x}" y="${172-h*k}" width="150" height="${h*k}" fill="${c}"/><text x="${x+12}" y="${172-h*k+30}" font-size="24" font-weight="600" fill="${c==='#ffc21a'?'#121412':'#fff'}">${h.toFixed(2)} m</text><text x="${x}" y="194" font-size="16" fill="#121412">${n}</text>`;
  $('#alt').setAttribute('viewBox','0 0 640 200');
  $('#alt').innerHTML=b(0,3.05,'Recámaras','#5F655E')+b(170,3.85,'Cocina y comedor','#7a4b28')+b(340,4.33,'Pasillo bajo el domo','#ffc21a')+`<g fill="#121412"><circle cx="560" cy="${172-1.62*k}" r="5"/><path d="M552 ${172-1.5*k}h16l3 28h-5v29h-12v-29h-5z"/></g><text x="528" y="194" font-size="16" fill="#121412">1.70 m</text><path d="M0 172H640" stroke="#121412" stroke-width="2"/>`}
};
const hecho=new Set(),tabs=$$('[role=tab]');
function abre(t,foco){tabs.forEach(x=>{const s=x===t;x.setAttribute('aria-selected',s);x.tabIndex=s?0:-1;$('#'+x.getAttribute('aria-controls')).hidden=!s});
 const k=t.id.slice(2);if(!hecho.has(k)){hecho.add(k);INI[k]()}if(foco)t.focus();t.scrollIntoView({block:'nearest',inline:'nearest'})}
tabs.forEach((t,i)=>{t.onclick=()=>abre(t);t.onkeydown=e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();abre(tabs[(i+d+tabs.length)%tabs.length],true)}}});
hecho.add('luz');INI.luz();

// Imagen ampliada
const lupa=$('#lupa');
$$('[data-img]').forEach(b=>b.onclick=()=>{const im=$('img',lupa);im.src=b.dataset.img;im.alt=$('img',b).alt;$('p',lupa).textContent=$('span',b).textContent;lupa.showModal()});
// Compartir
const co=$('#compartir');if(co)co.onclick=()=>{const u=document.querySelector('link[rel=canonical]').href,listo=()=>{const t=co.textContent;co.textContent='Enlace copiado';setTimeout(()=>co.textContent=t,2000)};
 if(navigator.share)navigator.share({title:document.title,url:u}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(u).then(listo)};
$('#lupa-x').onclick=()=>lupa.close();lupa.addEventListener('click',e=>{if(e.target===lupa)lupa.close()});
}
