'use strict';
const SEC_API='https://sec-backend-gg4j.onrender.com/distribucion';
const codigoEntradaSEC=(document.querySelector('meta[name="sec-empresa"]')?.content||new URLSearchParams(location.search).get('empresa')||'').trim().toLowerCase();
const empresaFijaSEC=/^[a-z0-9_-]{1,50}$/.test(codigoEntradaSEC)?codigoEntradaSEC:'';
const $=s=>document.querySelector(s);let persona,empresas=[];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function tokenSEC(){return sessionStorage.getItem('sec-unificado-token')||sessionStorage.getItem('sec-distribucion-token')||'';}
async function pedir(path,options={}){const h={Authorization:'Bearer '+tokenSEC(),...options.headers};if((persona?.es_master||sessionStorage.getItem('sec-master-global')==='1')&&sessionStorage.getItem('sec-master-empresa'))h['X-SEC-Empresa']=sessionStorage.getItem('sec-master-empresa');if(options.body)h['Content-Type']='application/json';const r=await fetch(SEC_API+path,{...options,headers:h});let d;try{d=await r.json();}catch{throw Error('SEC no está disponible en este momento. Volvé a intentar.');}if(!r.ok){const e=Error(d.error||'No se pudo completar la operación');e.status=r.status;throw e;}return d;}
function limpiar(){for(const k of ['sec-unificado-token','sec-distribucion-token','sec-master-global','sec-master-empresa','sec-master-empresa-publica','sec-ingreso-confirmado'])sessionStorage.removeItem(k);localStorage.removeItem('esAdmin');localStorage.removeItem('vendedorId');persona=null;}
function guardar(d){limpiar();persona=d.usuario;sessionStorage.setItem('sec-ingreso-confirmado','20261201');sessionStorage.setItem('sec-unificado-token',d.token);if(persona.sectores.includes('DISTRIBUCION')||['ADMIN','SUPERVISOR','OPERADOR'].includes(persona.rol))sessionStorage.setItem('sec-distribucion-token',d.token);if(persona.es_master){sessionStorage.setItem('sec-master-global','1');sessionStorage.setItem('sec-master-empresa',persona.empresa_id);}localStorage.setItem('sec-empresa-ingreso',persona.empresa);}
async function empresasSesionSEC(){empresas=persona?.es_master?await pedir('/acceso/empresas'):[];}
function prepararEmpresaIngresoSEC(){
 const input=$('#empresa');input.value=empresaFijaSEC||'';
 input.closest('label').hidden=!!empresaFijaSEC;
 $('#credenciales-ingreso').hidden=false;$('#entrar').disabled=false;
 if(empresaFijaSEC){input.type='hidden';$('#ingreso > p').textContent='Ingresá con tu usuario y contraseña.';}
}
function opciones(){return '<option value="">Seleccioná una empresa</option>'+empresas.map(e=>`<option value="${esc(e.codigo)}">${esc(e.nombre)} · ${esc(e.codigo)}</option>`).join('');}
function destinoSector(u,sector){if(sector==='DISTRIBUCION')return 'distribucion/index.html';return ['VENDEDOR','TRADE_MARKETING'].includes(u.rol)?'vendedor.html':'comercial.html';}
function mostrar(){const u=persona;window.dispatchEvent(new CustomEvent('sec-empresa-ingreso',{detail:{codigo:u.empresa,nombre:u.empresa_nombre||u.empresa}}));$('#ingreso').hidden=true;$('#sesion').hidden=false;$('#bienvenida').textContent='Hola, '+u.nombre;$('#identidad').textContent=[u.empresa_nombre||u.empresa,u.legajo,u.es_master?'Administrador Master global':u.rol].join(' · ');$('#contexto').hidden=!u.es_master;$('#accesos-master').hidden=u.rol!=='ADMIN';$('#empresa-master').innerHTML=opciones();$('#empresa-master').value=empresas.find(e=>e.codigo.toLowerCase()===u.empresa.toLowerCase())?.codigo||'';$('#sectores').replaceChildren();$('#sectores').textContent='Consultando sectores de la empresa…';if(u.sectores.includes('COMERCIAL')&&['VENDEDOR','TRADE_MARKETING'].includes(u.rol))localStorage.setItem('vendedorId',u.usuario_id||u.id);else localStorage.removeItem('vendedorId');$('#usuarios').replaceChildren();if(typeof cargarSectoresEmpresaInicioSEC==='function')cargarSectoresEmpresaInicioSEC(persona,pedir,$('#sectores'));}
async function tarea(f){const estado=$('#estado');estado.textContent='';estado.hidden=true;try{await f();}catch(e){estado.textContent=e.message;estado.hidden=false;estado.focus();estado.scrollIntoView({block:'center',behavior:'smooth'});}finally{estado.hidden=!estado.textContent;}}
$('#empresa').onchange=()=>{const elegida=!!$('#empresa').value;$('#credenciales-ingreso').hidden=!elegida;$('#entrar').disabled=!elegida;if(elegida)$('#form-ingreso').elements.usuario.focus();};
$('#mostrar-clave').onchange=e=>$('#clave').type=e.target.checked?'text':'password';
$('#form-ingreso').onsubmit=e=>{e.preventDefault();tarea(async()=>{const btn=$('#entrar');btn.disabled=true;btn.textContent='Ingresando…';try{const data=await pedir('/acceso/login',{method:'POST',body:JSON.stringify({...Object.fromEntries(new FormData(e.target)),empresa:empresaFijaSEC||e.target.elements.empresa.value.trim()})});guardar(data);await empresasSesionSEC();e.target.elements.clave.value='';$('#mostrar-clave').checked=false;$('#clave').type='password';mostrar();}finally{btn.disabled=false;btn.textContent='Ingresar';}});};
$('#salir').onclick=()=>tarea(async()=>{await pedir('/acceso/logout',{method:'POST'});limpiar();$('#sesion').hidden=true;$('#ingreso').hidden=false;prepararEmpresaIngresoSEC();$('#form-ingreso').elements.usuario.focus();});
$('#cambiar').onclick=()=>tarea(async()=>{const codigo=$('#empresa-master').value;$('#sectores').replaceChildren();$('#sectores').textContent='Consultando empresa…';if(!codigo)throw Error('Seleccioná una empresa');const lista=await pedir('/master/empresas'),e=lista.find(e=>e.codigo===codigo);if(!e)throw Error('Empresa no disponible');const d=await pedir('/master/empresa',{method:'POST',body:JSON.stringify({empresa_publica_id:e.id})});sessionStorage.setItem('sec-master-empresa',d.id);sessionStorage.setItem('sec-master-empresa-publica',e.id);persona={...persona,empresa:d.codigo,empresa_nombre:d.nombre,empresa_id:d.id};mostrar();});
$('#consultar-usuarios').onclick=()=>tarea(async()=>{if(persona?.rol!=='ADMIN')throw Error('Solo Master y administradores de empresa pueden administrar usuarios');await cargarGestorSectoresSEC();await cargarPanelUsuariosSEC();await mostrarPanelUsuariosSEC($('#usuarios'),persona,pedir,()=>{limpiar();$('#sesion').hidden=true;$('#ingreso').hidden=false;});});
async function cargarPanelUsuariosSEC(){if(window.mostrarPanelUsuariosSEC)return;await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='sec-usuarios-panel.js?v=20261123-lavados-3';s.onload=resolve;s.onerror=()=>reject(Error('No se pudo cargar la lista de usuarios'));document.head.appendChild(s);});}

