 'use strict';
const presentacionTarjetasSEC={"produccion.html":["📈","Inicio GPS, visitas, compras y jornada diaria por vendedor."],"clientes.html":["🏪","Alta, edición, búsqueda, geolocalización e importación."],"mapa.html":["🗺️","Vista de clientes, estados y ubicaciones GPS."],"visitas.html":["✅","Registro de visitas y recreación histórica de recorridos."],"cobertura.html":["📊","Avance diario por vendedor y cumplimiento."],"biblioteca-fotos.html":["📷","Consulta de fotografías y evidencias registradas durante las visitas."],"plan-trabajo.html":["📋","Clientes asignados por vendedor y fecha, con visitados, pendientes y cobertura."],"gestion-ejecucion.html":["🟣","Clasificación y administración de las visitas de ejecución."],"dashboard-vendedores.html":["👥","Rendimiento, cobertura, pendientes y último GPS."],"vehiculos":["🚛","Internos y patentes de los vehículos de la empresa."],"mantenimiento":["🔧","Trabajos preventivos, reparaciones y anomalías de la flota."],"combustible":["⛽","Cargas, consumo y emisiones estimadas de la flota."],"lavados":["🧽","Registro e historial de lavados de los vehículos."],"asignacion":["📋","Asignación de conductor y vehículo a cada reparto."],"rendicion-chofer":["💰","Cobros por cliente y despacho para consultar e imprimir."],"alertas":["⚠️","Alertas operativas y pedidos de asistencia de los conductores."],"rendicion":["💰","Consultar rendiciones por fecha y chofer."],"estadisticas":["📊","Informes, gráficos y detalle de entregas, rechazos y cobranza."]};
Object.assign(presentacionTarjetasSEC,{"usuarios.html":["👤","Alta y edición de los usuarios de esta empresa."],"supervisor.html":["🖥️","Centro de control con vendedores, recorridos y alertas."],"trade-marketing.html":["🟠","Asignación y seguimiento de visitas de Trade Marketing."],"reemplazos-ruta.html":["🔄","Reemplazos temporales de vendedores en sus rutas."],"historial-coordenadas.html":["📍","Historial y exportación de cambios de coordenadas."],"auditoria.html":["🔎","Diagnóstico de recorridos, geocercas y visitas."],"recrear-recorrido.html":["▶️","Reproducción del recorrido histórico GPS."],"alertas.html":["⚠️","Alertas operativas y desvíos detectados."],"pendientes.html":["📌","Clientes programados aún no visitados."],"importar-clientes.html":["📥","Carga masiva de los clientes de esta empresa."],"configuracion-rutas.html":["⚙️","Administración de rutas de esta empresa."]});
function presentacionTarjetaSEC(t,url){const key=url.pathname.endsWith('/distribucion/index.html')?(url.searchParams.get('tarjeta')||url.searchParams.get('seccion')):url.pathname.split('/').pop(),base=presentacionTarjetasSEC[key];return {icono:base&&(!t.icono||['📁','📂'].includes(t.icono.trim()))?base[0]:t.icono||'📁',descripcion:base&&/^Acceso a /i.test(t.descripcion||'')?base[1]:t.descripcion||''};}
async function cargarTarjetasMenuSEC(host,sector){if(!host)return;host.querySelectorAll('[data-tarjeta-sec]').forEach(n=>n.remove());const headers={Authorization:'Bearer '+(sessionStorage.getItem('sec-unificado-token')||sessionStorage.getItem('sec-distribucion-token')||'')};if(sessionStorage.getItem('sec-master-global')==='1'&&sessionStorage.getItem('sec-master-empresa'))headers['X-SEC-Empresa']=sessionStorage.getItem('sec-master-empresa');try{const r=await fetch('https://sec-backend-gg4j.onrender.com/distribucion/acceso/tarjetas?'+(typeof sector==='object'?'sector_id='+encodeURIComponent(sector.id):'sector='+encodeURIComponent(sector)),{headers});if(!r.ok)throw Error('No se pudieron actualizar las tarjetas asignadas');const rows=await r.json();if(!host.isConnected)return;for(const t of rows){const url=new URL(t.url,location.origin+'/');if(url.origin!==location.origin)continue;if(typeof sector==='object')url.searchParams.set('origen_sector',sector.id);const a=document.createElement('a');a.className='menu-card';a.dataset.tarjetaSec=t.id;a.href=url.href;const h=document.createElement('h3'),p=document.createElement('p');const presentacion=presentacionTarjetaSEC(t,url);h.textContent=presentacion.icono+' '+t.titulo;p.textContent=presentacion.descripcion;a.append(h,p);host.appendChild(a);}}catch(e){if(!host.isConnected)return;const p=document.createElement('p');p.dataset.tarjetaSec='estado';p.textContent=e.message+'. Los accesos habituales siguen disponibles.';host.appendChild(p);}if(host.id==='tarjetas-sector')ordenarTarjetasSectorSEC(host,sector);}
function ordenarTarjetasSectorSEC(menu,sector){
 if(!menu.isConnected||menu.dataset.ordenSec)return;
 const tarjetas=()=>Array.from(menu.children).filter(n=>n.matches('.menu-card'));
 if(tarjetas().length<2)return;
 menu.dataset.ordenSec='1';
 const boton=document.createElement('button'),estado=document.createElement('p');
 boton.type='button';boton.textContent='Ordenar tarjetas';boton.style.marginTop='1rem';
 boton.setAttribute('aria-pressed','false');estado.setAttribute('role','status');
 menu.after(boton,estado);
 const empresa=sessionStorage.getItem('sec-master-empresa')||'';
 const clave='sec-sector-orden:'+JSON.stringify([empresa,typeof sector==='object'?sector.id:sector]);
 const id=tarjeta=>tarjeta.dataset.tarjetaSec?'asignada:'+tarjeta.dataset.tarjetaSec
  :tarjeta.getAttribute('href')||tarjeta.querySelector('h3')?.textContent?.trim();
 let ordenando=false,origen=null;
 try{
  const guardadas=JSON.parse(localStorage.getItem(clave)||'[]');
  if(Array.isArray(guardadas)){
   const porId=new Map(tarjetas().map(t=>[id(t),t]));
   for(const key of guardadas){
    const tarjeta=porId.get(key);
    if(tarjeta){menu.insertBefore(tarjeta,menu.querySelector(':scope > [data-tarjeta-sec="estado"]'));porId.delete(key);}
   }
   for(const tarjeta of porId.values())menu.insertBefore(tarjeta,menu.querySelector(':scope > [data-tarjeta-sec="estado"]'));
  }
 }catch{}
 function mover(tarjeta,destino){
  const lista=tarjetas(),desde=lista.indexOf(tarjeta),hasta=lista.indexOf(destino);
  if(desde<0||hasta<0||desde===hasta)return;
  destino[desde<hasta?'after':'before'](tarjeta);
  try{
   localStorage.setItem(clave,JSON.stringify(tarjetas().map(id)));
   estado.textContent='Orden guardado en este navegador.';
  }catch{estado.textContent='El navegador no pudo guardar el orden.';}
 }
 boton.onclick=()=>{
  ordenando=!ordenando;
  boton.setAttribute('aria-pressed',String(ordenando));
  boton.textContent=ordenando?'Terminar de ordenar':'Ordenar tarjetas';
  menu.classList.toggle('ordenando-tarjetas',ordenando);
  for(const tarjeta of tarjetas()){
   tarjeta.draggable=ordenando;
   if(!tarjeta.matches('a,button'))tarjeta.tabIndex=ordenando?0:-1;
  }
  estado.textContent=ordenando?'Arrastrá una tarjeta hasta su nueva posición. Con el teclado, enfocá una tarjeta y usá las flechas.':'';
 };
 const tarjetaDe=e=>e.target.closest('.menu-card');
 menu.addEventListener('click',e=>{
  if(ordenando&&tarjetaDe(e)){e.preventDefault();e.stopPropagation();}
 },true);
 menu.addEventListener('dragstart',e=>{
  origen=ordenando?tarjetaDe(e):null;
  if(!origen){e.preventDefault();return;}
  e.dataTransfer.effectAllowed='move';
  e.dataTransfer.setData('text/plain',id(origen));
  origen.classList.add('tarjeta-arrastrada');
 });
 menu.addEventListener('dragover',e=>{
  if(origen&&tarjetaDe(e)){e.preventDefault();e.dataTransfer.dropEffect='move';}
 });
 menu.addEventListener('drop',e=>{
  const destino=tarjetaDe(e);
  if(origen&&destino){e.preventDefault();mover(origen,destino);}
 });
 menu.addEventListener('dragend',()=>{origen?.classList.remove('tarjeta-arrastrada');origen=null;});
 menu.addEventListener('keydown',e=>{
  const tarjeta=tarjetaDe(e);
  const paso={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];
  if(!ordenando||!tarjeta||!paso)return;
  e.preventDefault();
  const lista=tarjetas();
  mover(tarjeta,lista[lista.indexOf(tarjeta)+paso]);
  tarjeta.focus();
 });
}

document.addEventListener('DOMContentLoaded',()=>{const host=document.querySelector('[data-menu-tarjetas-sec]');if(host)cargarTarjetasMenuSEC(host,host.dataset.menuTarjetasSec).then(()=>ordenarTarjetasSectorSEC(host,host.dataset.menuTarjetasSec));});

