'use strict';
(async()=>{
 await secEmpresaPreparada;
 const lugar=document.querySelector('.container');if(!lugar)return;
 const panel=document.createElement('details');panel.style.cssText='background:white;border:1px solid #cbd5e1;border-radius:12px;padding:18px;margin:16px 0';panel.innerHTML='<summary style="cursor:pointer;font-weight:bold">Agenda excepcional para la APK</summary><div data-agenda-panel><p>Permite trabajar una fecha con los clientes de otra agenda, por paro, feriado u otra excepción. Las visitas conservan su fecha real.</p><p data-agenda-error role="status" aria-live="polite"></p><form data-agenda-form><div class="filters"><label>Fecha de trabajo<input name="fecha_operativa" type="date" required></label><label>Usar agenda de la fecha<input name="fecha_agenda" type="date" required></label><label>Alcance<select name="alcance"><option value="EMPRESA">Toda la empresa</option><option value="RUTA">Una ruta</option><option value="VENDEDOR">Un vendedor</option></select></label><label data-agenda-objetivo hidden>Ruta o vendedor<select name="objetivo_id"></select></label></div><label>Motivo<input name="motivo" maxlength="500" minlength="3" required placeholder="Paro, feriado, cambio excepcional…"></label><p>Las excepciones de vendedor tienen prioridad sobre las de ruta; las de ruta, sobre la general. Para intercambiar dos días cargá una excepción por cada fecha.</p><button type="submit">Revisar excepción</button></form><div data-agenda-confirmacion></div><h3>Excepciones de la fecha de trabajo</h3><button type="button" data-agenda-recargar>Actualizar excepciones</button><div data-agenda-lista></div><p>La APK necesita conexión y volver a cargar o sincronizar sus clientes. Si estaba abierta, actualizala para recibir la agenda nueva.</p></div>';
 lugar.prepend(panel);
 const $=s=>panel.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),f=$('form'),estado=$('[data-agenda-error]');
 let meta=null,propuesta=null,ocupado=false,iniciado=false;
 async function api(path='',body){const r=await fetch('https://sec-backend-gg4j.onrender.com/distribucion/comercial/agenda-excepcional'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json'},cache:'no-store',...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error||d.detalle||'No se pudo consultar la agenda excepcional');return d;}
 async function tarea(fn){if(ocupado)return;ocupado=true;estado.textContent='';panel.querySelectorAll('button').forEach(b=>b.disabled=true);try{await fn();}catch(e){estado.textContent=e.message;}finally{ocupado=false;panel.querySelectorAll('button').forEach(b=>b.disabled=false);}}
 function invalidar(){propuesta=null;$('[data-agenda-confirmacion]').replaceChildren();}
 function objetivo(){const tipo=f.elements.alcance.value;$('[data-agenda-objetivo]').hidden=tipo==='EMPRESA';f.elements.objetivo_id.required=tipo!=='EMPRESA';const rs=tipo==='RUTA'?meta.rutas:meta.vendedores;f.elements.objetivo_id.innerHTML=rs.map(x=>'<option value="'+esc(x.id)+'">'+esc((x.legajo?x.legajo+' · ':'')+x.nombre)+'</option>').join('');}
 async function cargar(){
  meta=await api(f.elements.fecha_operativa.value?'?fecha='+encodeURIComponent(f.elements.fecha_operativa.value):'');
  if(!f.elements.fecha_operativa.value){f.elements.fecha_operativa.value=meta.hoy;f.elements.fecha_agenda.value=meta.hoy;}
  f.elements.fecha_operativa.min=meta.hoy;objetivo();
  $('[data-agenda-lista]').innerHTML=meta.excepciones.length?'<div style="overflow:auto"><table><thead><tr><th>Trabajo</th><th>Agenda</th><th>Alcance</th><th>Motivo</th><th>Estado</th><th></th></tr></thead><tbody>'+meta.excepciones.map(x=>'<tr><td>'+esc(x.fecha_operativa.slice(0,10))+'</td><td>'+esc(x.fecha_agenda.slice(0,10))+'</td><td>'+esc(x.objetivo||x.alcance)+'</td><td>'+esc(x.motivo)+'</td><td>'+(x.activo?'Activa':'Cancelada')+'</td><td>'+(x.activo&&x.fecha_operativa.slice(0,10)>=meta.hoy?'<button type="button" data-agenda-cancelar="'+esc(x.id)+'">Cancelar excepción</button>':'')+'</td></tr>').join('')+'</tbody></table></div>':'<p>No hay excepciones para esta fecha. Se aplica la agenda habitual.</p>';
 }
 panel.ontoggle=()=>{if(panel.open&&!iniciado)tarea(async()=>{await cargar();iniciado=true;});};
 f.oninput=invalidar;
 f.elements.alcance.onchange=()=>{invalidar();objetivo();};
 f.elements.fecha_operativa.onchange=()=>tarea(async()=>{invalidar();await cargar();});
 f.onsubmit=e=>{e.preventDefault();tarea(async()=>{
  const b={fecha_operativa:f.elements.fecha_operativa.value,fecha_agenda:f.elements.fecha_agenda.value,alcance:f.elements.alcance.value,objetivo_id:f.elements.alcance.value==='EMPRESA'?null:f.elements.objetivo_id.value,motivo:f.elements.motivo.value};
  const d=await api('',b);propuesta=d.propuesta;
  $('[data-agenda-confirmacion]').innerHTML='<div style="padding:14px;background:#eff6ff"><strong>Revisar antes de guardar</strong><p>El '+esc(propuesta.fecha_operativa)+' se trabajará con la agenda del '+esc(propuesta.fecha_agenda)+'.</p><p>'+esc(propuesta.objetivo)+' · '+esc(propuesta.motivo)+'</p><button type="button" data-agenda-guardar>Confirmar y programar excepción</button></div>';
 });};
 $('[data-agenda-recargar]').onclick=()=>tarea(cargar);
 panel.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-agenda-guardar'))tarea(async()=>{if(!propuesta)throw Error('Revisá la propuesta nuevamente.');await api('',{...propuesta,confirmar:true});invalidar();await cargar();estado.textContent='Excepción programada. La APK la recibirá al actualizar los clientes con conexión.';});
  if(b.dataset.agendaCancelar)tarea(async()=>{const x=meta.excepciones.find(x=>x.id===b.dataset.agendaCancelar);if(!x||!confirm('¿Cancelar esta excepción y volver a la agenda habitual para ese alcance?'))return;await api('/'+x.id+'/cancelar',{confirmar:true,revision:x.revision});invalidar();await cargar();estado.textContent='Excepción cancelada.';});
 });
})();
