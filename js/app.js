const $=s=>document.querySelector(s);
let D=window.DATOS;
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const lineas=t=>t.split('\n').map(x=>x.trim()).filter(Boolean);
const fechaBonita=f=>f?new Date(f+'T12:00').toLocaleDateString('es-CO',{day:'numeric',month:'long',year:'numeric'}):'';
const imagen=r=>{if(r.foto){const i=el('img','img');i.src=r.foto;i.alt=r.titulo;return i}return el('div','img','💗')};
function ventana(...nodos){$('#vcont').replaceChildren(...nodos);$('#ventana').showModal()}

/* Libro */
let pag=0,hojas=[];
function armarLibro(){
  $('#escena').classList.add('ancho2');
  const tapa=el('div','cara tapa-libro');tapa.append(el('div',null,'♥'),el('div','script','Nuestra historia'),el('p',null,D.de+' & '+D.para));
  const carta=el('div','cara');carta.append(el('h2',null,'Para '+D.para),el('div','texto',D.carta),el('p','script','Con amor, '+D.de));
  const paginas=[tapa,carta];
  D.recuerdos.forEach(r=>{const p=el('div','cara'),f=el('div','polar');f.append(imagen(r));p.append(f,el('h3','script',r.titulo),el('small',null,fechaBonita(r.fecha)),el('div','texto',r.texto));paginas.push(p)});
  const fin=el('div','cara tapa-libro');fin.append(el('div','script','Y lo que falta…'),el('p',null,'💞'));paginas.push(fin);
  hojas=[];
  for(let i=0;i<paginas.length;i+=2){
    const h=el('div','hoja'),atras=paginas[i+1]||el('div','cara');atras.classList.add('atras');h.append(paginas[i],atras);
    const n=hojas.length;h.onclick=()=>ir(pag>n?n:n+1);hojas.push(h);
  }
  $('#libro').replaceChildren(...hojas);pag=Math.min(pag,hojas.length);ir(pag,true);
}
function ir(n,deGolpe){
  const antes=pag,total=hojas.length;pag=Math.max(0,Math.min(total,n));
  hojas.forEach((h,i)=>{
    const vuelta=i<pag,gira=!deGolpe&&vuelta!==(i<antes),[frente,dorso]=h.children;
    const reposo=()=>{h.style.zIndex=vuelta?i+1:total-i;frente.style.visibility=vuelta?'hidden':'';dorso.style.visibility=vuelta?'':'hidden'};
    clearTimeout(h.reloj);h.style.transition=deGolpe?'none':'';
    if(gira){frente.style.visibility=dorso.style.visibility='';h.style.zIndex=total*2+(vuelta?i:total-i);h.reloj=setTimeout(reposo,900)}else reposo();
    h.style.transform=vuelta?'rotateY(-180deg)':'rotateY(0deg)';
  });
  $('#libro').style.transform=pag===0?'translateX(-25%)':pag===total?'translateX(25%)':'';
  $('#num').textContent=(pag+1)+' / '+(total+1);
  $('#leer').hidden=!visibles().length;
}
/* Las páginas que se están viendo, para leerlas en grande */
function visibles(){return [hojas[pag-1]&&hojas[pag-1].children[1],hojas[pag]&&hojas[pag].children[0]].filter(c=>c&&c.children.length&&!c.classList.contains('tapa-libro'))}
$('#leer').onclick=()=>ventana(...visibles().flatMap(c=>[...c.children].map(x=>x.cloneNode(true))));
$('#ant').onclick=()=>ir(pag-1);$('#sig').onclick=()=>ir(pag+1);
let x0=null,deslizo=false;
$('#escena').addEventListener('pointerdown',e=>{x0=e.clientX;deslizo=false});
$('#escena').addEventListener('pointerup',e=>{const d=e.clientX-x0;if(Math.abs(d)>45){deslizo=true;ir(pag+(d<0?1:-1))}});
$('#escena').addEventListener('click',e=>{if(deslizo)e.stopPropagation()},true);

