'use strict';
// Solo oficina: el registro no cambia los despachos, visitas ni rendiciones originales.
let consultaPendientesSEC=0;
async function actualizarPendientesSEC(fecha,avisar=false){
 const host=document.querySelector('#vista');if(!host||!fecha)return;
 const turno=++consultaPendientesSEC;
 let panel=host.querySelector('#viajes-pendientes-panel');if(!panel){panel=document.createElement('section');panel.id='viajes-pendientes-panel';panel.className='panel';panel.setAttribute('aria-label','Viajes pendientes para otro día');host.appendChild(panel);}
 panel.innerHTML='<p role="status">Consultando viajes pendientes…</p>';
 try{
  const d=await api('/viajes-pendientes?fecha='+encodeURIComponent(fecha));if(turno!==consultaPendientesSEC||!panel.isConnected)return;
  const pendientes=d.viajes.filter(v=>v.estado==='PENDIENTE'),elegibles=pendientes.filter(v=>String(v.fecha_origen).slice(0,10)<fecha),ocupados=new Set(d.viajes.filter(v=>v.estado!=='ANULADO').flatMap(v=>v.despachos.map(x=>x.id)));
  const lista=document.querySelector('#lista-repartos');
  if(lista){lista.querySelectorAll('[data-pendiente-seleccion]').forEach(e=>e.remove());lista.querySelectorAll('[data-reparto]').forEach(b=>{const td=document.createElement('span');td.dataset.pendienteSeleccion=b.dataset.reparto;td.style.marginLeft='8px';td.innerHTML=ocupados.has(b.dataset.reparto)?'<strong>Registrado para otro día</strong>':'<label style="display:inline"><input type="checkbox" data-pendiente-reparto="'+esc(b.dataset.reparto)+'"> Pendiente para otro día</label>';b.parentElement.appendChild(td);});}
  panel.innerHTML=`<h3>Viajes pendientes para otro día</h3><p><strong>${elegibles.length} viajes pendientes de fechas anteriores</strong> para la jornada del ${esc(fecha.split('-').reverse().join('/'))}.</p>
  ${lista?'<p>Marcá «Pendiente para otro día» en los despachos de arriba que forman <strong>un mismo viaje</strong> y registralos juntos. Para varios viajes, repetí el registro.</p><button type="button" id="registrar-viaje-pendiente">Registrar selección como un viaje pendiente</button>':''}
  <p>${d.listo?'Pedidos y Asigno importados para esta fecha. Podés incorporar los viajes elegidos.':'Para incorporar, primero confirmá las dos importaciones de esta fecha: '+(!d.importaciones.pedidos?'Pedidos ':'')+(!d.importaciones.asigno?'Asigno':'')+'.'}</p>
  <p>Al incorporar, se crean los despachos y pedidos para esta fecha; conservan su número y el vínculo con el origen. Luego asigná conductor y camión para esta jornada en Asignación de repartos.</p>
  ${pendientes.length?tabla(['Elegir','Origen','Despachos / pedidos','Motivo','Registrado por','Acción'],pendientes.map(v=>[
   `<input type="checkbox" aria-label="Incorporar viaje ${esc(v.despachos.map(x=>x.despacho).join(' / '))}" data-pendiente-viaje="${esc(v.id)}" ${d.listo&&String(v.fecha_origen).slice(0,10)<fecha?'':'disabled'}>`,
   esc(String(v.fecha_origen).slice(0,10)),v.despachos.map(x=>esc(x.despacho)+' ('+esc(x.pedidos)+' pedidos)').join(' / '),esc(v.motivo),esc(v.operador||''),`<button type="button" data-anular-pendiente="${esc(v.id)}">Quitar marca pendiente</button>`])):'<p>No hay viajes pendientes registrados.</p>'}
  ${elegibles.length?'<button type="button" id="incorporar-viajes-pendientes" '+(d.listo?'':'disabled')+'>Incorporar los viajes seleccionados</button>':''}
  <p role="status" id="estado-viajes-pendientes"></p>
  ${d.viajes.some(v=>v.estado==='INCORPORADO')?'<details><summary>Viajes ya incorporados a esta jornada</summary>'+d.viajes.filter(v=>v.estado==='INCORPORADO').map(v=>'<p>'+esc(v.despachos.map(x=>x.despacho).join(' / '))+' · origen '+esc(String(v.fecha_origen).slice(0,10))+' · incorporado '+esc(String(v.fecha_destino).slice(0,10))+'</p>').join('')+'</details>':''}`;
  const ejecutar=fn=>async e=>{const b=e.currentTarget,estado=panel.querySelector('#estado-viajes-pendientes');b.disabled=true;try{estado.textContent='Guardando…';await fn();}catch(error){estado.textContent=error.message;b.disabled=false;}};
  const registrar=panel.querySelector('#registrar-viaje-pendiente');if(registrar)registrar.onclick=ejecutar(async()=>{
   const ids=[...lista.querySelectorAll('[data-pendiente-reparto]:checked')].map(e=>e.dataset.pendienteReparto);if(!ids.length)throw Error('Marcá los despachos de un viaje que no salió.');
   const motivo=prompt('Motivo por el que este viaje quedó pendiente:');if(motivo===null){registrar.disabled=false;return;}if(!motivo.trim())throw Error('Ingresá el motivo.');
   await api('/viajes-pendientes',{method:'POST',body:JSON.stringify({repartos:ids,motivo})});await actualizarPendientesSEC(fecha);mensaje('Viaje guardado como pendiente para otro día.');
  });
  panel.querySelectorAll('[data-anular-pendiente]').forEach(b=>b.onclick=ejecutar(async()=>{if(!confirm('¿Quitar la marca pendiente de este viaje? El registro quedará en auditoría.')){b.disabled=false;return;}await api('/viajes-pendientes/'+b.dataset.anularPendiente+'/anular',{method:'POST',body:JSON.stringify({confirmar:true})});await actualizarPendientesSEC(fecha);}));
  const incorporar=panel.querySelector('#incorporar-viajes-pendientes');if(incorporar)incorporar.onclick=ejecutar(async()=>{
   const ids=[...panel.querySelectorAll('[data-pendiente-viaje]:checked')].map(x=>x.dataset.pendienteViaje);if(!ids.length)throw Error('Seleccioná los viajes que querés incorporar.');
   if(!confirm('¿Incorporar '+ids.length+' viajes pendientes a los despachos del '+fecha.split('-').reverse().join('/')+'? Después deberás asignarles conductor y camión.')){incorporar.disabled=false;return;}
   const result=await api('/viajes-pendientes/incorporar',{method:'POST',body:JSON.stringify({fecha,viajes:ids,confirmar:true})});mensaje('Incorporados: '+result.incorporados+' viajes · '+result.pedidos+' pedidos. Revisá Asignación de repartos.');
   if(lista){fechaAsignacion=fecha;await abrir('Asignación de repartos');}else await actualizarPendientesSEC(fecha);
  });
  if(avisar&&d.listo&&elegibles.length&&confirm('Hay '+elegibles.length+' viajes pendientes de días anteriores. ¿Querés revisarlos para incorporarlos a los despachos de esta fecha?'))panel.scrollIntoView({block:'start',behavior:'smooth'});
 }catch(e){if(turno===consultaPendientesSEC&&panel.isConnected)panel.innerHTML='<h3>Viajes pendientes</h3><p role="alert">No se pudo consultar: '+esc(e.message)+'</p>';}
}
async function avisarViajesPendientesSEC(fecha){return actualizarPendientesSEC(fecha,true);}
