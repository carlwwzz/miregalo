import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,signInWithEmailAndPassword,onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,collection,addDoc,deleteDoc,doc,setDoc,query,orderBy,limitToLast,onSnapshot,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

// Estos datos son públicos por diseño. Lo que protege el chat son las cuentas y las reglas de Firestore.
const app=initializeApp({
  apiKey:'AIzaSyAdKrRlWDtSmjS897HlypXHEMraeagS8PE',
  authDomain:'miregalo-77c2b.firebaseapp.com',
  projectId:'miregalo-77c2b',
  storageBucket:'miregalo-77c2b.firebasestorage.app',
  messagingSenderId:'89281390386',
  appId:'1:89281390386:web:9041b7190f23dbcabc592b'
});
const auth=getAuth(app),db=getFirestore(app);
const $=s=>document.querySelector(s);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const log=$('#chat-log'),texto=$('#chat-texto'),estado=$('#chat-estado');
const bajar=()=>{log.scrollTop=log.scrollHeight};
let escuchas=[],perfiles={},ultimo=null;

const audios=new Map();

/* Fotos y audios: van dentro del mensaje, comprimidos (Firestore admite hasta 1 MB por mensaje) */
function enviar(extra){
  if(!auth.currentUser)return Promise.resolve();estado.textContent='';
  return addDoc(collection(db,'chat'),{de:miCorreo(),texto:'',cuando:serverTimestamp(),...extra})
    .catch(e=>{estado.textContent=e.code==='permission-denied'?'No se envió: actualiza las reglas en Firebase.':'No se envió. Inténtalo de nuevo.';throw e});
}
async function comprimir(f){
  const b=await createImageBitmap(f);let lado=1280,q=.8,url;
  do{const k=Math.min(1,lado/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.max(1,b.width*k);c.height=Math.max(1,b.height*k);
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);url=c.toDataURL('image/jpeg',q);lado*=.8;q-=.05}
  while(url.length>500000&&lado>300);
  return url;
}
$('#chat-foto').onchange=async e=>{const fotos=[...e.target.files];e.target.value='';
  for(const f of fotos){let imagen;try{imagen=await comprimir(f)}catch(x){estado.textContent='No pude leer esa imagen. Prueba con JPG o PNG.';continue}
    enviar({imagen}).catch(()=>{})}};

let grabacion=null,pidiendo=false;
function terminar(mandar){if(!grabacion)return;grabacion.mandar=mandar;if(grabacion.rec.state!=='inactive')grabacion.rec.stop()}
$('#chat-mic').onclick=async()=>{
  if(grabacion||pidiendo)return;pidiendo=true;estado.textContent='';
  try{
    const flujo=await navigator.mediaDevices.getUserMedia({audio:true}),usuario=auth.currentUser;
    const tipo=['audio/mp4;codecs=mp4a.40.2','audio/webm;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
    const rec=new MediaRecorder(flujo,{...(tipo&&{mimeType:tipo}),audioBitsPerSecond:32000}),partes=[];let peso=0,seg=0;
    const g=grabacion={rec,mandar:false};
    const reloj=setInterval(()=>{seg++;$('#grab-tiempo').textContent='0:'+String(seg).padStart(2,'0');if(seg>=59)terminar(true)},1000);
    rec.ondataavailable=e=>{partes.push(e.data);peso+=e.data.size;if(peso>550000)terminar(true)};
    rec.onstop=()=>{clearInterval(reloj);flujo.getTracks().forEach(t=>t.stop());grabacion=null;$('#chat-grabando').hidden=true;$('#chat-enviar').hidden=false;
      if(!g.mandar||auth.currentUser!==usuario)return;
      const r=new FileReader();r.onload=()=>{const audio=r.result;
        if(audio.length>900000){estado.textContent='El audio quedó muy pesado. Graba uno más corto.';return}enviar({audio}).catch(()=>{})};
      r.readAsDataURL(new Blob(partes,{type:(rec.mimeType||'audio/webm').split(';')[0]}))};
    $('#grab-tiempo').textContent='0:00';$('#chat-enviar').hidden=true;$('#chat-grabando').hidden=false;rec.start(1000);
  }catch(x){estado.textContent='No pude usar el micrófono. Permite el acceso en tu navegador.'}
  finally{pidiendo=false}
};
$('#grab-enviar').onclick=()=>terminar(true);$('#grab-cancelar').onclick=()=>terminar(false);

/* Perfiles */
const miCorreo=()=>auth.currentUser.email;
function datos(correo){
  const p=perfiles[correo]||{};
  return {nombre:p.nombre||(correo===miCorreo()?'Yo':'Mi amor'),foto:p.foto||''};
}
function avatar(correo,clase=''){
  const {foto,nombre}=datos(correo);
  if(foto){const i=el('img','avatar '+clase);i.src=foto;i.alt=nombre;i.title='Ver foto';
    i.onclick=e=>{e.stopPropagation();const g=el('img','foto-perfil');g.src=foto;g.alt=nombre;$('#vcont').replaceChildren(el('h2',null,nombre),g);$('#ventana').showModal()};return i}
  return el('span','avatar '+clase,nombre.trim().charAt(0).toUpperCase()||'💗');
}
/* La otra persona: quien escribió el último mensaje que no es mío; si no hay, el otro perfil */
const elOtro=()=>{const de=ultimo&&ultimo.docs.map(d=>d.data().de).reverse().find(c=>c&&c!==miCorreo());return de||Object.keys(perfiles).find(c=>c!==miCorreo())||''};
function cabecera(){
  const c=elOtro();
  $('#chat-otro').replaceChildren(avatar(c,'cabeza'),el('b',null,datos(c).nombre));
  $('#chat-yo').replaceChildren(avatar(miCorreo()));
}
let fotoNueva='';
function vista(){const n=$('#perfil-nombre').value.trim()||'Yo';
  if(fotoNueva){const i=el('img','avatar grande');i.src=fotoNueva;i.alt='';$('#perfil-vista').replaceChildren(i)}else $('#perfil-vista').replaceChildren(el('span','avatar grande',n.charAt(0).toUpperCase()))}
$('#chat-yo').onclick=()=>{const p=perfiles[miCorreo()]||{};$('#perfil-nombre').value=p.nombre||'';fotoNueva=p.foto||'';$('#perfil-error').textContent='';vista();$('#perfil').showModal()};
$('#perfil-nombre').oninput=vista;
$('#perfil-foto').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const b=await createImageBitmap(f),lado=Math.min(b.width,b.height),c=document.createElement('canvas');c.width=c.height=192;
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,192,192);x.drawImage(b,(b.width-lado)/2,(b.height-lado)/2,lado,lado,0,0,192,192);
    fotoNueva=c.toDataURL('image/jpeg',.82);$('#perfil-error').textContent='';vista()}
  catch(x){$('#perfil-error').textContent='No pude leer esa foto. Prueba con JPG o PNG.'}};