/* Resto de secciones */
function pintar(){
  document.querySelectorAll('.de').forEach(e=>e.textContent=D.de);
  document.querySelectorAll('.para').forEach(e=>e.textContent=D.para);
  armarLibro();
  $('#muro').replaceChildren(...D.recuerdos.map(r=>{const b=el('button','polar');b.append(imagen(r),el('div',null,r.titulo));b.onclick=()=>ventana(imagen(r),el('h2',null,r.titulo),el('p',null,r.texto));return b}));
  $('#muro').append(...D.albumes.map(carpeta));
  $('#dibujos').replaceChildren(...D.dibujos.map(d=>{const b=el('button','polar'),i=el('img','img');i.src=d.foto;i.alt=d.titulo;i.style.cssText='object-fit:contain;background:#fff';b.append(i,el('div',null,d.titulo));
    b.onclick=()=>{const g=el('img');g.src=d.foto;g.alt=d.titulo;ventana(el('h2',null,d.titulo),g);lluvia()};return b}));
  if($('#sin-dibujos'))$('#sin-dibujos').hidden=D.dibujos.length>0;
  $('#abre').replaceChildren(...lineas(D.abre).map(l=>{const [t,...m]=l.split('|');const b=el('button','carta');b.append(el('span',null,'💌'),t.trim());b.onclick=()=>{ventana(el('h2',null,t.trim()),el('p',null,m.join('|').trim()));lluvia()};return b}));
  $('#suyas').replaceChildren(...D.suyas.map((c,i)=>{const b=el('button','carta'),m=el('span','mini');b.style.animationDelay=i*.08+'s';
    if(c.foto){const f=el('img');f.src=c.foto;f.alt='';m.append(f)}
    b.append(m,c.titulo);if(c.fecha)b.append(el('small',null,fechaBonita(c.fecha)));
    b.onclick=()=>{const n=[el('h2',null,c.titulo)];if(c.foto){const f=el('img','hojacarta');f.src=c.foto;f.alt=c.titulo;n.push(f)}if(c.texto)n.push(el('p',null,c.texto));ventana(...n);lluvia()};return b}));
  if($('#vacio'))$('#vacio').hidden=D.suyas.length>0;
  $('#cupones').replaceChildren(...lineas(D.cupones).map(t=>{const b=el('button','giro'),d=el('div');d.append(el('p',null,'🎟️'),el('p',null,t));b.append(d);b.onclick=()=>b.classList.toggle('vuelta');return b}));
  $('#suenos').replaceChildren(...lineas(D.suenos).map(t=>{const l=el('label'),c=el('input');c.type='checkbox';try{c.checked=!!localStorage.getItem('sueno:'+t)}catch(e){}
    c.onchange=()=>{try{c.checked?localStorage.setItem('sueno:'+t,1):localStorage.removeItem('sueno:'+t)}catch(e){}if(c.checked)lluvia()};l.append(c,el('span',null,t));return l}));
  $('#canciones').replaceChildren(...lineas(D.canciones).map(l=>{const [n,u='']=l.split('|').map(x=>x.trim());const a=el(u.startsWith('http')?'a':'div','cancion',n);if(u.startsWith('http')){a.href=u;a.target='_blank';a.rel='noopener'}return a}));
  $('#canciones').prepend(...D.pistas.map(disco));marcar();
  if(window.pintarMangas)pintarMangas();
  if(window.aplicarFondoChat)aplicarFondoChat();
  $('#musica').hidden=!D.musica;if(D.musica&&$('#audio').getAttribute('src')!==D.musica)$('#audio').src=D.musica;
}
let ultima=-1;
$('#frasco').onclick=()=>{const r=lineas(D.razones);if(!r.length)return;let i;do{i=Math.random()*r.length|0}while(r.length>1&&i===ultima);ultima=i;
  const f=$('#frasco');f.classList.remove('mueve');void f.offsetWidth;f.classList.add('mueve');$('#razon').textContent=r[i];lluvia(14)};
$('#musica').onclick=()=>{const a=$('#audio');a.paused?a.play():a.pause()};
if(!window.DATOS)$('#entrada p').textContent='Hay un error en datos/datos.js. Reemplázalo por una copia correcta.';
$('#sobre').onclick=()=>{$('#sobre').classList.add('abierto');lluvia(34);if(D.musica)$('#audio').play().catch(()=>{});
  setTimeout(()=>{$('#entrada').classList.add('fuera');document.body.classList.remove('cerrado');setTimeout(()=>{$('#entrada').style.display='none'},900)},1900)};

function contar(){
  const i=new Date(D.fecha+'T00:00'),s=Math.max(0,(Date.now()-i)/1000|0)||0;
  $('#contador').replaceChildren(...[['días',s/86400|0],['horas',s/3600%24|0],['minutos',s/60%60|0],['segundos',s%60]].map(([n,v])=>{const d=el('div');d.append(el('b',null,v),el('small',null,n));return d}));
}
setInterval(contar,1000);

