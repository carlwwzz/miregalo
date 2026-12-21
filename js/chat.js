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

/* Perfiles */
const miCorreo=()=>auth.currentUser.email;
function datos(correo){
  const p=perfiles[correo]||{};
  return {nombre:p.nombre||(correo===miCorreo()?'Yo':'Mi amor'),foto:p.foto||''};
}
function avatar(correo){
  const {foto,nombre}=datos(correo);
  if(foto){const i=el('img','avatar');i.src=foto;i.alt=nombre;return i}
  return el('span','avatar',nombre.trim().charAt(0).toUpperCase()||'💗');
}
const elOtro=()=>Object.keys(perfiles).find(c=>c!==miCorreo())||(ultimo&&ultimo.docs.map(d=>d.data().de).find(c=>c!==miCorreo()))||'';
function cabecera(){
  const c=elOtro();
  $('#chat-otro').replaceChildren(avatar(c),el('b',null,datos(c).nombre));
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
    b.append(el('span',null,m.texto));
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
  escuchas.forEach(f=>f());escuchas=[];perfiles={};ultimo=null;
  log.replaceChildren();estado.textContent='';
  $('#chat-entrar').hidden=!!u;$('#chat-caja').hidden=!u;
  $('#sec-chat').classList.toggle('dentro',!!u);
  if(!u){if($('#perfil').open)$('#perfil').close();return}
  cabecera();
  escuchas.push(onSnapshot(collection(db,'perfiles'),s=>{perfiles=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));if(ultimo)pintar(ultimo);else cabecera()},
    ()=>{estado.textContent='Para ver nombres y fotos, actualiza las reglas en Firebase.'}));
  escuchas.push(onSnapshot(query(collection(db,'chat'),orderBy('cuando'),limitToLast(200)),{includeMetadataChanges:true},pintar,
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
  texto.value='';estado.textContent='';
  addDoc(collection(db,'chat'),{de:auth.currentUser.email,texto:t,cuando:serverTimestamp()})
    .catch(()=>{estado.textContent='El mensaje no se envió. Inténtalo de nuevo.';if(!texto.value)texto.value=t});
};
document.querySelectorAll('#chat-emojis button').forEach(b=>b.onclick=()=>{texto.value+=b.textContent;texto.focus()});
$('#chat-caras').onclick=()=>{$('#chat-emojis').hidden=!$('#chat-emojis').hidden};
$('#chat-salir').onclick=()=>signOut(auth);
$('nav [data-ir="sec-chat"]').addEventListener('click',()=>setTimeout(bajar,50));