$('#perfil-form').onsubmit=async e=>{e.preventDefault();
  const nombre=$('#perfil-nombre').value.trim();if(!nombre){$('#perfil-error').textContent='Escribe un nombre.';return}
  $('#perfil-error').textContent='Guardando…';
  try{await setDoc(doc(db,'perfiles',miCorreo()),{nombre,foto:fotoNueva});$('#perfil').close()}
  catch(x){$('#perfil-error').textContent=x.code==='permission-denied'?'Falta actualizar las reglas en Firebase.':'No se pudo guardar. Inténtalo de nuevo.'}};
$('#perfil-cerrar').onclick=()=>$('#perfil').close();

function pintar(snap){
  ultimo=snap;cabecera();
  let dia='';
  const nodos=snap.docs.flatMap(d=>{
    const m=d.data({serverTimestamps:'estimate'}),fecha=m.cuando?m.cuando.toDate():new Date(),mio=m.de===auth.currentUser.email;
    const out=[],hoy=fecha.toLocaleDateString('es-CO',{day:'numeric',month:'long',year:'numeric'});
    if(hoy!==dia){dia=hoy;out.push(el('div','chat-dia',hoy))}
    const b=el('div','burbuja-chat'+(mio?' mio':''));
    if(m.imagen){const i=el('img','chat-img');i.src=m.imagen;i.alt='Imagen';i.onload=bajar;
      i.onclick=()=>{const g=el('img');g.src=m.imagen;g.alt='Imagen';$('#vcont').replaceChildren(g);$('#ventana').showModal()};b.append(i)}
    if(m.audio){let a=audios.get(d.id);if(!a){a=el('audio');a.controls=true;a.preload='metadata';a.src=m.audio;audios.set(d.id,a)}b.append(a)}
    if(m.texto)b.append(el('span',null,m.texto));
    const pie=el('small',null,fecha.toLocaleTimeString('es-CO',{hour:'numeric',minute:'2-digit'})+(d.metadata.hasPendingWrites?' · enviando…':''));
    if(mio){const q=el('button',null,'Borrar');q.type='button';q.onclick=()=>{if(confirm('¿Borrar este mensaje para los dos?'))deleteDoc(doc(db,'chat',d.id)).catch(()=>alert('No se pudo borrar.'))};pie.append(q)}
    b.append(pie);
    if(mio)out.push(b);else{const f=el('div','fila-chat');f.append(avatar(m.de),b);out.push(f)}
    return out;
  });
  log.replaceChildren(...(nodos.length?nodos:[el('p','chat-dia','Escribe el primer mensaje 💌')]));
  bajar();
}