/* Animaciones: pétalos y corazones (ligero: sprites precalculados, tope de partículas y bucle que se apaga solo) */
const cv=$('#fx'),cx=cv.getContext('2d');let P=[],corriendo=false;
const MAX=90,EMO=['💗','💕','🌸','✨'];
const medir=()=>{cv.width=innerWidth;cv.height=innerHeight};medir();addEventListener('resize',medir);
const SPR={};EMO.forEach(t=>{const c=document.createElement('canvas');c.width=c.height=40;const k=c.getContext('2d');k.font='28px serif';k.textBaseline='middle';k.textAlign='center';k.fillText(t,20,22);SPR[t]=c});
const nuevaP=(x,y,vx,vy,t,vida)=>{if(P.length>=MAX)return;P.push({x,y,vx,vy,t,vida,s:14+Math.random()*16,g:Math.random()*6});if(!corriendo){corriendo=true;requestAnimationFrame(mover)}};
function lluvia(n=30){n=Math.min(n,36);for(let i=0;i<n;i++)nuevaP(innerWidth/2,innerHeight/2,(Math.random()-.5)*11,-Math.random()*10,EMO[i%4],100)}
let ultimoToque=0;
addEventListener('pointerdown',e=>{const t=Date.now();if(t-ultimoToque<250)return;ultimoToque=t;for(let i=0;i<3;i++)nuevaP(e.clientX,e.clientY,(Math.random()-.5)*4,-2-Math.random()*3,'💗',45)});
setInterval(()=>{if(document.hidden||P.length>=12||seccionActual==='sec-chat'||document.body.classList.contains('cerrado'))return;nuevaP(Math.random()*innerWidth,-20,0,.7+Math.random(),'🌸',1400)},1400);
function mover(){cx.clearRect(0,0,cv.width,cv.height);P=P.filter(p=>p.vida-->0&&p.y<cv.height+40);
  for(const p of P){if(p.t!=='🌸'||p.vida<130&&p.vy<0)p.vy+=.18;p.x+=p.vx+Math.sin(p.g+=.02)*.6;p.y+=p.vy;cx.globalAlpha=Math.min(1,p.vida/40)*.85;cx.drawImage(SPR[p.t],p.x-p.s/2,p.y-p.s/2,p.s,p.s)}
  if(P.length&&!document.hidden)requestAnimationFrame(mover);else{corriendo=false;cx.clearRect(0,0,cv.width,cv.height)}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&P.length&&!corriendo){corriendo=true;requestAnimationFrame(mover)}});
/* Sus cartas */
function nombreCarta(){return 'Carta '+(D.suyas.length+1)}
$('#fotosCartas').onchange=async e=>{let fallo=0;for(const f of e.target.files){try{D.suyas.push({titulo:nombreCarta(),fecha:'',texto:'',foto:await reducir(f,1600)})}catch(x){fallo++}}
  e.target.value='';guardar();pintar();automatico();if(fallo)alert('No pude leer '+fallo+' foto(s). Prueba con JPG o PNG.')};
$('#escribir').onclick=()=>{D.suyas.push({titulo:nombreCarta(),fecha:'',texto:'',foto:''});guardar();abrirEditor();$('#edc').lastElementChild.scrollIntoView()};
function editorCartas(){
  $('#edc').replaceChildren(...D.suyas.map((c,i)=>{const f=el('fieldset');
    const campo=(n,k,tipo)=>{const l=el('label',null,n),x=el(tipo==='area'?'textarea':'input');if(tipo==='date')x.type='date';if(tipo==='area')x.rows=4;x.value=c[k];x.oninput=()=>{c[k]=x.value;guardar()};l.append(x);f.append(l)};
    if(c.foto){const m=el('img');m.src=c.foto;m.alt='';m.style.maxHeight='110px';f.append(m)}
    campo('Título','titulo');campo('Fecha','fecha','date');campo('Texto (opcional)','texto','area');
    const q=el('button','btn suave','Quitar carta');q.type='button';q.onclick=()=>{if(confirm('¿Quitar esta carta?')){D.suyas.splice(i,1);guardar();editorCartas()}};
    f.append(q);return f}));
}

