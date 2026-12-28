/* Menú para teléfono y tableta. Toma los enlaces de la barra superior de cada página,
   así que al cambiar la barra el menú cambia solo. */
(function(){
"use strict";
var h=document.querySelector("header.top,header.nb");if(!h)return;
var nav=h.querySelector("nav"),cta=h.querySelector(".btn-sm,.nb-cta"),logo=h.querySelector("a");if(!nav||!cta)return;
var NOTA={"Cotiza":"En 3 pasos, sin compromiso","Proyectos":"Catálogo completo por estado","Cómo trabajo":"Tu casa, nivel por nivel","Recursos":"Guías gratis en PDF","Contacto":"WhatsApp y redes"};
var WA="https://wa.me/525644989020?text="+encodeURIComponent("Hola, vi tu página y quiero información para mi proyecto.");
var css=document.createElement("style");
css.textContent='.mm-b,.mm{display:none}\
@media (max-width:820px){\
.mm-g{display:flex;align-items:center;gap:10px}\
.mm-b{all:unset;box-sizing:border-box;cursor:pointer;width:46px;height:46px;border-radius:50%;border:1px solid #3A413A;background:#1B1F1B;display:grid;place-items:center;flex:none;-webkit-tap-highlight-color:transparent}\
.mm-b:focus-visible,.mm a:focus-visible{outline:2px solid #45C143;outline-offset:3px}\
.mm-b i{grid-area:1/1;width:18px;height:2px;border-radius:2px;background:#F3F1EB;transition:transform .3s cubic-bezier(.2,.8,.2,1),opacity .2s}\
.mm-b i:nth-child(1){transform:translateY(-6px)}.mm-b i:nth-child(3){transform:translateY(6px)}\
.mm-b[aria-expanded=true] i:nth-child(1){transform:rotate(45deg)}.mm-b[aria-expanded=true] i:nth-child(2){opacity:0}.mm-b[aria-expanded=true] i:nth-child(3){transform:rotate(-45deg)}\
.mm{display:flex;flex-direction:column;position:fixed;left:0;right:0;bottom:0;top:65px;z-index:90;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;background:#0D0F0D;color:#F3F1EB;padding:4px clamp(20px,5vw,56px) calc(12px + env(safe-area-inset-bottom,0px));font-family:"Work Sans",system-ui,sans-serif;visibility:hidden;opacity:0;transform:translateY(-10px);transition:opacity .22s ease,transform .3s cubic-bezier(.2,.8,.2,1),visibility 0s .3s}\
.mm.on{visibility:visible;opacity:1;transform:none;transition:opacity .22s ease,transform .3s cubic-bezier(.2,.8,.2,1)}\
.mm ul{list-style:none;margin:0;padding:0}\
.mm li a{display:grid;grid-template-columns:1fr auto;align-items:center;column-gap:14px;padding:9px 0 10px;border-bottom:1px solid #2B302B;text-decoration:none;color:#F3F1EB}\
.mm li b{font:400 clamp(26px,7.2vw,38px)/1.1 "Anton",Impact,sans-serif;text-transform:uppercase}\
.mm li span{grid-column:1;font-size:14px;line-height:1.35;color:#A9AEA5;margin-top:3px}\
.mm li svg{grid-column:2;grid-row:1/3;width:22px;height:22px;fill:none;stroke:#45C143;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}\
.mm li a[aria-current] b{color:#45C143}\
.mm-p{margin-top:auto;padding-top:16px;display:grid;gap:8px}\
.mm-w{display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:999px;background:#45C143;color:#0D0F0D;font-weight:600;font-size:16px;text-decoration:none}\
.mm-r{display:flex;justify-content:center;gap:24px;font-size:14px}\
.mm-r a{color:#D8DBD4;text-decoration:none;padding:8px 0}\
}\
@media (prefers-reduced-motion:reduce){.mm,.mm-b i{transition:none!important}}';
document.head.appendChild(css);
var g=document.createElement("div");g.className="mm-g";cta.parentNode.insertBefore(g,cta);g.appendChild(cta);
var b=document.createElement("button");b.type="button";b.className="mm-b";b.setAttribute("aria-expanded","false");b.setAttribute("aria-controls","mm");b.setAttribute("aria-label","Abrir menú");b.innerHTML="<i></i><i></i><i></i>";g.appendChild(b);
var m=document.createElement("div");m.className="mm";m.id="mm";m.setAttribute("role","dialog");m.setAttribute("aria-label","Menú");m.inert=true;
function fila(href,t,n,cur){return '<li><a href="'+href+'"'+(cur?' aria-current="page"':"")+"><b>"+t+"</b><span>"+n+'</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a></li>'}
var esInicio=h.classList.contains("top"),l=fila(esInicio?"#inicio":logo.getAttribute("href"),"Inicio","Página principal",esInicio);
nav.querySelectorAll("a").forEach(function(a){var t=a.textContent.trim();l+=fila(a.getAttribute("href"),t,NOTA[t]||"",a.hasAttribute("aria-current"))});
m.innerHTML='<nav aria-label="Menú"><ul>'+l+'</ul></nav><div class="mm-p"><a class="mm-w" href="'+WA+'" target="_blank" rel="noopener">Escribir por WhatsApp</a><div class="mm-r"><a href="https://www.instagram.com/aguilarq.studio.mx/" target="_blank" rel="noopener">Instagram</a><a href="https://www.tiktok.com/@aguilarq.studio.mx" target="_blank" rel="noopener">TikTok</a><a href="https://www.facebook.com/aguilarq.studio.mx" target="_blank" rel="noopener">Facebook</a></div></div>';
document.body.appendChild(m);
var on=false;
function pon(v,foco){
  if(v===on)return;on=v;
  if(v)m.style.top=Math.max(0,Math.round(h.getBoundingClientRect().bottom))+"px";
  m.classList.toggle("on",v);m.inert=!v;
  b.setAttribute("aria-expanded",String(v));b.setAttribute("aria-label",v?"Cerrar menú":"Abrir menú");
  if(!v&&foco)b.focus();
}
/* La página de atrás no se mueve mientras el menú está abierto (sin tocar su posición) */
function quieta(e){if(on&&(!m.contains(e.target)||m.scrollHeight<=m.clientHeight+1))e.preventDefault()}
document.addEventListener("touchmove",quieta,{passive:false});document.addEventListener("wheel",quieta,{passive:false});
b.addEventListener("click",function(){pon(!on)});
m.addEventListener("click",function(e){if(e.target.closest("a"))pon(false)});
cta.addEventListener("click",function(){pon(false)});logo.addEventListener("click",function(){pon(false)});
document.addEventListener("keydown",function(e){
  if(!on)return;
  if(e.key==="Escape"){e.preventDefault();pon(false,true)}
  else if(e.key==="Tab"){var f=[b].concat([].slice.call(m.querySelectorAll("a"))),i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus()}
});
matchMedia("(max-width:820px)").addEventListener("change",function(e){if(!e.matches)pon(false)});
addEventListener("pageshow",function(){pon(false)});
})();
