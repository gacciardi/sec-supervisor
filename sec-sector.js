'use strict';
(async()=>{
 const estado=document.getElementById('estado'),host=document.getElementById('tarjetas-sector');
 try{
  const headers={Authorization:'Bearer '+(sessionStorage.getItem('sec-unificado-token')||sessionStorage.getItem('sec-distribucion-token')||'')};
  if(sessionStorage.getItem('sec-master-global')==='1'&&sessionStorage.getItem('sec-master-empresa'))headers['X-SEC-Empresa']=sessionStorage.getItem('sec-master-empresa');
  const base='https://sec-backend-gg4j.onrender.com/distribucion/acceso/';
  const r=await fetch(base+'sectores-empresa',{headers,cache:'no-store'});
  if(!r.ok)throw Error('Ingresá en SEC con un usuario autorizado para esta empresa');
  const filas=await r.json(),id=new URLSearchParams(location.search).get('id'),s=filas.find(x=>x.id===id);
  if(!s)throw Error('Este sector no está disponible para tu empresa y usuario');
  document.getElementById('nombre-sector').textContent=s.nombre;
  document.title='SEC · '+s.nombre;
  const identidad=await fetch(base+'identidad-empresa',{headers,cache:'no-store'});
  if(!identidad.ok)throw Error('No se pudo cargar la identidad de la empresa');
  const empresa=await identidad.json();
  if(empresa.id!==s.empresa_id)throw Error('La empresa cambió. Volvé al inicio SEC.');
  document.getElementById('empresa-sector').textContent=empresa.nombre;
  const logo=document.querySelector('.header-sec img');
  if(empresa.logo&&/^data:image\/(png|jpeg|webp);base64,/.test(empresa.logo)){logo.src=empresa.logo;logo.alt='Logo de '+empresa.nombre;}
  estado.textContent='';estado.hidden=true;
  await cargarTarjetasMenuSEC(host,{id:s.id});
  if(['safe','interplanta'].includes(String(empresa.codigo).toLowerCase())){
   for(const a of host.querySelectorAll('a[href]')){
    const u=new URL(a.href,location.href),h=a.querySelector('h3'),p=a.querySelector('p');
    if(String(empresa.codigo).toLowerCase()==='safe'&&u.pathname.endsWith('/clientes.html')){if(p)p.textContent='Alta, edición y búsqueda de los clientes de Safe.';}
    if(h)h.textContent=h.textContent.replace(/Vendedores/g,'Choferes').replace(/vendedores/g,'choferes').replace(/Vendedor/g,'Chofer').replace(/vendedor/g,'chofer');
    if(p)p.textContent=p.textContent.replace(/vendedores/gi,'choferes').replace(/vendedor/g,'chofer');
   }
  }
  if(!host.children.length){estado.hidden=false;estado.textContent='Todavía no hay tarjetas disponibles para este sector y tu perfil.';}
 }catch(e){host.replaceChildren();estado.hidden=false;estado.textContent=e.message;}
})();