tarea(async()=>{
 prepararEmpresaIngresoSEC();
 if(empresaFijaSEC){
  const e=await pedir('/acceso/empresa/'+encodeURIComponent(empresaFijaSEC));
  document.querySelector('.marca h1').textContent=e.nombre;document.querySelector('.marca h1').style.cssText='font-size:28px;letter-spacing:normal';document.querySelector('.marca p').textContent='Ingreso a SEC';document.title='SEC · '+e.nombre;
  const logoIngresoSEC=e.logo||(String(e.codigo).toLowerCase()==='rebesa'?'assets/logo-rebesa.jpg':null);if(logoIngresoSEC){const img=document.querySelector('.logo-marca-sec');img.src=logoIngresoSEC;img.alt=e.nombre;img.hidden=false;img.style.background='white';}
  window.dispatchEvent(new CustomEvent('sec-empresa-ingreso',{detail:e}));
 }
 const navegacion=performance.getEntriesByType('navigation')[0]?.type;
 let regresoInterno=false;try{regresoInterno=!!document.referrer&&new URL(document.referrer).origin===location.origin&&new URL(document.referrer).pathname!==location.pathname;}catch{}
 const reanudar=tokenSEC()&&sessionStorage.getItem('sec-ingreso-confirmado')==='20261201'&&navegacion!=='reload'&&(regresoInterno||navegacion==='back_forward');
 if(!reanudar){if(tokenSEC())try{await pedir('/acceso/logout',{method:'POST'});}catch{}limpiar();prepararEmpresaIngresoSEC();$('#sectores').replaceChildren();$('#sesion').hidden=true;$('#ingreso').hidden=false;}
 if(reanudar){try{
  persona=await pedir('/acceso/me');
  if(empresaFijaSEC&&String(persona.empresa).toLowerCase()!==empresaFijaSEC){limpiar();prepararEmpresaIngresoSEC();return;}
  if(persona.es_master){sessionStorage.setItem('sec-master-global','1');if(!sessionStorage.getItem('sec-master-empresa'))sessionStorage.setItem('sec-master-empresa',persona.empresa_id);}
  await empresasSesionSEC();mostrar();
 }catch(e){if(e.status===401){limpiar();prepararEmpresaIngresoSEC();}else throw e;}}
});

async function cargarGestorSectoresSEC(){if(window.formularioSectoresSEC)return;await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='sectores-usuarios-sec.js?v=20261118-1';s.onload=resolve;s.onerror=()=>reject(Error('No se pudo cargar la administración de sectores'));document.head.appendChild(s);});}
