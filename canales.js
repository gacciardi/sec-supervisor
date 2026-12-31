'use strict';
const API_CANALES='https://sec-backend-gg4j.onrender.com/canales',canalesActuales=new Map();
const nodoCanal=id=>document.getElementById(id),escapeCanal=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function pedirCanales(path='',opciones={}){const r=await fetch(API_CANALES+path,{cache:'no-store',signal:AbortSignal.timeout(20000),...opciones,headers:{'Content-Type':'application/json'}});let d;try{d=await r.json();}catch{throw Error('SEC devolvió una respuesta incompleta. Volvé a intentar.');}if(!r.ok)throw Error(d.error||'No se pudo guardar el canal.');return d;}
function estadoCanal(n,texto,error=false){n.textContent=texto;n.className=error?'error-canal':'exito-canal';}
function filaCanal(c){
 canalesActuales.set(c.id,c);let fila=nodoCanal('canal-'+c.id);const nueva=!fila;if(nueva){fila=document.createElement('tr');fila.id='canal-'+c.id;nodoCanal('listaCanales').appendChild(fila);}
 fila.dataset.nombre=c.nombre;fila.innerHTML=`<td><input class="nombre-canal" value="${escapeCanal(c.nombre)}" maxlength="100" required aria-label="Nombre de canal ${escapeCanal(c.nombre)}"></td><td><input class="minutos-canal" type="number" min="1" max="1440" step="1" value="${Number(c.permanencia_minima)}" required aria-label="Minutos de ${escapeCanal(c.nombre)}"></td><td><button type="button" data-guardar-canal="${escapeCanal(c.id)}">Guardar</button><span class="estado-canal" role="status" aria-live="polite"></span></td>`;
 // Move existing rows instead of rebuilding them, preserving other unsaved edits.
 const filas=[...nodoCanal('listaCanales').children].sort((a,b)=>a.dataset.nombre.localeCompare(b.dataset.nombre,'es'));for(const f of filas)nodoCanal('listaCanales').appendChild(f);
}
function leerCanal(nombre,minutos){if(!nombre.reportValidity()||!minutos.reportValidity())return null;const n=Number(minutos.value);if(!Number.isInteger(n)||n<1||n>1440)return null;return {nombre:nombre.value,permanencia_minima:n};}
async function guardarCanal(id){
 const fila=nodoCanal('canal-'+id),nombre=fila.querySelector('.nombre-canal'),minutos=fila.querySelector('.minutos-canal'),estado=fila.querySelector('.estado-canal'),b=leerCanal(nombre,minutos),anterior=canalesActuales.get(id);if(!b||!anterior)return;
 const controles=[...fila.querySelectorAll('input,button')];controles.forEach(x=>x.disabled=true);estadoCanal(estado,'Guardando…');
 try{const d=await pedirCanales('/'+encodeURIComponent(id),{method:'PUT',body:JSON.stringify({...b,anterior:{nombre:anterior.nombre,permanencia_minima:anterior.permanencia_minima}})});filaCanal(d);estadoCanal(nodoCanal('canal-'+id).querySelector('.estado-canal'),'Guardado.');}
 catch(e){estadoCanal(estado,e.message,true);}finally{controles.forEach(x=>x.disabled=false);}
}
nodoCanal('listaCanales').addEventListener('click',e=>{const b=e.target.closest('button[data-guardar-canal]');if(b)guardarCanal(b.dataset.guardarCanal);});
nodoCanal('nuevoCanal').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,b=leerCanal(nodoCanal('nuevoNombre'),nodoCanal('nuevosMinutos'));if(!b)return;const controles=[...form.querySelectorAll('input,button')];controles.forEach(x=>x.disabled=true);estadoCanal(nodoCanal('estadoNuevoCanal'),'Agregando…');try{const d=await pedirCanales('',{method:'POST',body:JSON.stringify(b)});filaCanal(d);form.reset();estadoCanal(nodoCanal('estadoNuevoCanal'),'Canal agregado. Ya está disponible para asignarlo a clientes.');nodoCanal('estadoCanales').textContent=canalesActuales.size+' canales.';}catch(e){estadoCanal(nodoCanal('estadoNuevoCanal'),e.message,true);}finally{controles.forEach(x=>x.disabled=false);}});
(async()=>{try{const datos=await pedirCanales();if(!Array.isArray(datos))throw Error('No se pudo leer el listado de canales.');datos.forEach(filaCanal);nodoCanal('estadoCanales').textContent=datos.length?datos.length+' canales.':'Todavía no hay canales. Podés agregar el primero abajo.';}catch(e){estadoCanal(nodoCanal('estadoCanales'),e.message,true);}})();
