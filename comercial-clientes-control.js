'use strict';
(()=>{
 const API='https://sec-backend-gg4j.onrender.com/distribucion';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function api(path,options={}){
 const t=sessionStorage.getItem('sec-unificado-token')||sessionStorage.getItem('sec-distribucion-token')||'',headers={Authorization:'Bearer '+t};
 if(sessionStorage.getItem('sec-master-global')==='1'&&sessionStorage.getItem('sec-master-empresa'))headers['X-SEC-Empresa']=sessionStorage.getItem('sec-master-empresa');
 if(options.body&&!(options.body instanceof FormData))headers['Content-Type']='application/json';
 const r=await fetch(API+'/comercial/clientes-control'+path,{...options,headers});let d;try{d=await r.json();}catch{throw Error('No se pudo leer la respuesta de SEC.');}
 if(!r.ok)throw Error(d.error||'No se pudo completar la operación.');return d;
 }
 let timer,filas=[],columnas=[],pagina=0,proceso=null,consultaEnCurso=false,aplicandoSugerencia=false;
 const dialogo=document.createElement('dialog');dialogo.style.cssText='width:min(1450px,95vw);max-width:95vw;max-height:92vh;border:1px solid #cbd5e1;border-radius:14px;padding:22px';
 dialogo.innerHTML='<div style="display:flex;justify-content:space-between;gap:20px"><h2 data-titulo></h2><button type="button" data-cerrar>Cerrar</button></div><p data-nota></p><div data-formulario></div><p role="status" aria-live="polite" data-estado></p><div data-acciones></div><div style="display:flex;gap:10px;flex-wrap:wrap;margin:15px 0"><input data-buscar placeholder="Buscar en los resultados" aria-label="Buscar en los resultados"><button type="button" data-exportar>Descargar listado CSV (Excel)</button><button type="button" data-anterior>Anterior</button><span data-pagina></span><button type="button" data-siguiente>Siguiente</button></div><div data-tabla style="max-height:52vh;overflow:auto"></div>';
 document.body.append(dialogo);const el=n=>dialogo.querySelector('[data-'+n+']');
 dialogo.addEventListener('close',()=>{clearInterval(timer);});
 el('cerrar').onclick=()=>dialogo.close();
 function abrir(titulo,nota){clearInterval(timer);filas=[];columnas=[];pagina=0;proceso=null;el('titulo').textContent=titulo;el('nota').textContent=nota;el('formulario').replaceChildren();el('acciones').replaceChildren();el('buscar').value='';el('estado').textContent='';pintar();if(!dialogo.open)dialogo.showModal();}
 const filtradas=()=>{const b=el('buscar').value.trim().toLocaleLowerCase('es-AR');return filas.filter(f=>columnas.map(c=>f[c[0]]).join(' ').toLocaleLowerCase('es-AR').includes(b));};
 function pintar(){const fs=filtradas();pagina=Math.min(pagina,Math.max(0,Math.ceil(fs.length/100)-1));
 el('tabla').innerHTML='<table style="width:100%;border-collapse:collapse"><thead><tr>'+columnas.map(c=>'<th style="text-align:left;padding:8px;border-bottom:2px solid #ccc">'+esc(c[1])+'</th>').join('')+'</tr></thead><tbody>'+fs.slice(pagina*100,pagina*100+100).map(f=>'<tr>'+columnas.map(c=>'<td style="padding:8px;border-bottom:1px solid #ddd">'+esc(f[c[0]])+(c[0]==='detalle'&&proceso&&f.estado==='REVISAR'&&f.sugerencia?'<div><button type="button" data-utilizar="'+esc(f.cliente_id)+'">Utilizar</button> <small>Guardar esta ubicación sugerida; se puede ajustar desde Clientes.</small></div>':'')+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 el('pagina').textContent=(fs.length?pagina*100+1:0)+' a '+Math.min((pagina+1)*100,fs.length)+' de '+fs.length;el('anterior').disabled=pagina===0;el('siguiente').disabled=(pagina+1)*100>=fs.length;el('exportar').disabled=!fs.length;}
 el('buscar').oninput=()=>{pagina=0;pintar();};el('anterior').onclick=()=>{pagina--;pintar();};el('siguiente').onclick=()=>{pagina++;pintar();};
 el('exportar').onclick=()=>{const celda=v=>'"'+String(v??'').replace(/^\s*[=+\-@]/,m=>"'"+m).replaceAll('"','""')+'"';const texto='\uFEFF'+[columnas.map(c=>c[1]),...filtradas().map(f=>columnas.map(c=>f[c[0]]))].map(f=>f.map(celda).join(';')).join('\r\n');const url=URL.createObjectURL(new Blob([texto],{type:'text/csv;charset=utf-8;'})),a=document.createElement('a');a.href=url;a.download=(proceso?'localizacion-clientes':'verificacion-maestro')+'-'+new Date().toLocaleDateString('en-CA')+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);};

 el('tabla').onclick=async e=>{
 const b=e.target.closest('button[data-utilizar]');if(!b||aplicandoSugerencia||!proceso)return;
 aplicandoSugerencia=true;b.disabled=true;const idProceso=proceso.id;el('estado').textContent='Guardando la ubicación sugerida…';
 try{
 const guardado=await api('/localizar/'+idProceso+'/clientes/'+b.dataset.utilizar+'/utilizar',{method:'POST',body:'{}'});
 aplicandoSugerencia=false;await actualizarProceso();
 for(const campo of ['latitud','longitud']){if(guardado[campo]==null)continue;const input=document.getElementById(campo+'-'+b.dataset.utilizar);if(input)input.value=guardado[campo];if(typeof clientesGlobal!=='undefined'){const ficha=clientesGlobal.find(x=>x.id===b.dataset.utilizar);if(ficha)ficha[campo]=guardado[campo];}}
 }catch(error){el('estado').textContent=error.message;}
 finally{aplicandoSugerencia=false;if(b.isConnected)b.disabled=false;}
 };

 const colsGeo=[['codigo','Código'],['nombre','Cliente'],['direccion','Dirección'],['localidad','Localidad'],['estado','Resultado'],['detalle','Detalle'],['latitud','Latitud'],['longitud','Longitud']];
 function mostrarProceso(d){proceso=d.proceso;filas=d.filas||[];columnas=colsGeo;pintar();if(!proceso)return;
 el('estado').textContent=proceso.estado+' · '+d.total+' clientes · '+d.localizados+' localizados · '+d.revisar+' para revisar · '+d.omitidos+' omitidos · '+d.pendientes+' pendientes. '+proceso.detalle;
 el('acciones').replaceChildren();
 if(proceso.estado!=='FINALIZADO'){const b=document.createElement('button');b.type='button';b.textContent=proceso.estado==='PAUSADO'?'Reanudar búsqueda':'Pausar búsqueda';b.onclick=async()=>{b.disabled=true;try{await api('/localizar/'+proceso.id+'/estado',{method:'POST',body:JSON.stringify({estado:proceso.estado==='PAUSADO'?'EN_PROCESO':'PAUSADO'})});await actualizarProceso();}catch(e){el('estado').textContent=e.message;b.disabled=false;}};el('acciones').append(b);}
 if(proceso.estado==='FINALIZADO'){
 clearInterval(timer);
 const nuevo=document.createElement('button');nuevo.type='button';nuevo.textContent='Buscar nuevamente';
 nuevo.onclick=async()=>{nuevo.disabled=true;try{const d=await api('/localizar',{method:'POST',body:'{}'});mostrarProceso(d);if(d.proceso?.estado!=='FINALIZADO')timer=setInterval(actualizarProceso,5000);}catch(e){el('estado').textContent=e.message;nuevo.disabled=false;}};
 el('acciones').append(nuevo);
 }
 }
 async function actualizarProceso(){if(consultaEnCurso||aplicandoSugerencia||!dialogo.open)return;consultaEnCurso=true;try{const d=await api('/localizar');if(dialogo.open&&!aplicandoSugerencia&&el('titulo').textContent==='Clientes sin Coordenadas')mostrarProceso(d);}catch(e){if(dialogo.open)el('estado').textContent=e.message;}finally{consultaEnCurso=false;}}
 document.getElementById('sec-sin-coordenadas').onclick=async()=>{
 abrir('Clientes sin Coordenadas','Busca todos los clientes activos de la empresa sin ubicación e inicia la localización automática por dirección y localidad. La búsqueda automática solo guarda coincidencias precisas. Con Utilizar podés elegir una sugerencia, incluso aproximada; guarda sus coordenadas y conserva la dirección del maestro. No registra visitas. El proceso continúa si cerrás esta pantalla; podés volver para consultar o pausar.');columnas=colsGeo;el('estado').textContent='Buscando todos los clientes sin coordenadas…';
 try{
 const previo=await api('/localizar');if(!dialogo.open)return;
 if(previo.proceso&&(previo.proceso.estado!=='FINALIZADO'||previo.filas.some(x=>x.estado==='REVISAR'&&x.sugerencia)))mostrarProceso(previo);
 else{
 const pendientes=await api('/sin-coordenadas');if(!dialogo.open)return;
 filas=pendientes.filas.map(c=>({...c,codigo:c.codigo_cliente,estado:'PENDIENTE'}));pintar();
 if(!filas.length){el('estado').textContent='No hay clientes activos sin coordenadas.';return;}
 el('estado').textContent=filas.length+' clientes encontrados. Iniciando localización…';
 const d=await api('/localizar',{method:'POST',body:'{}'});if(!dialogo.open)return;mostrarProceso(d);
 }
 timer=setInterval(actualizarProceso,5000);
 }catch(e){el('estado').textContent=e.message;}
 };
 document.getElementById('sec-verificacion').onclick=()=>{
 abrir('Verificación del maestro','Comparación de SEC contra la hoja del Excel que elijas. Revisa altas pendientes, fichas, canales, atención, rutas, días y rotaciones. No modifica datos ni compara coordenadas. “Solo en SEC” significa que no figura en esa hoja; no indica una baja.');
 el('formulario').innerHTML='<form><label>Maestro Excel <input name="archivo" type="file" accept=".xlsx,.xls" required></label> <label>Hoja <select name="hoja" required disabled><option value="">Elegí primero el archivo</option></select></label> <button type="submit" disabled>Verificar contra SEC</button></form>';
 const form=el('formulario').querySelector('form'),hoja=form.elements.hoja,archivo=form.elements.archivo,boton=form.querySelector('button');let version=0;
 archivo.onchange=async()=>{const v=++version;boton.disabled=true;hoja.disabled=true;hoja.replaceChildren();filas=[];pintar();if(!archivo.files[0])return;el('estado').textContent='Leyendo hojas del Excel…';try{const datos=new FormData();datos.append('archivo',archivo.files[0]);const d=await api('/maestro/hojas',{method:'POST',body:datos});if(v!==version||!form.isConnected)return;hoja.innerHTML='<option value="">Elegí una hoja</option>'+d.hojas.map(h=>'<option value="'+esc(h)+'">'+esc(h)+'</option>').join('');hoja.disabled=false;el('estado').textContent='Elegí la hoja que querés comparar.';}catch(e){el('estado').textContent=e.message;}};
 hoja.onchange=()=>{boton.disabled=!hoja.value;};
 form.onsubmit=async e=>{e.preventDefault();boton.disabled=true;archivo.disabled=true;hoja.disabled=true;el('estado').textContent='Comparando el maestro completo con SEC…';try{const fd=new FormData();fd.append('archivo',archivo.files[0]);fd.append('hoja',hoja.value);const d=await api('/verificacion',{method:'POST',body:fd});if(!form.isConnected)return;
 columnas=[['codigo','Código'],['cliente','Cliente'],['tipo','Resultado'],['campo','Campo'],['sec','En SEC'],['maestro','En maestro']];filas=d.diferencias;pagina=0;pintar();el('estado').textContent='Hoja '+d.hoja+' · '+d.clientes_maestro+' clientes en maestro · '+d.clientes_sec+' en SEC · '+d.coincidentes+' coincidentes · '+d.clientes_con_diferencias+' clientes con diferencias o ausentes en una de las fuentes. '+d.diferencias.length+' observaciones.';
 }catch(e){el('estado').textContent=e.message;}finally{boton.disabled=!hoja.value;archivo.disabled=false;hoja.disabled=false;}};
 };
})();
