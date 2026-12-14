'use strict';
(()=>{
 let instalacion;
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instalacion=e;const b=document.getElementById('instalar-sec');if(b)b.hidden=false;});
 function configurar(e){
  const codigo=String(e.codigo).toLowerCase();if(!/^[a-z0-9_-]{1,50}$/.test(codigo))return;
  const url=new URL('/index.html',location.origin);url.searchParams.set('empresa',codigo);
  // Se descarga un enlace, nunca credenciales ni una sesión.
  const bloque=document.getElementById('acceso-pc');bloque.hidden=false;
  document.getElementById('descargar-acceso').onclick=()=>{
   const blob=new Blob(['[InternetShortcut]\r\nURL='+url.href+'\r\n'],{type:'application/internet-shortcut'}),a=document.createElement('a'),href=URL.createObjectURL(blob);
   a.href=href;a.download='SEC-'+codigo+'.url';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
   document.getElementById('ayuda-acceso').textContent='Buscá SEC-'+codigo+'.url en Descargas y movelo al Escritorio.';
  };
  if(['safe','rebesa'].includes(codigo)){
   const manifest=document.createElement('link');manifest.rel='manifest';manifest.href='/ingreso/'+codigo+'/manifest.webmanifest';document.head.appendChild(manifest);
  }
  document.getElementById('instalar-sec').onclick=async()=>{if(!instalacion)return;await instalacion.prompt();await instalacion.userChoice;instalacion=null;document.getElementById('instalar-sec').hidden=true;};
 }
 window.addEventListener('sec-empresa-ingreso',e=>configurar(e.detail));
})();