onAuthStateChanged(auth,u=>{
  terminar(false);audios.clear();escuchas.forEach(f=>f());escuchas=[];perfiles={};ultimo=null;
  log.replaceChildren();estado.textContent='';
  $('#chat-entrar').hidden=!!u;$('#chat-caja').hidden=!u;
  $('#sec-chat').classList.toggle('dentro',!!u);
  if(!u){if($('#perfil').open)$('#perfil').close();return}
  cabecera();
  escuchas.push(onSnapshot(collection(db,'perfiles'),s=>{perfiles=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));if(ultimo)pintar(ultimo);else cabecera()},
    ()=>{estado.textContent='Para ver nombres y fotos, actualiza las reglas en Firebase.'}));
  escuchas.push(onSnapshot(query(collection(db,'chat'),orderBy('cuando'),limitToLast(80)),{includeMetadataChanges:true},pintar,
    e=>{estado.textContent=e.code==='permission-denied'?'Esta cuenta no tiene permiso. Revisa las reglas de Firestore.':'No se pudo cargar el chat. Revisa tu conexión y recarga.'}));
});

$('#chat-entrar').onsubmit=async e=>{
  e.preventDefault();
  const aviso=$('#chat-error');aviso.textContent='Entrando…';
  try{await signInWithEmailAndPassword(auth,$('#chat-correo').value.trim(),$('#chat-clave').value);$('#chat-clave').value='';aviso.textContent=''}
  catch(x){aviso.textContent=x.code==='auth/network-request-failed'?'Revisa tu conexión a internet.':x.code==='auth/too-many-requests'?'Demasiados intentos. Espera unos minutos.':'No se pudo entrar. Revisa el correo y la contraseña.'}
};
$('#chat-enviar').onsubmit=e=>{
  e.preventDefault();
  const t=texto.value.trim();if(!t||!auth.currentUser)return;
  texto.value='';ajustarTexto();estado.textContent='';
  addDoc(collection(db,'chat'),{de:auth.currentUser.email,texto:t,cuando:serverTimestamp()})
    .catch(()=>{estado.textContent='El mensaje no se envió. Inténtalo de nuevo.';if(!texto.value)texto.value=t});
};
function ajustarTexto(){texto.style.height='auto';texto.style.height=Math.min(texto.scrollHeight,120)+'px'}
texto.addEventListener('input',ajustarTexto);
texto.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();$('#chat-enviar').requestSubmit()}});
document.querySelectorAll('#chat-emojis button').forEach(b=>b.onclick=()=>{texto.value+=b.textContent;ajustarTexto();texto.focus()});
$('#chat-caras').onclick=()=>{$('#chat-emojis').hidden=!$('#chat-emojis').hidden};
$('#chat-salir').onclick=()=>signOut(auth);
$('#chat-volver').onclick=()=>document.querySelector('nav .marca').click();
$('nav [data-ir="sec-chat"]').addEventListener('click',()=>setTimeout(bajar,50));

/* Tamaño del chat = lo que realmente se ve (también con el teclado abierto en el celular) */
const vv=window.visualViewport,sec=$('#sec-chat');
function ajustarChat(){
  if(!sec.classList.contains('dentro')||sec.hidden){sec._ini=false;if(sec.classList.contains('anima'))sec.classList.remove('anima');return}
  if(sec._anim)return;
  const alto=vv?vv.height:innerHeight,arriba=vv?vv.offsetTop:0;
  const poner=top=>{sec.style.setProperty('--chat-top',top+'px');sec.style.setProperty('--chat-h',Math.max(200,arriba+alto-top)+'px')};
  if(!sec._ini){ /* al entrar: nace donde estaba la barra y sube mientras la barra se esconde */
    sec._ini=true;sec._anim=true;poner(Math.max(60,Math.round($('nav').getBoundingClientRect().bottom+8)));
    requestAnimationFrame(()=>requestAnimationFrame(()=>{sec.classList.add('anima');poner(0);setTimeout(()=>{sec.classList.remove('anima');sec._anim=false;ajustarChat()},600)}));
    return}
  poner(0);
  if(document.activeElement===texto)bajar();
}
if(vv){vv.addEventListener('resize',ajustarChat);vv.addEventListener('scroll',ajustarChat)}
addEventListener('resize',ajustarChat);
texto.addEventListener('focus',()=>setTimeout(ajustarChat,300));texto.addEventListener('blur',()=>setTimeout(ajustarChat,100));
new MutationObserver(()=>{ajustarChat();bajar()}).observe(sec,{attributes:true,attributeFilter:['hidden','class']});
document.querySelectorAll('nav [data-ir]').forEach(b=>b.addEventListener('click',()=>setTimeout(ajustarChat,80)));
ajustarChat();

