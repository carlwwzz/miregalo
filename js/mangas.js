/* Mangateca. Usa las funciones de app.js: D, $, el, guardar, reducir, automatico, lluvia */
(()=>{
let abierta=null,buscar='',filtro='Todas',orden='nombre';
const editable=()=>!!$('#editar');
const ESTADOS=['Pendiente','Leyendo','Terminado'],TOMO=['Lo tenemos','Leído','Lo queremos'];
const numeros=m=>{const n=Math.max(+m.total||0,...Object.keys(m.tomos).map(Number),0);return Array.from({length:n},(_,i)=>i+1)};
const portada=m=>{const k=Object.keys(m.tomos).map(Number).sort((a,b)=>a-b).find(n=>m.tomos[n].foto);return k?m.tomos[k].foto:''};
const tengo=m=>Object.values(m.tomos).filter(t=>t.estado==='Lo tenemos'||t.estado==='Leído').length;
const nota=m=>((+m.nota1||0)+(+m.nota2||0))/((m.nota1?1:0)+(m.nota2?1:0)||1);
function tapa(src,texto){
  const t=el('span','tomo-tapa');
  if(src){const i=el('img');i.src=src;i.alt=texto;i.loading='lazy';t.append(i)}else t.append(el('span',null,texto));
  return t;
}
function boton(texto,fn,cls='btn suave'){const b=el('button',cls,texto);b.type='button';b.onclick=fn;return b}
function archivos(texto,fn,varios=true,cls='btn'){
  const l=el('label',cls,texto),i=el('input');i.type='file';i.accept='image/*';i.multiple=varios;i.hidden=true;l.append(i);l.style.display='inline-block';
  i.onchange=()=>{const f=[...i.files];i.value='';if(f.length)fn(f)};return l;
}
async function ponerPortadas(m,lista){
  lista.sort((a,b)=>a.name.localeCompare(b.name,'es',{numeric:true}));
  let n=1,fallo=0;
  for(const f of lista){
    while(m.tomos[n]&&m.tomos[n].foto)n++;
    try{const foto=await reducir(f,800);m.tomos[n]={estado:'Lo tenemos',...m.tomos[n],foto};n++}catch(e){fallo++}
  }
  if(fallo)alert('No pude leer '+fallo+' imagen(es). Prueba con JPG o PNG.');
  guardar();pintarMangas();automatico();
}

function lista(){
  const vis=D.mangas.filter(m=>(m.titulo+' '+m.autor+' '+m.genero).toLowerCase().includes(buscar.toLowerCase())&&(filtro==='Todas'||(filtro==='Favoritas'?m.fav:m.estado===filtro)));
  vis.sort(orden==='nota'?(a,b)=>nota(b)-nota(a):orden==='reciente'?(a,b)=>b.agregado-a.agregado:(a,b)=>a.titulo.localeCompare(b.titulo,'es'));
  $('#manga-cuenta').textContent=D.mangas.length+(D.mangas.length===1?' obra · ':' obras · ')+D.mangas.reduce((s,m)=>s+tengo(m),0)+' tomos en la colección';
  $('#manga-lista').replaceChildren(...(vis.length?vis.map(m=>{
    const b=boton('',()=>{abierta=m;pintarMangas();$('#sec-mangas').scrollIntoView()},'obra');
    b.append(tapa(portada(m),m.titulo),el('b',null,(m.fav?'💗 ':'')+m.titulo),el('small',null,tengo(m)+' de '+numeros(m).length+' tomos · '+m.estado));return b;
  }):[el('p','sub',D.mangas.length?'No hay obras con ese filtro.':'Aún no hay obras en la estantería 📚')]));
}

function verTomo(m,n){
  const t=m.tomos[n]||{},todos=numeros(m),i=todos.indexOf(n),nodos=[el('h2',null,m.titulo),el('p',null,'Tomo '+n)];
  nodos.push(tapa(t.foto,'Tomo '+n));nodos[2].classList.add('grande');
  const fila=el('div','manga-fila');
  if(i>0)fila.append(boton('‹ Anterior',()=>verTomo(m,todos[i-1])));
  if(i<todos.length-1)fila.append(boton('Siguiente ›',()=>verTomo(m,todos[i+1])));
  nodos.push(fila);
  const lector=el('div','manga-fila');nodos.push(lector);
  (window.tienePDF?tienePDF(m,n):Promise.resolve(false)).then(si=>{
    if(si){lector.append(boton('📖 Leer',async()=>{$('#ventana').close();await abrirLector(m,n)},'btn'),boton('Quitar mi PDF',async()=>{if(confirm('¿Quitar el PDF de este dispositivo?')){await quitarPDF(m,n);verTomo(m,n)}}))}
    else{const l=archivos('📂 Cargar PDF de este tomo',async([f])=>{try{await guardarPDF(m,n,f);verTomo(m,n)}catch(x){alert(x.message||'No se pudo guardar el PDF en este dispositivo.')}},false,'btn');l.querySelector('input').accept='application/pdf,.pdf';lector.append(l,el('small',null,'Se guarda solo en este dispositivo, no se sube a internet.'))}
  });
  if(editable()){
    const e=el('div','manga-fila');
    TOMO.forEach(x=>e.append(boton(x,()=>{m.tomos[n]={...m.tomos[n],estado:t.estado===x?'':x};guardar();pintarMangas();verTomo(m,n);if(x==='Leído')lluvia(14)},t.estado===x?'btn':'btn suave')));
    e.append(archivos(t.foto?'Cambiar portada':'Subir portada',async([f])=>{try{const foto=await reducir(f,800);m.tomos[n]={estado:'Lo tenemos',...m.tomos[n],foto};guardar();pintarMangas();verTomo(m,n);automatico()}catch(x){alert('No pude leer esa imagen.')}},false,'btn suave'));
    nodos.push(e);
  }else if(t.estado)nodos.push(el('p',null,t.estado));
  $('#vcont').replaceChildren(...nodos);if(!$('#ventana').open)$('#ventana').showModal();
}

function campo(m,nombre,clave,tipo,opciones){
  const l=el('label',null,nombre),c=el(tipo==='area'?'textarea':tipo==='lista'?'select':'input');
  if(tipo==='lista')opciones.forEach(([v,t])=>{const o=el('option',null,t);o.value=v;c.append(o)});
  if(tipo==='numero'){c.type='number';c.min=0;c.max=500}
  c.value=m[clave]??'';c.onchange=()=>{m[clave]=c.value;guardar();pintarMangas()};l.append(c);return l;
}
function detalle(m){
  const d=$('#manga-detalle');
  const cab=el('div','manga-cab'),info=el('div');
  info.append(el('h2',null,m.titulo),el('p',null,[m.autor,m.genero].filter(Boolean).join(' · ')),el('p',null,tengo(m)+' de '+numeros(m).length+' tomos · '+m.estado));
  const estrellas=(n,v)=>v?el('p',null,n+': '+'★'.repeat(+v)+'☆'.repeat(5-v)):null;
  info.append(...[estrellas(D.de,m.nota1),m.comentario1&&el('p','manga-nota','“'+m.comentario1+'”'),estrellas(D.para,m.nota2),m.comentario2&&el('p','manga-nota','“'+m.comentario2+'”'),m.sinopsis&&el('p',null,m.sinopsis)].filter(Boolean));
  if(/^https?:\/\//.test(m.enlace||'')){const a=el('a','btn','Leer en sitio oficial');a.href=m.enlace;a.target='_blank';a.rel='noopener';info.append(a)}
  cab.append(tapa(portada(m),m.titulo),info);
  const estante=el('div','manga-estante');
  numeros(m).forEach(n=>{const t=m.tomos[n]||{},b=boton('',()=>verTomo(m,n),'obra'+(t.foto?'':' falta'));b.append(tapa(t.foto,'Tomo '+n),el('b',null,'Tomo '+n),el('small',null,t.estado||' '));estante.append(b)});
  const nodos=[boton('← Volver a la estantería',()=>{abierta=null;pintarMangas();automatico()}),cab];
  if(editable()){
    const acciones=el('div','manga-fila');
    acciones.append(archivos('＋ Subir portadas',f=>ponerPortadas(m,f)),boton(m.fav?'💗 Favorita':'🤍 Marcar favorita',()=>{m.fav=!m.fav;guardar();pintarMangas()}));
    nodos.push(acciones);
  }
  nodos.push(estante);
  if(editable()){
    const f=el('details','manga-ficha'),notas=[['','Sin calificar'],...[1,2,3,4,5].map(x=>[x,'★'.repeat(x)])];
    f.open=d.querySelector('details')?.open||false;
    f.append(el('summary',null,'✏️ Editar ficha'),campo(m,'Nombre','titulo'),campo(m,'Autor','autor'),campo(m,'Género','genero'),campo(m,'Total de tomos','total','numero'),
      campo(m,'Estado','estado','lista',ESTADOS.map(x=>[x,x])),campo(m,'Sinopsis','sinopsis','area'),campo(m,'Enlace oficial','enlace'),
      campo(m,'Calificación de '+D.de,'nota1','lista',notas),campo(m,'Comentario de '+D.de,'comentario1','area'),
      campo(m,'Calificación de '+D.para,'nota2','lista',notas),campo(m,'Comentario de '+D.para,'comentario2','area'),
      boton('Borrar obra',()=>{if(!confirm('¿Borrar "'+m.titulo+'" y sus tomos?'))return;D.mangas.splice(D.mangas.indexOf(m),1);abierta=null;guardar();pintarMangas();automatico()}));
    nodos.push(f);
  }
  d.replaceChildren(...nodos);
}

window.pintarMangas=function(){
  D.mangas=D.mangas||[];
  if(abierta&&!D.mangas.includes(abierta))abierta=null;
  $('#manga-inicio').hidden=!!abierta;$('#manga-detalle').hidden=!abierta;
  if(abierta)detalle(abierta);else lista();
  if(!editable()&&$('#manga-nueva'))$('#manga-nueva').remove();
};

$('#manga-buscar').oninput=e=>{buscar=e.target.value;lista()};
$('#manga-orden').onchange=e=>{orden=e.target.value;lista()};
document.querySelectorAll('#manga-filtros button').forEach(b=>b.onclick=()=>{filtro=b.textContent;document.querySelectorAll('#manga-filtros button').forEach(x=>x.className=x===b?'btn':'btn suave');lista()});
$('#manga-azar').onclick=()=>{const p=D.mangas.filter(m=>m.estado==='Pendiente');if(!p.length)return alert('No hay obras pendientes.');abierta=p[Math.random()*p.length|0];pintarMangas();lluvia(30)};
$('#manga-crear')&&($('#manga-crear').onclick=()=>{
  const t=prompt('Nombre de la obra');if(!t||!t.trim())return;
  abierta={titulo:t.trim(),autor:'',genero:'',sinopsis:'',total:'',estado:'Pendiente',fav:false,enlace:'',nota1:'',nota2:'',comentario1:'',comentario2:'',agregado:Date.now(),tomos:{}};
  D.mangas.push(abierta);guardar();pintarMangas();
});
document.querySelectorAll('nav [data-ir]').forEach(b=>b.addEventListener('click',()=>{if(editable())automatico()}));
pintarMangas();
})();
