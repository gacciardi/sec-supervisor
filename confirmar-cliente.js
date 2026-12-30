(function(){
 'use strict';
 const API='https://sec-backend-gg4j.onrender.com',vendedor=localStorage.getItem('vendedorId');
 const dia=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}).format(new Date());
 const key='sec-confirmaciones-v1:'+vendedor;
 let estado={avisos:[],envios:[]},enviando=false,actual=null;
 try{estado=JSON.parse(localStorage.getItem(key))||estado;}catch{}
 estado.avisos=Array.isArray(estado.avisos)?estado.avisos:[];estado.envios=Array.isArray(estado.envios)?estado.envios:[];
 const guardar=()=>localStorage.setItem(key,JSON.stringify(estado));
 const uid=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(Number(c)^crypto.getRandomValues(new Uint8Array(1))[0]&15>>Number(c)/4).toString(16));
 const style=document.createElement('style');style.textContent='#secConfirmarDialog{width:min(90vw,420px);border:0;border-radius:18px;padding:22px;z-index:99999;box-sizing:border-box}#secConfirmarDialog::backdrop{background:#0008}#secConfirmarDialog button{display:block;width:100%;min-height:52px;margin-top:12px;border:0;border-radius:10px;font-size:18px;padding:12px}#secConfirmarAbrir{position:fixed;bottom:78px;right:10px;z-index:1800;background:#0f172a;color:white;border:0;border-radius:12px;padding:12px;max-width:65vw}';document.head.append(style);
 const dialog=document.createElement('dialog');dialog.id='secConfirmarDialog';dialog.setAttribute('aria-labelledby','secConfirmarTitulo');
 dialog.innerHTML='<h2 id="secConfirmarTitulo">Cliente detectado</h2><p id="secConfirmarNombre"></p><p>¿El cliente compró?</p><button data-resultado="ATENDIDO" data-compra="true" style="background:#15803d;color:white">Compró</button><button data-resultado="ATENDIDO" data-compra="false" style="background:#075985;color:white">No compró</button><button data-resultado="CERRADO" style="background:#7c3aed;color:white">Estaba cerrado</button><button id="secConfirmarLuego">Responder después / solo pasé</button><p id="secConfirmarEstado" role="status" aria-live="polite"></p>';
 const abrir=document.createElement('button');abrir.id='secConfirmarAbrir';abrir.type='button';abrir.hidden=true;document.body.append(dialog,abrir);
 function pendientes(){return estado.avisos.filter(a=>a.dia===dia()&&!a.respondido);}
 function indicador(){const n=pendientes().length,p=estado.envios.length;abrir.hidden=!n&&!p;abrir.textContent=p?`${p} confirmación(es) pendiente(s) de envío`:`Confirmar cliente (${n})`;}
 function mostrar(){if(dialog.open)return;actual=pendientes()[0];if(!actual){indicador();return;}document.getElementById('secConfirmarNombre').textContent=actual.nombre;document.getElementById('secConfirmarEstado').textContent='El GPS registra el paso. Tu respuesta confirma el resultado.';dialog.showModal();}
 abrir.onclick=()=>{mostrar();sincronizar();};
 document.getElementById('secConfirmarLuego').onclick=()=>{dialog.close();actual=null;indicador();};
 dialog.addEventListener('cancel',()=>{actual=null;indicador();});
 dialog.querySelectorAll('[data-resultado]').forEach(b=>b.onclick=()=>{
  if(!actual)return;const aviso=actual;
  estado.envios.push({evento_id:uid(),visita_id:aviso.id,resultado:b.dataset.resultado,...(b.dataset.compra?{compra:b.dataset.compra==='true'}:{}),token:aviso.token});aviso.respondido=true;
  try{guardar();}catch{estado.envios.pop();aviso.respondido=false;document.getElementById('secConfirmarEstado').textContent='No hay espacio para guardar. Liberá espacio y reintentá.';return;}
  dialog.close();actual=null;indicador();sincronizar();
 });
 async function sincronizar(){if(enviando||!navigator.onLine||!estado.envios.length)return;enviando=true;try{
  while(estado.envios.length){const e=estado.envios[0],r=await fetch(API+'/visitas/confirmacion',{method:'POST',headers:{'Content-Type':'application/json','X-SEC-Confirmacion':e.token},body:JSON.stringify({evento_id:e.evento_id,visita_id:e.visita_id,resultado:e.resultado,...(typeof e.compra==='boolean'?{compra:e.compra}:{})}),signal:AbortSignal.timeout(20000)});let d;try{d=await r.json();}catch{throw Error('Respuesta incompleta');}
   if(!r.ok){abrir.hidden=false;abrir.textContent=d.error||'Confirmación pendiente de envío';return;}
   estado.envios.shift();guardar();if(typeof cargarDatos==='function')await cargarDatos(false);
  }
 }catch{}finally{enviando=false;indicador();}}
 window.SECConfirmarCliente={recibir(datos){
  if(datos?.estado!=='DENTRO'||!datos.visita_id||!datos.confirmacion_token)return;
  if(window.SECAndroid&&typeof window.SECAndroid.confirmarCliente==='function'){window.SECAndroid.confirmarCliente(JSON.stringify(datos));return;}
  let previo=estado.avisos.find(a=>a.id===datos.visita_id);
  if(previo){previo.token=datos.confirmacion_token;guardar();return;}
  const c=typeof clientes!=='undefined'?clientes.find(c=>String(c.id)===String(datos.cliente_id)):null;
  estado.avisos.push({id:datos.visita_id,token:datos.confirmacion_token,dia:dia(),nombre:[c?.codigo_cliente,c?.nombre||datos.cliente,c?.direccion].filter(Boolean).join(' · '),respondido:false});
  estado.avisos=estado.avisos.filter(a=>a.dia===dia()||estado.envios.some(e=>e.visita_id===a.id));guardar();indicador();mostrar();
 }};
 window.addEventListener('online',sincronizar);setInterval(sincronizar,30000);indicador();sincronizar();
})();