/* Sus dibujos */
$('#fotosDibujos').onchange=async e=>{let fallo=0;for(const f of e.target.files){try{D.dibujos.push({titulo:'Dibujo '+(D.dibujos.length+1),foto:await reducir(f,1600)})}catch(x){fallo++}}
  e.target.value='';guardar();pintar();automatico();if(fallo)alert('No pude leer '+fallo+' imagen(es). Prueba con JPG o PNG.')};
function editorDibujos(){
  $('#edd').replaceChildren(...D.dibujos.map((d,i)=>{const f=el('fieldset'),m=el('img'),l=el('label',null,'Título'),x=el('input');m.src=d.foto;m.alt='';m.style.maxHeight='110px';
    x.value=d.titulo;x.oninput=()=>{d.titulo=x.value;guardar()};l.append(x);
    const q=el('button','btn suave','Quitar dibujo');q.type='button';q.onclick=()=>{if(confirm('¿Quitar este dibujo?')){D.dibujos.splice(i,1);guardar();editorDibujos()}};
    f.append(m,l,q);return f}));
}

/* Carpetas de fotos */
async function leerFotos(lista){const ok=[];let fallo=0;for(const f of lista){try{ok.push({foto:await reducir(f)})}catch(x){fallo++}}if(fallo)alert('No pude leer '+fallo+' foto(s). Prueba con JPG o PNG.');return ok}
function cambioAlbum(){guardar();pintar();automatico()}
function carpeta(a){
  const b=el('button','polar'),g=el('div','img');g.style.cssText='display:grid;grid-template:1fr 1fr/1fr 1fr;gap:5px;padding:7px;border-radius:14px;overflow:hidden';
  a.fotos.slice(0,4).forEach(x=>{const i=el('img');i.src=x.foto;i.alt='';i.style.cssText='width:100%;height:100%;min-height:0;object-fit:cover;border-radius:7px';g.append(i)});
  b.append(g,el('div',null,'📁 '+a.titulo+' ('+a.fotos.length+')'));b.onclick=()=>abrirAlbum(a);return b;
}
function abrirAlbum(a){
  const editar=!!$('#editar'),n=[el('h2',null,a.titulo)],g=el('div');g.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:14px 0';
  a.fotos.forEach((x,i)=>{const b=el('button'),m=el('img');m.src=x.foto;m.alt=a.titulo+' '+(i+1);b.style.cssText='border:0;background:none;padding:0;aspect-ratio:1;min-width:0;overflow:hidden;border-radius:12px';m.style.cssText='width:100%;height:100%;object-fit:cover';b.append(m);b.onclick=()=>verFoto(a,i);g.append(b)});
  n.push(g);
  if(editar){
    const t=el('input');t.value=a.titulo;t.setAttribute('aria-label','Nombre de la carpeta');t.style.cssText='width:100%;font:inherit;padding:10px;border:2px solid var(--rosa1);border-radius:12px;margin-bottom:10px';
    t.oninput=()=>{a.titulo=t.value;n[0].textContent=t.value;guardar()};
    const mas=el('label','btn suave','＋ Añadir fotos'),f=el('input');f.type='file';f.accept='image/*';f.multiple=true;f.hidden=true;mas.append(f);mas.style.display='inline-block';
    f.onchange=async()=>{a.fotos.push(...await leerFotos(f.files));cambioAlbum();abrirAlbum(a)};
    const q=el('button','btn suave','Borrar carpeta');q.onclick=()=>{if(confirm('¿Borrar esta carpeta y sus fotos de la página?')){D.albumes.splice(D.albumes.indexOf(a),1);$('#ventana').close();cambioAlbum()}};
    const fila=el('div');fila.style.cssText='display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-bottom:12px';fila.append(mas,q);n.push(t,fila);
  }
  $('#vcont').replaceChildren(...n);if(!$('#ventana').open)$('#ventana').showModal();
}
function verFoto(a,i){
  const m=el('img');m.src=a.fotos[i].foto;m.alt=a.titulo;
  const fila=el('div');fila.style.cssText='display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:12px 0';
  const boton=(t,fn)=>{const b=el('button','btn suave',t);b.onclick=fn;fila.append(b)},total=a.fotos.length;
  boton('‹',()=>verFoto(a,(i+total-1)%total));boton('Volver',()=>abrirAlbum(a));boton('›',()=>verFoto(a,(i+1)%total));
  if($('#editar'))boton('Quitar foto',()=>{if(confirm('¿Quitar esta foto?')){a.fotos.splice(i,1);cambioAlbum();abrirAlbum(a)}});
  $('#vcont').replaceChildren(m,fila);
}
$('#fotosAlbum').onchange=async e=>{const fotos=await leerFotos(e.target.files);e.target.value='';if(!fotos.length)return;
  const a={titulo:'Carpeta '+(D.albumes.length+1),fotos};D.albumes.push(a);cambioAlbum();abrirAlbum(a)};
