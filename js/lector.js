/* Lector de PDF. Los archivos se guardan SOLO en este dispositivo (IndexedDB), nunca se suben a internet. */
(()=>{
const $=s=>document.querySelector(s);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const abrirBD=()=>new Promise((ok,no)=>{const r=indexedDB.open('mangateca-pdf',1);r.onupgradeneeded=()=>r.result.createObjectStore('pdf');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function bd(modo,fn){const db=await abrirBD();return new Promise((ok,no)=>{const t=db.transaction('pdf',modo),q=fn(t.objectStore('pdf'));t.oncomplete=()=>{db.close();ok(q.result)};t.onerror=()=>{db.close();no(t.error)};t.onabort=()=>{db.close();no(t.error)}})}
const llave=(m,n)=>m.agregado+':'+n;
let cascada=false,obs=null,anchoCas=0,pdfjs=null,doc=null,pag=1,total=0,derecha=true,doble=false,zoom=1,tarea=0,actual=null,objUrl=null;
const guardado=(k,d)=>{try{return JSON.parse(localStorage.getItem('lector:'+k))??d}catch(e){return d}};
const poner=(k,v)=>{try{localStorage.setItem('lector:'+k,JSON.stringify(v))}catch(e){}};

async function cargarLib(){
  if(pdfjs)return pdfjs;
  pdfjs=await import('./pdfjs/pdf.min.mjs?v=1');
  pdfjs.GlobalWorkerOptions.workerSrc=new URL('./pdfjs/pdf.worker.min.mjs?v=1',import.meta.url).href;
  return pdfjs;
}
window.tienePDF=async(m,n)=>{try{return !!(await bd('readonly',s=>s.count(llave(m,n))))}catch(e){return false}};
window.quitarPDF=async(m,n)=>{await bd('readwrite',s=>s.delete(llave(m,n)))};
window.guardarPDF=async(m,n,archivo)=>{
  if(archivo.size>300e6)throw new Error('Ese PDF pesa más de 300 MB.');
  await bd('readwrite',s=>s.put(archivo,llave(m,n)));
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
};

const pantalla=el('div');pantalla.id='lector';pantalla.hidden=true;
pantalla.innerHTML=`<div class="lec-barra"><button type="button" id="lec-cerrar" aria-label="Cerrar">✕</button><b id="lec-titulo"></b>
<span class="lec-grupo"><button type="button" id="lec-cas" title="Leer en cascada"></button><button type="button" id="lec-dir" title="Sentido de lectura"></button><button type="button" id="lec-doble" title="Una o dos páginas"></button><button type="button" id="lec-menos" aria-label="Alejar">−</button><button type="button" id="lec-mas" aria-label="Acercar">＋</button></span></div>
<div id="lec-zona"><button type="button" id="lec-izq" aria-label="Página a la izquierda"></button><div id="lec-hojas"></div><button type="button" id="lec-der" aria-label="Página a la derecha"></button></div>
<div class="lec-pie"><input type="range" id="lec-barra" min="1" value="1" aria-label="Página"><span id="lec-num"></span></div><p id="lec-msg" role="status"></p>`;
document.body.append(pantalla);
const hojas=$('#lec-hojas'),msg=$('#lec-msg');

function etiquetas(){$('#lec-cas').textContent=cascada?'↔ Páginas':'↕ Cascada';pantalla.classList.toggle('cascada',cascada);$('#lec-dir').textContent=derecha?'← Manga':'Occidental →';$('#lec-doble').textContent=doble?'📖 2 págs.':'📄 1 pág.';
  $('#lec-izq').dataset.dir=derecha?'sig':'ant';$('#lec-der').dataset.dir=derecha?'ant':'sig';$('#lec-barra').style.direction=derecha&&!cascada?'rtl':'ltr'}
async function pintarCascada(){
  const mio=++tarea,zona=$('#lec-zona');if(obs){obs.disconnect();obs=null}
  const ancho=Math.floor(Math.min(zona.clientWidth,900)*zoom);anchoCas=zona.clientWidth;
  let est=1.4;try{const v=(await doc.getPage(1)).getViewport({scale:1});est=v.height/v.width}catch(e){}
  if(mio!==tarea)return;
  const items=[];for(let n=1;n<=total;n++){const d=el('div','cas-pag');d.dataset.n=n;d.style.width=ancho+'px';d.style.height=Math.floor(ancho*est)+'px';items.push(d)}
  hojas.replaceChildren(...items);msg.textContent='';
  const dpr=Math.min(devicePixelRatio||1,2),activas=new Set();
  obs=new IntersectionObserver(es=>es.forEach(async e=>{
    const d=e.target,n=+d.dataset.n;
    if(e.isIntersecting){if(activas.has(n))return;activas.add(n);
      try{const p=await doc.getPage(n),v1=p.getViewport({scale:1}),v=p.getViewport({scale:ancho/v1.width*dpr});
        const c=el('canvas');c.width=Math.floor(v.width);c.height=Math.floor(v.height);c.style.width=ancho+'px';c.style.height=Math.floor(v.height/dpr)+'px';
        await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
        if(mio!==tarea||!activas.has(n))return;d.style.height=Math.floor(v.height/dpr)+'px';d.replaceChildren(c)}
      catch(x){activas.delete(n)}
    }else if(activas.has(n)){activas.delete(n);d.replaceChildren()}
  }),{root:zona,rootMargin:'1500px 0px'});
  items.forEach(d=>obs.observe(d));
  $('#lec-num').textContent=pag+' / '+total;$('#lec-barra').value=pag;
  zona.scrollTop=items[pag-1].offsetTop-hojas.offsetTop;
}
function irCas(n){pag=Math.max(1,Math.min(total,n));const d=hojas.children[pag-1];if(d)$('#lec-zona').scrollTop=d.offsetTop-hojas.offsetTop;$('#lec-num').textContent=pag+' / '+total;poner('pag:'+actual.k,pag)}
function ajustar(){const r=$('#lec-zona').getBoundingClientRect();pantalla.style.setProperty('--lt',r.top+'px');pantalla.style.setProperty('--lb',(innerHeight-r.bottom)+'px')}
let marco=0;
$('#lec-zona').addEventListener('scroll',()=>{if(!cascada||marco)return;marco=requestAnimationFrame(()=>{marco=0;
  const z=$('#lec-zona'),y=z.scrollTop+z.clientHeight*.4;let n=1;
  for(const d of hojas.children){if(d.offsetTop-hojas.offsetTop<=y)n=+d.dataset.n;else break}
  if(n!==pag){pag=n;$('#lec-num').textContent=n+' / '+total;$('#lec-barra').value=n;poner('pag:'+actual.k,n)}})});
async function pintarPagina(){
  ajustar();
  if(cascada)return pintarCascada();
  if(obs){obs.disconnect();obs=null}
  const mio=++tarea;if(!doc)return;
  const lista=doble&&pag>1&&pag<total?[pag,pag+1]:[pag];
  $('#lec-num').textContent=(lista.length>1?lista.join('–'):pag)+' / '+total;$('#lec-barra').value=pag;
  poner('pag:'+actual.k,pag);
  const zona=$('#lec-zona'),ancho=zona.clientWidth,alto=zona.clientHeight,dpr=Math.min(devicePixelRatio||1,2),nuevas=[];
  try{
    for(const n of lista){
      const p=await doc.getPage(n);if(mio!==tarea)return;
      const v0=p.getViewport({scale:1}),disp=Math.min((ancho/lista.length)/v0.width,alto/v0.height)*zoom,v=p.getViewport({scale:disp*dpr});
      const c=el('canvas');c.width=Math.floor(v.width);c.height=Math.floor(v.height);c.style.width=Math.floor(v.width/dpr)+'px';c.style.height=Math.floor(v.height/dpr)+'px';
      await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;if(mio!==tarea)return;nuevas.push(c);
    }
    if(derecha)nuevas.reverse();
    hojas.replaceChildren(...nuevas);zona.scrollTo(0,0);msg.textContent='';
    for(const n of [Math.max(1,pag-1),Math.min(total,pag+2)])doc.getPage(n).catch(()=>{});
  }catch(e){if(mio===tarea)msg.textContent='No pude mostrar esta página.'}
}
function ir(n){pag=Math.max(1,Math.min(total,n));if(doble&&pag>1&&pag%2===1)pag--;pintarPagina()}
const mover=dir=>{const paso=doble?2:1;if(dir==='sig'){if(pag<total)ir(pag===1&&doble?2:pag+paso)}else if(pag>1)ir(pag-paso)};
document.querySelectorAll('#lec-izq,#lec-der').forEach(b=>b.onclick=()=>mover(b.dataset.dir));
$('#lec-barra').oninput=e=>cascada?irCas(+e.target.value):ir(+e.target.value);
$('#lec-cas').onclick=()=>{cascada=!cascada;poner('cascada',cascada);etiquetas();pintarPagina()};
$('#lec-dir').onclick=()=>{derecha=!derecha;poner('derecha',derecha);etiquetas();pintarPagina()};
$('#lec-doble').onclick=()=>{doble=!doble;poner('doble',doble);pintarPagina();etiquetas()};
$('#lec-mas').onclick=()=>{zoom=Math.min(3,zoom+.25);pintarPagina()};
$('#lec-menos').onclick=()=>{zoom=Math.max(.5,zoom-.25);pintarPagina()};
addEventListener('keydown',e=>{if(pantalla.hidden)return;
  if(cascada&&e.key!=='Escape'){const z=$('#lec-zona'),k={ArrowDown:100,ArrowUp:-100,PageDown:z.clientHeight*.9,PageUp:-z.clientHeight*.9,' ':z.clientHeight*.9}[e.key];if(k){e.preventDefault();z.scrollBy({top:k})}return}
  if(e.key==='Escape')cerrar();else if(e.key==='ArrowLeft')mover(derecha?'sig':'ant');else if(e.key==='ArrowRight')mover(derecha?'ant':'sig')});
let x0=null;
$('#lec-zona').addEventListener('pointerdown',e=>{x0=e.clientX});
$('#lec-zona').addEventListener('pointerup',e=>{if(x0===null)return;const d=e.clientX-x0;x0=null;if(Math.abs(d)>60&&zoom<=1)mover((d<0)===derecha?'ant':'sig')});
addEventListener('resize',()=>{if(pantalla.hidden)return;if(cascada&&Math.abs($('#lec-zona').clientWidth-anchoCas)<2)return;pintarPagina()});
function cerrar(){if(obs){obs.disconnect();obs=null}pantalla.hidden=true;document.body.style.overflow='';tarea++;hojas.replaceChildren();if(doc){doc.destroy();doc=null}if(window.pintarMangas)pintarMangas()}
$('#lec-cerrar').onclick=cerrar;

window.abrirLector=async(m,n)=>{
  const k=llave(m,n);let archivo;
  try{archivo=await bd('readonly',s=>s.get(k))}catch(e){alert('Este navegador no permite guardar PDF (¿modo privado?). Ábrelo en una ventana normal.');return false}
  if(!archivo)return false;
  actual={k,m,n};derecha=guardado('derecha',true);cascada=guardado('cascada',false);doble=guardado('doble',innerWidth>900);zoom=1;
  pantalla.hidden=false;document.body.style.overflow='hidden';$('#lec-titulo').textContent=m.titulo+' · Tomo '+n;etiquetas();msg.textContent='Abriendo…';hojas.replaceChildren();
  try{
    const lib=await cargarLib();
    doc=await lib.getDocument({data:await archivo.arrayBuffer()}).promise;
    total=doc.numPages;$('#lec-barra').max=total;pag=Math.min(guardado('pag:'+k,1),total);await pintarPagina();
  }catch(e){msg.textContent='No pude abrir este PDF. Puede estar dañado o protegido con contraseña.'}
  return true;
};
})();