/* Fondo del chat: una imagen guardada solo en este dispositivo */
const marcoChat=$('.chat-marco');
const leerFondo=()=>{try{return JSON.parse(localStorage.getItem('chat-fondo')||'null')||{}}catch(e){return {}}};
const guardarFondo=f=>{try{localStorage.setItem('chat-fondo',JSON.stringify(f));return true}catch(e){return false}};
function aplicarFondo(){
  const f=leerFondo(),c=(typeof D!=='undefined'&&D.fondoChat)||{},img=f.img||c.img,suave=(f.suave??c.suave??20)/100,ajuste=(f.img?f.ajuste:c.ajuste)||'cover';
  marcoChat.classList.toggle('con-fondo',!!img);
  if(img)marcoChat.style.setProperty('--chat-img','url("'+img+'")');else marcoChat.style.removeProperty('--chat-img');
  marcoChat.style.setProperty('--suave',suave);
  const vista=$('#fondo-vista');marcoChat.style.setProperty('--chat-fit',ajuste);
  vista.style.setProperty('--chat-img',img?'url("'+img+'")':'none');vista.style.setProperty('--suave',suave);vista.style.setProperty('--chat-fit',ajuste);
  if(marcoChat.clientHeight>50)vista.style.setProperty('--proporcion',marcoChat.clientWidth+'/'+marcoChat.clientHeight);
  $('#fondo-ajuste').value=ajuste;
  $('#fondo-origen').textContent=f.img?'Fondo: solo en este dispositivo':c.img?'Fondo compartido: lo ven los dos':'Sin fondo';
  $('#fondo-suave').value=Math.round(suave*100);
}
$('#chat-fondo-btn').onclick=()=>{$('#fondo-error').textContent='';aplicarFondo();$('#fondo-comp').hidden=!document.getElementById('editar');$('#fondo').showModal()};
$('#fondo-cerrar').onclick=()=>$('#fondo').close();
$('#fondo-ajuste').onchange=e=>{const f=leerFondo();if(f.img){f.ajuste=e.target.value;guardarFondo(f)}else if(D.fondoChat){D.fondoChat.ajuste=e.target.value;guardar()}aplicarFondo()};
$('#fondo-suave').oninput=e=>{const f=leerFondo();f.suave=+e.target.value;guardarFondo(f);aplicarFondo()};
$('#fondo-quitar').onclick=()=>{const f=leerFondo();delete f.img;guardarFondo(f);aplicarFondo()};
$('#fondo-archivo').onchange=async e=>{
  const archivo=e.target.files[0];e.target.value='';if(!archivo)return;
  try{
    const b=await createImageBitmap(archivo);let lado=1400,q=.8,url;
    do{const k=Math.min(1,lado/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.width*k));c.height=Math.max(1,Math.round(b.height*k));
      c.getContext('2d').drawImage(b,0,0,c.width,c.height);url=c.toDataURL('image/jpeg',q);lado*=.8;q-=.05}
    while(url.length>900000&&lado>300);
    const f=leerFondo();f.img=url;f.suave=f.suave??20;
    if(!guardarFondo(f)){$('#fondo-error').textContent='No hay espacio para guardar esa imagen. Prueba con otra más pequeña.';return}
    $('#fondo-error').textContent='';aplicarFondo();
  }catch(x){$('#fondo-error').textContent='No pude leer esa imagen. Prueba con JPG o PNG.'}
};
aplicarFondo();
window.aplicarFondoChat=aplicarFondo;

/* Compartir el fondo: solo quien tiene el token (el que edita) lo publica en GitHub */
$('#fondo-compartir').onclick=()=>{
  const f=leerFondo(),img=f.img||(D.fondoChat&&D.fondoChat.img);
  if(!img){$('#fondo-error').textContent='Primero elige una imagen.';return}
  D.fondoChat={img,suave:f.suave??(D.fondoChat&&D.fondoChat.suave)??20,ajuste:f.img?f.ajuste||'cover':(D.fondoChat&&D.fondoChat.ajuste)||'cover'};
  delete f.img;delete f.suave;delete f.ajuste;guardarFondo(f);guardar();aplicarFondo();
  const auto=$('#gh-recordar').checked&&$('#gh-token').value;
  if(auto)automatico();
  $('#fondo-error').textContent=auto?'Publicando… espera el aviso "¡Publicado!".':'Listo en este dispositivo. Para que lo vea ella, toca Personalizar → Publicar en GitHub.';
};
$('#fondo-quitar-comp').onclick=()=>{if(!D.fondoChat)return;delete D.fondoChat;guardar();aplicarFondo();if($('#gh-recordar').checked&&$('#gh-token').value)automatico();$('#fondo-error').textContent='Fondo compartido quitado.'};