$('#ventana').addEventListener('close',()=>{if($('#editar')){pintar();automatico()}});

/* Reproductor */
let actual=null;
const P2=$('#pista');
function marcar(){document.querySelectorAll('#canciones button.cancion').forEach((b,i)=>b.classList.toggle('sonando',D.pistas[i]===actual&&!P2.paused))}
function tocar(c){
  if(actual===c){P2.paused?P2.play().catch(noSuena):P2.pause();return}
  actual=c;P2.src=c.audio;$('#barra').hidden=false;$('#sonando-titulo').textContent=c.titulo;$('#avance').value=0;$('#tiempo').textContent='';
  P2.play().catch(noSuena);
}
function noSuena(e){if(e.name!=='AbortError')alert('No se pudo reproducir. Si acabas de publicar, espera un par de minutos; si no, prueba con otro MP3.')}
P2.onplay=()=>{$('#audio').pause();marcar()};P2.onpause=marcar;
P2.onended=()=>{const i=D.pistas.indexOf(actual);if(D.pistas.length>1&&i>=0)tocar(D.pistas[(i+1)%D.pistas.length]);else marcar()};
const min=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
P2.ontimeupdate=()=>{if(!P2.duration)return;$('#avance').value=P2.currentTime/P2.duration*100;$('#tiempo').textContent=min(P2.currentTime)+' / '+min(P2.duration)};
$('#avance').oninput=e=>{if(P2.duration)P2.currentTime=e.target.value/100*P2.duration};
$('#audio').addEventListener('play',()=>P2.pause());
function disco(c){
  const d=el('div','disco'),b=el('button','cancion',c.titulo);b.onclick=()=>tocar(c);d.append(b);
  if($('#editar')){
    const fila=el('div'),boton=(t,n,fn)=>{const x=el('button','btn suave',t);x.setAttribute('aria-label',n);x.style.cssText='padding:6px 12px;margin:0 3px';x.onclick=fn;fila.append(x)};
    boton('✏️','Cambiar nombre',()=>{const t=prompt('Nombre de la canción',c.titulo);if(t&&t.trim()){c.titulo=t.trim();cambioAlbum()}});
    boton('🗑️','Quitar canción',()=>{if(!confirm('¿Quitar esta canción?'))return;D.pistas.splice(D.pistas.indexOf(c),1);if(actual===c){P2.pause();actual=null;$('#barra').hidden=true}cambioAlbum()});
    d.append(fila);
  }
  return d;
}
const leerAudio=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(/\.mp3$/i.test(f.name)?r.result.replace(/^data:[^;,]*/,'data:audio/mpeg'):r.result);r.onerror=no;r.readAsDataURL(f)});
$('#mp3Pistas').onchange=async e=>{const archivos=[...e.target.files];e.target.value='';const grandes=[];let nuevas=0;
  for(const f of archivos){if(f.size>25e6){grandes.push(f.name);continue}D.pistas.push({titulo:f.name.replace(/\.[^.]+$/,''),audio:await leerAudio(f)});nuevas++}
  if(nuevas)cambioAlbum();if(grandes.length)alert('Pesan más de 25 MB y no se subieron: '+grandes.join(', '))};

