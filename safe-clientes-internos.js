'use strict';
async function iniciarClientesSafe(){
 const host=document.querySelector('.container'),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const campos=[['codigo','Código cliente',true],['nombre','Nombre de fantasía',true],['razon_social','Razón social'],['cuit','CUIT'],['direccion','Dirección',true],['localidad','Localidad',true],['provincia','Provincia',true],['contacto','Contacto'],['telefono','Teléfono'],['email','Email'],['latitud','Latitud'],['longitud','Longitud']];
 let clientes=[],editando=null,ocupado=false;
 const area=secOrigenSector==='7f890790-c2e7-4a91-9f4a-ab8cab766706'?'WAREHOUSE':'LOGISTICA';
 async function api(ruta,body,method='GET'){
  const r=await fetch('https://sec-backend-gg4j.onrender.com/distribucion/safe'+ruta,{method,cache:'no-store',headers:{'Content-Type':'application/json','X-Safe-Area':area},...(body?{body:JSON.stringify(body)}:{})}),d=await r.json();
  if(!r.ok)throw Error(d.error||'No se pudo completar la operación');return d;
 }
 host.innerHTML='<h2 id="safe-cliente-titulo">Nuevo cliente</h2><p>Concesionarias de Safe. Esta ficha es la misma que utilizan Warehouse, Logística y los envíos.</p><form id="safe-cliente-form"><div class="filters">'+campos.map(([k,l,req])=>'<label>'+l+'<input name="'+k+'" '+(req?'required ':'')+(k==='latitud'||k==='longitud'?'type="number" step="any" min="'+(k==='latitud'?-90:-180)+'" max="'+(k==='latitud'?90:180)+'"':'type="'+(k==='email'?'email':'text')+'"')+' maxlength="'+(k==='direccion'?250:k==='nombre'||k==='razon_social'||k==='contacto'||k==='email'?150:k==='codigo'?50:k==='telefono'?60:100)+'"></label>').join('')+'</div><button type="submit">Guardar cliente</button> <button type="button" id="safe-cliente-cancelar">Cancelar edición</button></form><p id="safe-clientes-estado" role="status" aria-live="polite"></p><hr><h2>Clientes cargados</h2><div class="filters"><input type="search" id="safe-clientes-buscar" placeholder="Código, nombre, dirección o localidad…" aria-label="Buscar clientes"><label><input type="checkbox" id="safe-clientes-bajas"> Mostrar dados de baja</label><button id="safe-clientes-actualizar" type="button">Actualizar</button></div><p id="safe-clientes-total"></p><div class="tabla-clientes-wrap"><table class="tabla-clientes" style="table-layout:auto;min-width:1000px"><thead><tr>'+['Código','Nombre','Razón social','Dirección','Localidad','Provincia','Contacto / teléfono','Ubicación','Estado','Acciones'].map(t=>'<th style="width:auto">'+t+'</th>').join('')+'</tr></thead><tbody id="safe-clientes-filas"></tbody></table></div>';
 document.querySelector('header p').textContent='Clientes y concesionarias de Safe';
 document.querySelectorAll('nav a').forEach(a=>{const u=new URL(a.href,location.href);if(u.pathname.endsWith('/importar-clientes.html')||a.hasAttribute('onclick'))a.hidden=true;});
 const form=host.querySelector('form'),estado=host.querySelector('#safe-clientes-estado'),normal=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 function reset(){editando=null;form.reset();host.querySelector('#safe-cliente-titulo').textContent='Nuevo cliente';}
 function render(){
  const q=normal(host.querySelector('#safe-clientes-buscar').value),bajas=host.querySelector('#safe-clientes-bajas').checked,rs=clientes.filter(c=>(bajas||c.activo!==false)&&campos.some(([k])=>normal(c[k]).includes(q)));
  host.querySelector('#safe-clientes-total').textContent=rs.length+' cliente(s) encontrado(s).';
  host.querySelector('tbody').innerHTML=rs.length?rs.map(c=>'<tr>'+[c.codigo,c.nombre,c.razon_social,c.direccion,c.localidad,c.provincia,[c.contacto,c.telefono].filter(Boolean).join(' · ')].map(x=>'<td>'+esc(x)+'</td>').join('')+'<td>'+(c.latitud!=null&&c.longitud!=null?'<a href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(c.latitud+','+c.longitud)+'" target="_blank" rel="noopener">Ver mapa</a>':'Sin coordenadas')+'</td><td>'+(c.activo?'Activo':'Baja')+'</td><td><button data-editar="'+esc(c.id)+'">Editar</button> <button data-estado="'+esc(c.id)+'">'+(c.activo?'Dar de baja':'Reactivar')+'</button></td></tr>').join(''):'<tr><td colspan="10">No hay coincidencias para esta búsqueda.</td></tr>';
 }
 async function cargar(){clientes=await api('/concesionarias');render();}
 form.onsubmit=async e=>{e.preventDefault();if(ocupado)return;const datos=Object.fromEntries(new FormData(form));if((datos.latitud==='')!==(datos.longitud==='')){estado.textContent='Completá latitud y longitud juntas.';return;}datos.latitud=datos.latitud===''?null:Number(datos.latitud);datos.longitud=datos.longitud===''?null:Number(datos.longitud);datos.activo=editando?editando.activo:true;ocupado=true;const boton=form.querySelector('[type=submit]');boton.disabled=true;try{await api('/concesionarias'+(editando?'/'+editando.id:''),datos,editando?'PUT':'POST');reset();await cargar();estado.textContent='Cliente guardado. La ficha también está actualizada en Logística y Warehouse.';}catch(e){estado.textContent=e.message;}finally{ocupado=false;boton.disabled=false;}};
 host.querySelector('tbody').onclick=async e=>{
  const b=e.target.closest('button');if(!b||ocupado)return;const c=clientes.find(x=>x.id===(b.dataset.editar||b.dataset.estado));if(!c)return;
  if(b.dataset.editar){editando=c;for(const [k]of campos)form.elements[k].value=c[k]??'';host.querySelector('#safe-cliente-titulo').textContent='Editar cliente: '+c.nombre;form.scrollIntoView({behavior:'smooth',block:'start'});form.elements.codigo.focus();return;}
  if(!confirm('¿'+(c.activo?'Dar de baja':'Reactivar')+' a '+c.nombre+'?'))return;
  ocupado=true;b.disabled=true;try{await api('/concesionarias/'+c.id+'/estado',{activo:!c.activo},'PUT');await cargar();if(editando?.id===c.id)reset();estado.textContent='Estado actualizado.';}catch(e){estado.textContent=e.message;}finally{ocupado=false;b.disabled=false;}
 };
 host.querySelector('#safe-cliente-cancelar').onclick=reset;
 host.querySelector('#safe-clientes-buscar').oninput=render;
 host.querySelector('#safe-clientes-bajas').onchange=render;
 host.querySelector('#safe-clientes-actualizar').onclick=()=>cargar().catch(e=>estado.textContent=e.message);
 try{await cargar();}catch(e){estado.textContent=e.message;}
}
