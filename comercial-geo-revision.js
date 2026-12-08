'use strict';
(()=>{
 const host=document.getElementById('sec-verificacion');if(!host)return;
 const boton=document.createElement('button');boton.type='button';boton.textContent='Revisar ubicación por dirección';boton.id='sec-geo-revision';boton.style.cssText=host.style.cssText;host.after(boton);
 const dlg=document.createElement('dialog');dlg.id='sec-geo-revision-dialogo';dlg.style.cssText='width:min(1450px,95vw);max-width:95vw;max-height:92vh;border:1px solid #cbd5e1;border-radius:14px;padding:22px';
 dlg.innerHTML=`<style>#sec-geo-revision-dialogo{font:15px Arial,sans-serif}#sec-geo-revision-dialogo button,#sec-geo-revision-dialogo select,#sec-geo-revision-dialogo input{padding:9px 12px;border:1px solid #b9c8db;border-radius:7px;font:inherit}#sec-geo-revision-dialogo button{cursor:pointer;background:#163759;color:white}#sec-geo-revision-dialogo button:disabled{opacity:.5;cursor:default}#sec-geo-revision-dialogo td{padding:10px 8px;border-bottom:1px solid #dde3ec;max-width:300px;overflow-wrap:anywhere;vertical-align:top}#sec-geo-revision-dialogo th{background:#112037;color:white}#sec-geo-revision-dialogo [data-resumen]{line-height:1.8;font-weight:600}</style><div style="display:flex;justify-content:space-between;gap:20px"><h2>Revisión de ubicaciones</h2><button type="button" data-cerrar>Cerrar</button></div>
 <p>Compara el punto actual con la dirección y localidad del maestro de SEC. Los clientes encontrados en verde y las correcciones registradas de SEC/APK no se modifican. Las propuestas sin historial requieren revisión especial y aprobación expresa. No registra visitas ni recalcula la cobertura anterior.</p>
 <p>Las coincidencias exactas pueden aplicarse con una aprobación por lote. Las direcciones ambiguas, aproximadas o con diferencias mayores a 5 km requieren revisión. Las consultas usan el servicio pago de Google Maps.</p>
 <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center"><label>Ruta <select data-ruta><option value="">Todo el padrón activo</option></select></label><button type="button" data-iniciar>Iniciar diagnóstico</button><button type="button" data-actualizar>Actualizar</button></div>
 <p role="status" aria-live="polite" data-status></p><p data-resumen></p><div data-acciones style="display:flex;gap:12px;flex-wrap:wrap"></div>
 <div data-confirmacion style="padding:12px;background:#fff4cc;margin:12px 0;display:none"><p data-confirmacion-texto></p><button type="button" data-confirmar>Confirmar</button> <button type="button" data-cancelar>Cancelar</button></div>
 <div style="display:flex;gap:12px;flex-wrap:wrap;margin:15px 0"><label>Resultado <select data-filtro><option value="">Todos</option><option value="FUERA_RADIO">Diferencias que superan el radio del cliente</option><option value="HASTA_15">Hasta 15 m</option><option value="ENTRE_16_100">De 16 a 100 m</option><option value="HASTA_100">Todas las diferencias de hasta 100 m</option><option value="DIFERENCIA">Mayores a 100 m</option><option value="SIN_PROPUESTA">Sin punto propuesto / no comparados</option><option value="PENDIENTE">Pendientes</option><option value="APTO">Listos para corregir en lote</option><option value="CANDIDATO">Propuestas precisas para revisión especial</option><option value="PROTEGIDO">Protegidos</option><option value="REVISAR">Revisión necesaria</option><option value="COINCIDE">Coinciden</option><option value="APLICADO">Aplicados</option><option value="OMITIDO">Omitidos</option><option value="REVERTIDO">Revertidos</option><option value="NO_REVERTIDO">Reversión protegida</option></select></label>
 <input data-buscar aria-label="Buscar en el diagnóstico" placeholder="Código, nombre o dirección"><button type="button" data-exportar>Descargar diagnóstico CSV</button></div>
 <div data-tabla style="max-height:45vh;overflow:auto"></div><p><button type="button" data-anterior>Anterior</button> <span data-pagina></span> <button type="button" data-siguiente>Siguiente</button></p>
 <p style="font-size:13px">Ubicaciones propuestas por <b>Google Maps</b>. La dirección del maestro se conserva. Los puntos protegidos por historial o por cliente encontrado no generan consultas a Google.</p>`;
 const estiloTabla=document.createElement('style');estiloTabla.textContent='#sec-geo-revision-dialogo table{table-layout:fixed;width:100%}#sec-geo-revision-dialogo td,#sec-geo-revision-dialogo th{white-space:normal!important;overflow-wrap:anywhere;word-break:normal}#sec-geo-revision-dialogo th:nth-child(1){width:6%}#sec-geo-revision-dialogo th:nth-child(2){width:17%}#sec-geo-revision-dialogo th:nth-child(3){width:14%}#sec-geo-revision-dialogo th:nth-child(4){width:22%}#sec-geo-revision-dialogo th:nth-child(5){width:9%}#sec-geo-revision-dialogo th:nth-child(6){width:10%}#sec-geo-revision-dialogo th:nth-child(7){width:22%}';dlg.append(estiloTabla);
 document.body.append(dlg);const el=n=>dlg.querySelector('[data-'+n+']');
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const nombres={DIAGNOSTICANDO:'Comparando direcciones',DIAGNOSTICADO:'Diagnóstico terminado',PAUSADO:'Pausado',APLICANDO:'Aplicando correcciones',REVERTIENDO:'Recuperando ubicaciones anteriores',FINALIZADO:'Terminado',APTO:'Listo para lote',CANDIDATO:'Revisión especial',PROTEGIDO:'Protegido',PENDIENTE:'Pendiente',REVISAR:'Revisar',COINCIDE:'Coincide',PROGRAMADO:'Por aplicar',APLICADO:'Aplicado',OMITIDO:'Omitido',REVERTIR:'Por revertir',REVERTIDO:'Revertido',NO_REVERTIDO:'Se conserva cambio posterior'};
 let proceso=null,datos=null,offset=0,timer,busquedaTimer,version=0,enCurso=false,operando=false,confirmacion=null;
 const api=async(path,body)=>{
 const headers={Authorization:'Bearer '+(sessionStorage.getItem('sec-unificado-token')||sessionStorage.getItem('sec-distribucion-token')||'')};
 if(sessionStorage.getItem('sec-master-global')==='1'&&sessionStorage.getItem('sec-master-empresa'))headers['X-SEC-Empresa']=sessionStorage.getItem('sec-master-empresa');
 if(body)headers['Content-Type']='application/json';
 const r=await fetch('https://sec-backend-gg4j.onrender.com/distribucion/comercial/clientes-control/revision'+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,cache:'no-store'});let d;try{d=await r.json();}catch{throw Error('No se pudo leer la respuesta de SEC.');}if(!r.ok)throw Error(d.error||'No se pudo completar la operación.');return d;
 };
 function consulta(extra={}){return '?'+new URLSearchParams({offset:String(offset),resultado:el('filtro').value,buscar:el('buscar').value,...extra});}
 function tabla(fs){
 const punto=f=>f.latitud==null||f.longitud==null?'Sin coordenadas':`${Number(f.latitud).toFixed(7)}, ${Number(f.longitud).toFixed(7)}`;
 const mapa=f=>f?.latitud!=null&&f?.longitud!=null?`<a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(f.latitud+','+f.longitud)}" target="_blank" rel="noopener">${esc(punto(f))}</a>`:'—';
 el('tabla').innerHTML='<table style="width:100%;border-collapse:collapse"><thead><tr>'+['Código','Cliente / maestro','Punto actual','Punto propuesto','Diferencia / radio','Resultado','Detalle'].map(x=>'<th style="text-align:left;padding:8px">'+x+'</th>').join('')+'</tr></thead><tbody>'+fs.map(x=>`<tr><td>${esc(x.ficha.codigo_cliente)}</td><td>${esc(x.ficha.nombre)}<br>${esc(x.ficha.direccion)}<br>${esc(x.ficha.localidad)}</td><td>${mapa(x.ficha)}</td><td>${mapa(x.propuesta)}<br>${esc(x.propuesta?.direccion||'')}</td><td>${x.propuesta?.distancia_m==null?'Sin comparación':esc(x.propuesta.distancia_m)+' m'}<br>Radio: ${esc(x.ficha.radio_geocerca||30)} m${x.propuesta?.distancia_m>Number(x.ficha.radio_geocerca||30)?'<br><b>Supera el radio</b>':''}</td><td>${esc(nombres[x.estado]||x.estado)}</td><td>${esc(x.detalle)}</td></tr>`).join('')+'</tbody></table>'+(fs.length?'':'<p>No hay resultados para este filtro.</p>');
 }
 function pedir(texto,fn){confirmacion=fn;el('confirmacion-texto').textContent=texto;el('confirmacion').style.display='block';el('confirmacion').scrollIntoView({block:'nearest'});}
 function cancelar(){confirmacion=null;el('confirmacion').style.display='none';}
 async function accion(fn){if(operando)return;operando=true;el('confirmar').disabled=true;try{await fn();cancelar();await cargar();}catch(e){el('status').textContent=e.message;}finally{operando=false;el('confirmar').disabled=false;}}
 el('confirmar').onclick=()=>{if(confirmacion)accion(confirmacion);};el('cancelar').onclick=cancelar;
 function pintar(d){
 const anterior=proceso?.id;datos=d;proceso=d.proceso;const r=d.resumen||{};
 if(proceso&&anterior!==proceso.id)el('ruta').value=proceso.ruta_id||'';
 const rutaProceso=proceso?.ruta_id?Array.from(el('ruta').options).find(x=>x.value===proceso.ruta_id)?.text||'Ruta seleccionada':'Todo el padrón activo';
 el('status').textContent=proceso?`${rutaProceso} · ${nombres[proceso.estado]||proceso.estado}. ${proceso.detalle}`:'Todavía no hay un diagnóstico. Elegí una ruta para comenzar.';
 const p=d.protecciones;el('resumen').textContent=(p?`${p.total} clientes · ${p.encontrados} encontrados en verde · ${p.corregidos} con correcciones registradas. Comparados: ${p.comparados??0} · hasta 15 m: ${p.hasta_15??0} · de 16 a 100 m: ${p.entre_16_100??0} · mayores a 100 m: ${p.diferencias} · superan su radio: ${p.fuera_radio??0}. `:'')+Object.entries(r).map(([k,v])=>`${nombres[k]||k}: ${v}`).join(' · ');
 tabla(d.filas||[]);el('pagina').textContent=`${d.total?offset+1:0} a ${Math.min(offset+100,d.total||0)} de ${d.total||0}`;el('anterior').disabled=offset===0;el('siguiente').disabled=offset+100>=(d.total||0);el('exportar').disabled=!proceso;
 const activo=proceso&&['DIAGNOSTICANDO','PAUSADO','APLICANDO','REVERTIENDO'].includes(proceso.estado);el('iniciar').disabled=!!activo;
 el('acciones').replaceChildren();if(!proceso)return;
 const b=(texto,fn)=>{const x=document.createElement('button');x.type='button';x.textContent=texto;x.onclick=fn;el('acciones').append(x);};
 const id=proceso.id;
 if(activo)b(proceso.estado==='PAUSADO'?'Reanudar':'Pausar',()=>accion(()=>api('/'+id+'/pausa',{reanudar:proceso.estado==='PAUSADO'})));
 if(['DIAGNOSTICADO','FINALIZADO'].includes(proceso.estado)&&r.APTO)b(`Corregir ${r.APTO} coincidencias confiables`,()=>pedir(`Se cambiarán ${r.APTO} ubicaciones. Los protegidos y las fichas que cambien desde el diagnóstico se conservarán. ¿Aplicar este lote?`,()=>api('/'+id+'/aplicar',{confirmar:true,cantidad:r.APTO})));
 if(!activo&&r.PROTEGIDO)b('Preparar revisión de propuestas sin historial',()=>accion(async()=>{await api('/'+id+'/candidatos',{});el('filtro').value='CANDIDATO';offset=0;version++;}));
 if(!activo&&r.CANDIDATO){
 if(el('filtro').value!=='CANDIDATO')b(`Ver ${r.CANDIDATO} propuestas para revisar`,()=>{el('filtro').value='CANDIDATO';offset=0;version++;cargar();});
 else b(`Aprobar ${r.CANDIDATO} propuestas sin historial`,()=>pedir(`Se cambiarán TODAS las ${r.CANDIDATO} propuestas precisas del listado, incluidas las de otras páginas. No existe historial que confirme si el punto actual se corrigió antes. Al confirmar autorizás expresamente este reemplazo. Los verdes y las correcciones registradas de SEC/APK seguirán bloqueados; cada ficha se verificará otra vez antes del cambio. Se guardará la ubicación anterior para revertir. ¿Aprobar este lote?`,()=>api('/'+id+'/aplicar-revisados',{confirmar:true,aceptar_origen_sin_verificar:true,cantidad:r.CANDIDATO})));
 }
 if(!activo&&r.APLICADO)b(`Revertir ${r.APLICADO} correcciones del lote`,()=>pedir(`Se recuperarán las ubicaciones anteriores de este lote, salvo las que tengan visitas o cambios posteriores. ¿Revertir?`,()=>api('/'+id+'/revertir',{confirmar:true})));
 }
 async function cargar(){
 if(enCurso||!dlg.open)return;enCurso=true;const v=version,id=proceso?.id;try{const d=await api((id?'/'+id:'')+consulta());if(v===version&&dlg.open)pintar(d);}catch(e){if(v===version)el('status').textContent=e.message;}finally{enCurso=false;if(v!==version&&dlg.open)cargar();}
 }
 boton.onclick=async()=>{if(dlg.open)return;version++;cancelar();dlg.showModal();el('status').textContent='Cargando diagnóstico…';try{const d=await api('/rutas');el('ruta').innerHTML='<option value="">Todo el padrón activo</option>'+d.rutas.map(x=>`<option value="${esc(x.id)}">${esc(x.nombre)}</option>`).join('');}catch(e){el('status').textContent=e.message;return;}await cargar();clearInterval(timer);timer=setInterval(()=>{if(!confirmacion)cargar();},5000);};
 el('cerrar').onclick=()=>dlg.close();dlg.addEventListener('close',()=>{clearInterval(timer);clearTimeout(busquedaTimer);version++;cancelar();});
 el('iniciar').onclick=()=>{const ruta=el('ruta'),texto=ruta.options[ruta.selectedIndex].text;pedir(`Iniciar diagnóstico de ${texto}. Se consultarán en Google las fichas sin protección conocida; puede generar consumo en la cuenta de Google Maps. Este paso no cambia ubicaciones.`,async()=>{const d=await api('',{confirmar:true,ruta_id:ruta.value||null});proceso=d.proceso;offset=0;el('filtro').value='';el('buscar').value='';version++;pintar(d);});};
 el('actualizar').onclick=()=>cargar();
 el('filtro').onchange=()=>{version++;offset=0;cancelar();cargar();};
 el('buscar').oninput=()=>{version++;offset=0;clearTimeout(busquedaTimer);busquedaTimer=setTimeout(cargar,250);};
 el('anterior').onclick=()=>{offset=Math.max(0,offset-100);version++;cargar();};el('siguiente').onclick=()=>{offset+=100;version++;cargar();};
 el('exportar').onclick=async()=>{if(!proceso)return;el('exportar').disabled=true;try{
 const d=await api('/'+proceso.id+consulta({offset:'0',exportar:'1'}));
 const cell=v=>'"'+String(v??'').replace(/^\s*[=+\-@]/,m=>"'"+m).replaceAll('"','""')+'"';
 const rows=[['Código','Cliente','Dirección maestro','Localidad','Latitud actual','Longitud actual','Latitud propuesta Google Maps','Longitud propuesta Google Maps','Diferencia metros','Resultado','Detalle'],...d.filas.map(x=>[x.ficha.codigo_cliente,x.ficha.nombre,x.ficha.direccion,x.ficha.localidad,x.ficha.latitud,x.ficha.longitud,x.propuesta?.latitud,x.propuesta?.longitud,x.propuesta?.distancia_m,nombres[x.estado],x.detalle])];
 const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='revision-ubicaciones.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }catch(e){el('status').textContent=e.message;}finally{el('exportar').disabled=false;}};
})();