/* Secciones */
let seccionActual='sec-inicio';
function mostrar(id,desde){
  seccionActual=id;
  document.querySelectorAll('.pagina').forEach(s=>{s.hidden=s.id!==id;s.classList.remove('desde-der','desde-izq')});
  if(desde){const n=document.getElementById(id);void n.offsetWidth;n.classList.add(desde)}
  document.querySelectorAll('nav button').forEach(b=>{const activo=b.dataset.ir===id;activo?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');if(activo)b.scrollIntoView({block:'nearest',inline:'center'})});
  scrollTo({top:0,behavior:'instant'});
  moverBurbuja();
}
function moverBurbuja(){const b=$('.enlaces [aria-current]'),g=$('#burbuja');g.style.width=(b?b.offsetWidth:0)+'px';if(b)g.style.translate=b.offsetLeft+'px'}
addEventListener('resize',moverBurbuja);document.fonts.ready.then(moverBurbuja);
document.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>mostrar(b.dataset.ir));
mostrar('sec-inicio');

/* Deslizar a izquierda o derecha para pasar de sección (celular) */
(()=>{
  let ini=null;
  const orden=()=>[...new Set([...document.querySelectorAll('nav [data-ir]')].map(b=>b.dataset.ir))];
  const bloqueado=t=>{
    if(!t||!t.closest)return true;
    if(document.querySelector('dialog[open]')||(document.getElementById('lector')&&!document.getElementById('lector').hidden))return true;
    if(t.closest('input,textarea,select,audio,video,#escena,nav,#chat-enviar,#chat-grabando,[data-no-deslizar]'))return true;
    for(let e=t;e&&e!==document.body;e=e.parentElement){const o=getComputedStyle(e).overflowX;if((o==='auto'||o==='scroll')&&e.scrollWidth>e.clientWidth+2)return true}
    return false;
  };
  addEventListener('touchstart',e=>{ini=e.touches.length===1&&!bloqueado(e.target)?{x:e.touches[0].clientX,y:e.touches[0].clientY,t:Date.now()}:null},{passive:true});
  addEventListener('touchmove',e=>{if(e.touches.length>1)ini=null},{passive:true});
  addEventListener('touchend',e=>{
    if(!ini)return;const p=e.changedTouches[0],dx=p.clientX-ini.x,dy=p.clientY-ini.y,dt=Date.now()-ini.t;ini=null;
    if(Math.abs(dx)<70||Math.abs(dx)<Math.abs(dy)*1.7||dt>800)return;
    if(window.visualViewport&&visualViewport.scale>1.05)return;
    const lista=orden(),i=lista.indexOf(seccionActual),sig=i+(dx<0?1:-1);
    if(i<0||sig<0||sig>=lista.length)return;
    mostrar(lista[sig],dx<0?'desde-der':'desde-izq');
  },{passive:true});
})();

/* Editor y guardado */
function bd(modo,fn){return new Promise((ok,no)=>{const r=indexedDB.open('nuestro-rincon',1);r.onupgradeneeded=()=>r.result.createObjectStore('b');r.onerror=()=>no(r.error);
  r.onsuccess=()=>{const t=r.result.transaction('b',modo),q=fn(t.objectStore('b'));t.oncomplete=()=>ok(q.result);t.onerror=()=>no(t.error)}})}
let espera;
let sucio=false;
function guardar(){sucio=true;D.version=Date.now();clearTimeout(espera);espera=setTimeout(async()=>{
  try{await bd('readwrite',s=>s.put(D,'borrador'));$('#estado').textContent='Borrador guardado en este dispositivo ✓ (falta publicarlo)'}
  catch(e){$('#estado').textContent='No se pudo guardar el borrador. Publica o descarga un respaldo antes de cerrar.'}},400)}
function editores(){
  $('#eds').replaceChildren(...D.recuerdos.map((r,i)=>{const f=el('fieldset');
    const campo=(n,k,tipo)=>{const l=el('label',null,n),c=el(tipo==='area'?'textarea':'input');if(tipo==='date')c.type='date';c.value=r[k];c.oninput=()=>{r[k]=c.value;guardar()};l.append(c);f.append(l)};
    campo('Título','titulo');campo('Fecha','fecha','date');campo('¿Qué pasó?','texto','area');
    const l=el('label',null,r.foto?'Cambiar foto (ya hay una ✓)':'Foto'),a=el('input');a.type='file';a.accept='image/*';
    a.onchange=async()=>{if(!a.files[0])return;try{r.foto=await reducir(a.files[0]);guardar();editores()}catch(e){alert('No pude leer esa foto. Prueba con una JPG o PNG.')}};l.append(a);
    const q=el('button','btn suave','Quitar recuerdo');q.type='button';q.onclick=()=>{if(confirm('¿Quitar este recuerdo?')){D.recuerdos.splice(i,1);guardar();editores()}};
    f.append(l,q);return f}));
}
async function reducir(archivo,max=1100){const b=await createImageBitmap(archivo),k=Math.min(1,max/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.78)}
document.querySelectorAll('[data-k]').forEach(c=>c.oninput=()=>{D[c.dataset.k]=c.value;guardar()});
const abrirEditor=()=>$('#editar').onclick();
$('#editar').onclick=()=>{editorCartas();editorDibujos();document.querySelectorAll('[data-k]').forEach(c=>c.value=D[c.dataset.k]);editores();$('#editor').showModal()};
$('#nuevo').onclick=()=>{D.recuerdos.push({titulo:'Nuevo recuerdo',fecha:'',texto:'',foto:''});guardar();editores()};
$('#mp3').onchange=e=>{const f=e.target.files[0];if(!f)return;if(f.size>6e6)return alert('Elige un MP3 de menos de 6 MB');const r=new FileReader();r.onload=()=>{D.musica=r.result;guardar()};r.readAsDataURL(f)};
$('#listo').onclick=()=>$('#editor').close();
$('#editor').addEventListener('close',()=>{pintar();contar();automatico()});
/* Respaldo */
$('#respaldo').onclick=()=>{const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(D)],{type:'application/json'}));a.download='respaldo-nuestro-rincon.json';document.body.append(a);a.click();a.remove()};
$('#cargar').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{let t=await f.text();if(f.name.endsWith('.html'))t=new DOMParser().parseFromString(t,'text/html').querySelector('#datos').textContent;
    const n=JSON.parse(t);if(!Array.isArray(n.recuerdos))throw 0;n.suyas=n.suyas||[];n.dibujos=n.dibujos||[];n.albumes=n.albumes||[];n.pistas=n.pistas||[];delete n.regalo;D=n;guardar();$('#editor').close();$('#editar').onclick();$('#estado').textContent='Respaldo cargado ✓'}
  catch(x){$('#estado').textContent='Ese archivo no es un respaldo válido.'}};

