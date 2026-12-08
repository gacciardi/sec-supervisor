'use strict';
(function(){
 const titulo='Posible limitación de altura';
 function mensaje(a){
  const d=Number(a.distancia_m),distancia=d<150?'muy cerca':`a ${(d/1000).toLocaleString('es-AR',{maximumFractionDigits:1})} km`;
  const altura=a.altura_m==null?'altura no informada':`mínima informada: ${Number(a.altura_m).toLocaleString('es-AR',{minimumFractionDigits:2,maximumFractionDigits:2})} m`;
  return `Viaje ${a.viaje}${a.interno?' · Camión '+a.interno:''} · ${distancia} cuando se generó el aviso · ${altura}`;
 }
 function iniciar(api,host){
  const panel=document.createElement('aside'),nombre=document.createElement('strong'),estado=document.createElement('small');
  nombre.textContent='Alertas de altura del conductor';estado.setAttribute('role','status');
  panel.className='safe-altura-vivo';host.prepend(panel);panel.append(nombre,estado);
  const lista=document.createElement('ul');lista.setAttribute('aria-live','polite');panel.append(lista);
  const vista=document.createElement('div');vista.className='safe-altura-llamada';vista.hidden=true;
  vista.setAttribute('role','alert');document.body.append(vista);
  const top=typeof vista.showPopover==='function';
  if(top)vista.setAttribute('popover','manual');
  let retirar;
  function mostrar(texto){
   vista.textContent=titulo+': '+texto+'. Verificar señalización.';
   vista.hidden=false;
   if(top&&!vista.matches(':popover-open'))vista.showPopover();
   clearTimeout(retirar);retirar=setTimeout(()=>{if(top&&vista.matches(':popover-open'))vista.hidePopover();vista.hidden=true;},10000);
  }
  if('Notification' in window&&Notification.permission==='default'){
   const boton=document.createElement('button');boton.type='button';boton.textContent='Permitir avisos de escritorio';
   boton.onclick=async()=>{try{if(await Notification.requestPermission()!=='default')boton.remove();}catch{}};
   panel.append(boton);
  }
  const vistos=new Set();let pendiente=false;
  async function revisar(){
   if(pendiente)return;pendiente=true;
   try{
    const d=await api('/alertas-altura');
    const avisos=Array.isArray(d.avisos)?d.avisos:[];
    panel.classList.toggle('con-avisos',avisos.length>0);
    estado.textContent=avisos.length?' · últimos cinco minutos.':' · Sin avisos recientes. No confirma el paso.';
    lista.replaceChildren(...avisos.map(a=>{const li=document.createElement('li');li.textContent=mensaje(a);return li;}));
    const nuevos=avisos.filter(a=>!vistos.has(a.id));
    if(nuevos.length){
     const a=nuevos[0],texto=mensaje(a);
     mostrar(texto+(nuevos.length>1?` (+${nuevos.length-1} aviso(s) en Safe)`:''));
     if(document.hidden&&'Notification' in window&&Notification.permission==='granted'){
      try{const n=new Notification(titulo,{body:texto,tag:'safe-altura-'+a.id});
       n.onclick=()=>{window.focus();n.close();};setTimeout(()=>n.close(),20000);}catch{}
     }
    }
    if(vistos.size>500)vistos.clear();
    avisos.forEach(a=>vistos.add(a.id));
   }catch{
    estado.textContent=' · No se puede comprobar si hay avisos nuevos.';lista.replaceChildren();panel.classList.remove('con-avisos');
   }finally{pendiente=false;}
  }
  revisar();
  const timer=setInterval(revisar,9000);
  document.addEventListener('visibilitychange',revisar);
  window.addEventListener('pagehide',e=>{if(!e.persisted){clearInterval(timer);clearTimeout(retirar);document.removeEventListener('visibilitychange',revisar);}}, {once:false});
 }
 window.SafeAlertasAltura={iniciar};
})();
