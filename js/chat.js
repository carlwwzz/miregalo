import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,signInWithEmailAndPassword,onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,collection,addDoc,deleteDoc,doc,query,orderBy,limitToLast,onSnapshot,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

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
let dejarDeEscuchar=null;

function pintar(snap){
  let dia='';
  const nodos=snap.docs.flatMap(d=>{
    const m=d.data({serverTimestamps:'estimate'}),fecha=m.cuando?m.cuando.toDate():new Date(),mio=m.de===auth.currentUser.email;
    const out=[],hoy=fecha.toLocaleDateString('es-CO',{day:'numeric',month:'long',year:'numeric'});
    if(hoy!==dia){dia=hoy;out.push(el('div','chat-dia',hoy))}
    const b=el('div','burbuja-chat'+(mio?' mio':''));
    b.append(el('span',null,m.texto));
    const pie=el('small',null,fecha.toLocaleTimeString('es-CO',{hour:'numeric',minute:'2-digit'})+(d.metadata.hasPendingWrites?' · enviando…':''));
    if(mio){const q=el('button',null,'Borrar');q.type='button';q.onclick=()=>{if(confirm('¿Borrar este mensaje para los dos?'))deleteDoc(doc(db,'chat',d.id)).catch(()=>alert('No se pudo borrar.'))};pie.append(q)}
    b.append(pie);out.push(b);return out;
  });
  log.replaceChildren(...(nodos.length?nodos:[el('p','chat-dia','Escribe el primer mensaje 💌')]));
  bajar();
}

onAuthStateChanged(auth,u=>{
  if(dejarDeEscuchar){dejarDeEscuchar();dejarDeEscuchar=null}
  log.replaceChildren();estado.textContent='';
  $('#chat-entrar').hidden=!!u;$('#chat-caja').hidden=!u;
  if(u)dejarDeEscuchar=onSnapshot(query(collection(db,'chat'),orderBy('cuando'),limitToLast(200)),{includeMetadataChanges:true},pintar,
    e=>{estado.textContent=e.code==='permission-denied'?'Esta cuenta no tiene permiso. Revisa las reglas de Firestore.':'No se pudo cargar el chat. Revisa tu conexión y recarga.'});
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
$('#chat-salir').onclick=()=>signOut(auth);
$('nav [data-ir="sec-chat"]').addEventListener('click',()=>setTimeout(bajar,50));