/* Publicar en GitHub: las fotos y la música se guardan como archivos en sus carpetas */
const EXT={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','audio/mpeg':'mp3','audio/mp3':'mp3','audio/mp4':'m4a','audio/x-m4a':'m4a','audio/ogg':'ogg','audio/wav':'wav'};
async function separar(url,carpeta){
  const m=/^data:([^;,]+);base64,(.*)$/.exec(url||'');if(!m)return null;
  const h=await crypto.subtle.digest('SHA-1',new TextEncoder().encode(m[2]));
  const nombre=[...new Uint8Array(h)].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('');
  return {ruta:carpeta+'/'+nombre+'.'+(EXT[m[1]]||'bin'),base64:m[2]};
}
let publicando=false,pendiente=false,relojAviso;
function aviso(t,fijo){const a=$('#aviso');a.textContent=t;a.hidden=false;clearTimeout(relojAviso);if(!fijo)relojAviso=setTimeout(()=>a.hidden=true,7000)}
function automatico(){if(sucio&&$('#gh-recordar').checked&&$('#gh-token').value)publicar()}
function recordar(){try{
  if($('#gh-recordar').checked)localStorage.setItem('github-rincon',JSON.stringify([$('#gh-usuario').value.trim(),$('#gh-repo').value.trim(),$('#gh-token').value.trim()]));
  else localStorage.removeItem('github-rincon')}catch(e){}}
$('#gh-recordar').onchange=recordar;
$('#publicar').onclick=()=>publicar();
async function publicar(){
  if(publicando){pendiente=true;return}
  const usuario=$('#gh-usuario').value.trim(),repo=$('#gh-repo').value.trim(),token=$('#gh-token').value.trim(),estado=(t,fin)=>{$('#estado').textContent=t;if(!$('#editor').open)aviso(t,!fin)};
  if(!usuario||!repo||!token)return estado('Completa tu usuario, el repositorio y el token.',true);
  const boton=$('#publicar');boton.disabled=true;publicando=true;sucio=false;
  const api=async(ruta,cuerpo,metodo,intento=0)=>{
    const r=await fetch(`https://api.github.com/repos/${encodeURIComponent(usuario)}/${encodeURIComponent(repo)}${ruta}`,{method:metodo||(cuerpo?'POST':'GET'),cache:'no-store',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'},body:cuerpo&&JSON.stringify(cuerpo)});
    if((r.status===403||r.status===429)&&intento<4){const t=await r.clone().text();
      if(/rate limit|abuse/i.test(t)){const s=+r.headers.get('retry-after')||60;estado('GitHub pide una pausa. Sigo en '+s+' segundos, no cierres la página…');await new Promise(ok=>setTimeout(ok,s*1000));return api(ruta,cuerpo,metodo,intento+1)}}
    if(!r.ok)throw new Error(r.status===401?'El token no es válido o ya venció.':r.status===404?'No encontré el repositorio, o el token no tiene permiso sobre él.':r.status===403?'Al token le falta el permiso "Contents: Read and write".':'GitHub respondió con el error '+r.status+'.');
    return r.json()};
  try{
    estado('Conectando con GitHub…');
    const rama=(await api('')).default_branch;
    const ultimo=(await api('/git/ref/heads/'+rama)).object.sha;
    const base=(await api('/git/commits/'+ultimo)).tree.sha;
    const copia=JSON.parse(JSON.stringify(D));copia.version=Date.now();
    const lista=[...copia.recuerdos.map(r=>[r,'foto','fotos']),...copia.suyas.map(c=>[c,'foto','cartas']),...copia.dibujos.map(d=>[d,'foto','dibujos']),...copia.albumes.flatMap(a=>a.fotos.map(x=>[x,'foto','fotos'])),...copia.pistas.map(c=>[c,'audio','musica']),...(copia.fondoChat?[[copia.fondoChat,'img','fondo']]:[]),...(copia.mangas||[]).flatMap(m=>Object.values(m.tomos).map(t=>[t,'foto','mangas'])),[copia,'musica','musica']];
    const arbol=[],hechos=new Set();
    const subidos=new Set(((await api('/git/trees/'+base+'?recursive=1')).tree||[]).map(x=>x.path));
    for(const [obj,clave,carpeta] of lista){
      const a=await separar(obj[clave],carpeta);if(!a)continue;obj[clave]=a.ruta;
      if(hechos.has(a.ruta)||subidos.has(a.ruta))continue;hechos.add(a.ruta);
      estado('Subiendo archivo '+hechos.size+'…');
      const blob=await api('/git/blobs',{content:a.base64,encoding:'base64'});
      arbol.push({path:a.ruta,mode:'100644',type:'blob',sha:blob.sha});
      if(hechos.size>30)await new Promise(ok=>setTimeout(ok,800));
    }
    arbol.push({path:'datos/datos.js',mode:'100644',type:'blob',content:'window.DATOS = '+JSON.stringify(copia,null,2)+';\n'});
    estado('Guardando cambios…');
    const tree=await api('/git/trees',{base_tree:base,tree:arbol});
    const commit=await api('/git/commits',{message:'Actualizar recuerdos',tree:tree.sha,parents:[ultimo]});
    await api('/git/refs/heads/'+rama,{sha:commit.sha},'PATCH');
    D.version=copia.version;clearTimeout(espera);await bd('readwrite',s=>s.put(D,'borrador')).catch(()=>{});
    recordar();if(!$('#gh-recordar').checked)$('#gh-token').value='';estado('¡Publicado! ✓ La página se actualiza en uno o dos minutos.',true);
  }catch(e){sucio=true;pendiente=false;estado('No se pudo publicar. '+(e instanceof TypeError?'Revisa tu conexión a internet.':e.message),true)}
  finally{boton.disabled=false;publicando=false;if(pendiente){pendiente=false;automatico()}}
}

/* En internet, el editor solo aparece si la dirección termina en ?editar */
const puedeEditar=location.protocol==='file:'||new URLSearchParams(location.search).has('editar');
if(location.hostname.endsWith('.github.io')){$('#gh-usuario').value=location.hostname.split('.')[0];$('#gh-repo').value=location.pathname.split('/')[1]||location.hostname}

(async()=>{
  if(!puedeEditar){$('#editar').remove();$('#subir').remove();$('#subir-dibujos').remove();$('#subir-album').remove();$('#subir-pistas').remove()}
  else try{const b=await bd('readonly',s=>s.get('borrador'));if(b&&b.version>D.version)D=b}catch(e){}
  if(puedeEditar)try{const g=JSON.parse(localStorage.getItem('github-rincon'));if(g){$('#gh-usuario').value=g[0];$('#gh-repo').value=g[1];$('#gh-token').value=g[2];$('#gh-recordar').checked=true}}catch(e){}
  D.suyas=D.suyas||[];D.dibujos=D.dibujos||[];D.albumes=D.albumes||[];D.pistas=D.pistas||[];
  pintar();contar();
})();
