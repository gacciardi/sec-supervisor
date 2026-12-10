'use strict';
async function informesRendimientoSEC(){
 const panel=document.createElement('section');panel.className='panel';panel.id='informe-mensajes-reparto';$('#vista').append(panel);let datos=null;
 panel.innerHTML='<form data-filtros><label>Desde<input name="desde" type="date" required></label><label>Hasta<input name="hasta" type="date" required></label><button>Consultar informes</button> <button data-imprimir type="button">Imprimir</button></form><p data-estado role="status"></p><form data-umbral><label>Detención prolongada (minutos)<input name="minutos" type="number" min="5" max="240" required value="15"></label><button>Guardar para la empresa</button></form><div data-resultados></div>';
 const filtros=panel.querySelector('[data-filtros]'),umbral=panel.querySelector('[data-umbral]'),estado=panel.querySelector('[data-estado]'),resultados=panel.querySelector('[data-resultados]');filtros.elements.desde.value=filtros.elements.hasta.value=fechaHoy();
 const hora=x=>x?new Date(x).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',hour12:false}):'Sin reporte';
 const resumen=items=>'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin:16px 0">'+items.map(([nombre,valor,accion])=>{const contenido='<strong style="display:block;font-size:25px">'+esc(valor)+'</strong>'+esc(nombre);return accion?'<button type="button" data-ver-fallidos '+(typeof valor==='number'?'':'disabled ')+'aria-label="Ver y descargar teléfonos con fallos de entrega" style="border:1px solid #cbd5e1;border-radius:12px;padding:16px;margin:0;text-align:left;background:white;color:inherit;font:inherit">'+contenido+'<small style="display:block;margin-top:8px">Ver listado y descargar</small></button>':'<div style="border:1px solid #cbd5e1;border-radius:12px;padding:16px">'+contenido+'</div>';}).join('')+'</div>';
 function pintar(){const d=datos,c=d.cobertura,m=d.mensajes;resultados.innerHTML='<h3>Cobertura actual de teléfonos</h3><p>Clientes activos vinculados a esta empresa. Este padrón refleja la situación actual, aunque consultes otro período.</p>'+resumen([['Clientes activos',c.clientes],['Con teléfono válido',c.con_telefono],['Sin teléfono',c.sin_telefono],['Teléfono inválido',c.telefono_invalido]])+'<p><button type="button" data-descargar-sin-telefono>Descargar clientes sin teléfono (Excel)</button></p><p data-estado-descarga-sin-telefono role="status"></p><details><summary>Ver clientes sin teléfono válido</summary><input data-buscar placeholder="Buscar por código o nombre" aria-label="Buscar cliente sin teléfono"><div data-sin-telefono></div><p>'+(d.hay_mas_clientes_sin_telefono?'Se muestran los primeros 200. El total del padrón figura arriba.':'')+'</p></details><h3>Mensajes del período</h3>'+resumen([['Detecciones de cercanía',m.detecciones],['Clientes detectados',m.clientes_detectados],['Automáticos aceptados por Meta',m.aceptados_meta],['Preparados sin enviar',m.preparados],['No enviados',m.no_enviados??0],['Resultado incierto a revisar',m.revisar],['Enviando',m.enviando],['Omitidos',m.omitidos],['Pruebas aceptadas por Meta',d.pruebas.aceptados_meta],['Recibidos confirmados',m.entregados??'Sin conexión'],['Leídos confirmados',m.leidos??'Sin conexión'],['Fallidos confirmados',m.fallidos??'Sin conexión','fallidos']])+'<p>'+ (m.confirmacion_meta_disponible?'Confirmaciones de Meta conectadas desde '+esc(hora(m.confirmaciones_desde))+'. No se reconstruyen confirmaciones anteriores a la conexión. Meta puede informar lectura solo cuando está disponible.':'Recibidos y leídos: pendientes de conectar las confirmaciones de Meta; no se cuentan como cero.')+' Las pruebas se muestran separadas de los envíos automáticos.</p><p>Las detecciones corresponden al radio de aviso (500 m), no al violeta del mapa. Cada detección queda relacionada con su despacho y cliente. “No enviados” incluye rechazos conocidos; “Resultado incierto” no se reenvía para evitar duplicados.</p><dialog data-fallidos-dialog style="width:min(1400px,94vw);max-width:94vw;max-height:90vh;padding:20px;border:1px solid #cbd5e1;border-radius:16px"><div style="display:flex;justify-content:space-between;gap:15px;align-items:center"><h3>Teléfonos con fallos de entrega</h3><button type="button" data-cerrar-fallidos>Cerrar</button></div><p data-periodo-fallidos></p><p>Una fila por aviso fallido. Un cliente puede aparecer más de una vez. El código de fallo no confirma por sí solo que el número sea incorrecto.</p><label>Buscar cliente, teléfono o responsable<input data-buscar-fallidos maxlength="100" style="width:min(520px,90%)" disabled></label><button type="button" data-descargar-fallidos disabled>Descargar listado CSV (Excel)</button><p>La descarga incluye todos los resultados de la búsqueda, no solo la página visible. Tiene columnas para el teléfono corregido y observaciones de Comercial.</p><p data-estado-fallidos role="status"></p><div data-tabla-fallidos style="overflow:auto;max-height:52vh"></div><div><button type="button" data-fallidos-anterior disabled>Anterior</button><span data-pagina-fallidos></span><button type="button" data-fallidos-siguiente disabled>Siguiente</button></div></dialog><details data-detalle-mensajes><summary>Ver clientes detectados y resultado de cada aviso</summary><form data-filtro-mensajes><input name="buscar" maxlength="100" placeholder="Código, cliente, despacho o interno" aria-label="Buscar aviso"><button>Buscar</button></form><p data-estado-mensajes role="status"></p><div data-lista-mensajes></div><button type="button" data-mensajes-anterior>Anterior</button> <button type="button" data-mensajes-siguiente>Siguiente</button></details><h3>Detenciones de '+esc(d.detencion_minutos)+' minutos o más</h3><p>Permanencia observada dentro de 100 metros, con registros continuos y sin huecos mayores a 3 minutos. Puede corresponder a una descarga o pausa. Una falta de señal no se cuenta como detención.</p>'+tabla(['Fecha / interno','Conductor / despachos','Fuente','Desde','Hasta','Minutos','Situación'],d.detenciones.map(x=>[esc(x.fecha+' · '+x.interno),esc(x.conductor+' · '+x.despachos),esc(x.fuente),esc(hora(x.desde)),esc(hora(x.hasta)),esc(x.minutos),esc((x.en_curso?'Con señal reciente · ':'Finalizada o sin continuidad reciente · ')+(x.cerca_cliente?'Cerca de '+x.cerca_cliente.codigo+' · '+x.cerca_cliente.nombre+' ('+x.cerca_cliente.metros+' m)':'Fuera de los 100 m de clientes del plan'))]))+(d.detenciones.length?'':'<p>No se detectaron detenciones con esos criterios.</p>')+'<h3>Señal GPS de los camiones asignados</h3><p>Se respeta la fuente actualmente elegida para cada camión. Los cambios de fuente no mezclan registros. El informe muestra puntos del día del despacho y no interpreta la pérdida de GPS como camión detenido.</p>'+tabla(['Fecha / interno','Patente','Conductor / despachos','Fuente','Último reporte','Estado'],d.camiones.map(x=>[esc(x.fecha+' · '+x.interno),esc(x.patente),esc(x.conductor+' · '+x.despachos),esc(x.fuente),esc(hora(x.ultimo_reporte)),esc(({SIN_REPORTE:'Sin registros GPS',HISTORICO:'Histórico',RECIENTE:'Señal reciente',SIN_SENAL_RECIENTE:'Sin señal reciente'})[x.estado]||x.estado)]));

 const botonSinTelefono=resultados.querySelector('[data-descargar-sin-telefono]'),estadoDescarga=resultados.querySelector('[data-estado-descarga-sin-telefono]');
 botonSinTelefono.onclick=async()=>{
  if(botonSinTelefono.disabled)return;botonSinTelefono.disabled=true;estadoDescarga.textContent='Preparando el Excel completo de clientes sin teléfono…';
  try{await descargarClientesSinTelefonoSEC();if(estadoDescarga.isConnected)estadoDescarga.textContent='Excel descargado. Incluye todos los clientes activos sin teléfono de esta empresa.';}
  catch(e){if(estadoDescarga.isConnected)estadoDescarga.textContent=e.message;}finally{botonSinTelefono.disabled=false;}
 };

 const dialogo=resultados.querySelector('[data-fallidos-dialog]'),botonFallidos=resultados.querySelector('[data-ver-fallidos]');
 const estadoFallidos=dialogo.querySelector('[data-estado-fallidos]'),busquedaFallidos=dialogo.querySelector('[data-buscar-fallidos]'),descargarFallidos=dialogo.querySelector('[data-descargar-fallidos]');
 const anteriorFallidos=dialogo.querySelector('[data-fallidos-anterior]'),siguienteFallidos=dialogo.querySelector('[data-fallidos-siguiente]');
 let filasFallidas=[],filtradasFallidas=[],paginaFallidos=0,cargandoFallidos=false;
 const fechaFallido=x=>String(x||'').slice(0,10).split('-').reverse().join('/');
 function pintarFallidos(){
  const texto=busquedaFallidos.value.trim().toLocaleLowerCase('es-AR');
  filtradasFallidas=filasFallidas.filter(x=>[x.codigo_cliente,x.cliente,x.telefono_utilizado,x.telefono_actual,x.comercial].join(' ').toLocaleLowerCase('es-AR').includes(texto));
  const filas=filtradasFallidas.slice(paginaFallidos*100,paginaFallidos*100+100);
  dialogo.querySelector('[data-tabla-fallidos]').innerHTML=tabla(['Fecha','Despacho','Código','Cliente','Teléfono utilizado','Teléfono actual en SEC','Comercial / ruta','Código Meta','Motivo','Fallo confirmado'],filas.map(x=>[esc(fechaFallido(x.fecha)),esc(x.despacho),esc(x.codigo_cliente),esc(x.cliente),esc(x.telefono_utilizado),esc(x.telefono_actual||'Sin dato'),esc(x.comercial||'Sin responsable asignado'),esc(x.codigo_error),esc(x.motivo),esc(hora(x.fallido_en))]));
  dialogo.querySelector('[data-pagina-fallidos]').textContent=' '+(filtradasFallidas.length?paginaFallidos*100+1:0)+' a '+Math.min((paginaFallidos+1)*100,filtradasFallidas.length)+' de '+filtradasFallidas.length+' ';
  anteriorFallidos.disabled=paginaFallidos===0;siguienteFallidos.disabled=(paginaFallidos+1)*100>=filtradasFallidas.length;
  descargarFallidos.disabled=!filtradasFallidas.length;
 }
 dialogo.querySelector('[data-cerrar-fallidos]').onclick=()=>dialogo.close();
 busquedaFallidos.oninput=()=>{paginaFallidos=0;pintarFallidos();};
 anteriorFallidos.onclick=()=>{if(paginaFallidos>0){paginaFallidos--;pintarFallidos();}};
 siguienteFallidos.onclick=()=>{if((paginaFallidos+1)*100<filtradasFallidas.length){paginaFallidos++;pintarFallidos();}};
 descargarFallidos.onclick=()=>{
  if(!filtradasFallidas.length)return;
  const blob=new Blob([csvFallidosSEC(filtradasFallidas)],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='telefonos-fallidos-'+d.desde+'-a-'+d.hasta+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 };
 botonFallidos.onclick=async()=>{
  if(cargandoFallidos)return;cargandoFallidos=true;dialogo.showModal();
  filasFallidas=[];filtradasFallidas=[];paginaFallidos=0;busquedaFallidos.value='';busquedaFallidos.disabled=true;descargarFallidos.disabled=true;anteriorFallidos.disabled=siguienteFallidos.disabled=true;
  dialogo.querySelector('[data-tabla-fallidos]').replaceChildren();dialogo.querySelector('[data-pagina-fallidos]').textContent='';
  dialogo.querySelector('[data-periodo-fallidos]').textContent='Período: '+fechaFallido(d.desde)+' al '+fechaFallido(d.hasta);
  estadoFallidos.textContent='Consultando los avisos fallidos…';
  try{
   const r=await api('/informes-rendimiento/fallidos?'+new URLSearchParams({desde:d.desde,hasta:d.hasta}));
   if(!dialogo.isConnected)return;
   filasFallidas=r.filas;busquedaFallidos.disabled=false;pintarFallidos();
   estadoFallidos.textContent=r.total+' avisos fallidos · Actualizado '+hora(r.generado_en)+'. El listado se actualiza al abrirlo y puede variar respecto del contador anterior.';
  }catch(e){estadoFallidos.textContent=e.message;}finally{cargandoFallidos=false;}
 };

 const detalle=resultados.querySelector('[data-detalle-mensajes]'),formAvisos=detalle.querySelector('form');let paginaAvisos=0,cargandoAvisos=false,detalleCargado=false;
 async function listarAvisos(){
  if(cargandoAvisos)return;cargandoAvisos=true;const estadoAvisos=detalle.querySelector('[data-estado-mensajes]'),anterior=detalle.querySelector('[data-mensajes-anterior]'),siguiente=detalle.querySelector('[data-mensajes-siguiente]');
  anterior.disabled=siguiente.disabled=true;estadoAvisos.textContent='Consultando avisos…';
  try{const r=await api('/informes-rendimiento/mensajes?'+new URLSearchParams({desde:d.desde,hasta:d.hasta,pagina:paginaAvisos,buscar:formAvisos.elements.buscar.value}));
   if(!detalle.isConnected)return;
   detalle.querySelector('[data-lista-mensajes]').innerHTML=tabla(['Detectado','Despacho / interno','Código / cliente','Distancia / GPS','Envío','Resultado / motivo'],r.filas.map(x=>[esc(hora(x.detectado_en)),esc(x.despacho+' / '+x.interno),esc(x.codigo_cliente+' · '+x.cliente_nombre),esc(x.metros+' m · '+x.fuente),esc(({ACEPTADO_META:'Aceptado por Meta',NO_ENVIADO:'No enviado',REVISAR_RESULTADO:'Resultado incierto',OMITIDO:'Omitido',ENVIANDO:'Enviando',PREPARADO:'Preparado'})[x.estado]||x.estado),esc(x.leido_en?'Leído: '+hora(x.leido_en):x.entregado_en?'Recibido: '+hora(x.entregado_en):x.fallido_en?'Falló la entrega. Código '+x.codigo_error:x.motivo||'Sin confirmación')]));
   estadoAvisos.textContent=(r.total?paginaAvisos*100+1:0)+' a '+Math.min((paginaAvisos+1)*100,r.total)+' de '+r.total;
   anterior.disabled=paginaAvisos===0;siguiente.disabled=(paginaAvisos+1)*100>=r.total;detalleCargado=true;
  }catch(e){estadoAvisos.textContent=e.message;}finally{cargandoAvisos=false;}
 }
 detalle.ontoggle=()=>{if(detalle.open&&!detalleCargado)listarAvisos();};
 formAvisos.onsubmit=e=>{e.preventDefault();paginaAvisos=0;listarAvisos();};
 detalle.querySelector('[data-mensajes-anterior]').onclick=()=>{if(!cargandoAvisos&&paginaAvisos>0){paginaAvisos--;listarAvisos();}};
 detalle.querySelector('[data-mensajes-siguiente]').onclick=()=>{if(!cargandoAvisos){paginaAvisos++;listarAvisos();}};

 const buscar=resultados.querySelector('[data-buscar]'),lista=resultados.querySelector('[data-sin-telefono]');const listar=()=>{const texto=buscar.value.trim().toLowerCase();const clientes=d.clientes_sin_telefono.filter(c=>(c.codigo+' '+c.nombre).toLowerCase().includes(texto));lista.innerHTML=tabla(['Código','Cliente','Dirección','Localidad'],clientes.map(c=>[esc(c.codigo),esc(c.nombre),esc(c.direccion),esc(c.localidad)]));};buscar.oninput=listar;listar();}
 async function cargar(){const boton=filtros.querySelector('button');boton.disabled=true;estado.textContent='Consultando mensajes y registros GPS…';try{datos=await api('/informes-rendimiento?'+new URLSearchParams(new FormData(filtros)));if(!panel.isConnected)return;umbral.elements.minutos.value=datos.detencion_minutos;pintar();estado.textContent='Informe actualizado: '+hora(datos.generado_en);}catch(e){estado.textContent=e.message;resultados.replaceChildren();}finally{boton.disabled=false;}}
 filtros.onsubmit=e=>{e.preventDefault();cargar();};umbral.onsubmit=async e=>{e.preventDefault();try{await api('/informes-rendimiento/config',{method:'PUT',body:JSON.stringify({detencion_minutos:Number(umbral.elements.minutos.value)})});await cargar();}catch(e){estado.textContent=e.message;}};
 panel.querySelector('[data-imprimir]').onclick=()=>{if(!datos)return;panel.querySelectorAll('details').forEach(x=>x.open=true);window.print();};
 await cargar();
}

function csvFallidosSEC(filas){
 const columnas=['Fecha','Despacho','Código cliente','Cliente','Teléfono utilizado','Teléfono actual en SEC','Dirección','Localidad','Comercial / ruta','Código Meta','Motivo del fallo','Fecha y hora del fallo','Teléfono corregido','Observaciones Comercial'];
 const celda=v=>'"'+String(v??'').replace(/^[\s]*[=+\-@]/,m=>"'"+m).replaceAll('"','""')+'"';
 const fecha=x=>String(x||'').slice(0,10).split('-').reverse().join('/');
 const filasCsv=filas.map(x=>[fecha(x.fecha),x.despacho,x.codigo_cliente,x.cliente,x.telefono_utilizado,x.telefono_actual,x.direccion,x.localidad,x.comercial,x.codigo_error,x.motivo,x.fallido_en?new Date(x.fallido_en).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',hour12:false}):'','','']);
 return '\uFEFF'+[columnas,...filasCsv].map(f=>f.map(celda).join(';')).join('\r\n');
}

async function descargarClientesSinTelefonoSEC(){
 const origen=new URLSearchParams(location.search).get('origen_sector'),headers={Authorization:'Bearer '+token};
 if(origen)headers['X-SEC-Sector']=origen;
 if(sessionStorage.getItem('sec-master-global')==='1'&&sessionStorage.getItem('sec-master-empresa'))headers['X-SEC-Empresa']=sessionStorage.getItem('sec-master-empresa');
 const respuesta=await fetch(API+'/informes-rendimiento/clientes-sin-telefono.xlsx',{headers,cache:'no-store'});
 if(!respuesta.ok){let d;try{d=await respuesta.json();}catch{}throw Error(d?.error||'No se pudo descargar el Excel. Volvé a intentarlo.');}
 const blob=await respuesta.blob(),url=URL.createObjectURL(blob),enlace=document.createElement('a');
 enlace.href=url;enlace.download='clientes-sin-telefono-'+fechaHoy()+'.xlsx';document.body.append(enlace);enlace.click();enlace.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
