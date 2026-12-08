'use strict';
(function(){
 const R=30, CELL=1000, DAY=86400000, MAX_AGE=30;
 function decodificar(valor){
  if(typeof valor!=='string'||!valor.length||valor.length>160000)return [];
  let i=0,lat=0,lng=0;const out=[];
  function parte(){
   let n=0,m=1;
   for(let k=0;k<6&&i<valor.length;k++){
    const b=valor.charCodeAt(i++)-63;
    if(b<0||b>63)throw Error('Recorrido inválido');
    n+=(b&31)*m;m*=32;
    if(b<32)return n%2?-(n+1)/2:n/2;
   }
   throw Error('Recorrido incompleto');
  }
  try{while(i<valor.length){lat+=parte();lng+=parte();if(Math.abs(lat)>9000000||Math.abs(lng)>18000000)return [];out.push([lat/1e5,lng/1e5]);}}catch{return [];}
  return out;
 }
 function altura(valor){
  const s=String(valor??'').trim().replace(',','.');
  if(!/^\d{1,2}(?:\.\d{1,2})?$/.test(s))return null;
  const n=Number(s);return n>=1&&n<=10?n:null;
 }
 // Approximate distance for proximity screening only. A nearby point can be on a different road or lane.
 function buscar(ruta, catalogo, alto, hoy=Date.now()){
  const base={estado:'sin_verificar',puntos:[],total:0,fecha:null};
  if(!Array.isArray(ruta)||ruta.length<2)return {...base,motivo:'Calculá primero el recorrido.'};
  if(!catalogo||!Array.isArray(catalogo.puntos)||!catalogo.puntos.length)return {...base,motivo:'El catálogo no está disponible.'};
  const fecha=catalogo.actualizado, t=Date.parse(fecha);
  if(!Number.isFinite(t)||t>hoy+DAY||hoy-t>MAX_AGE*DAY)return {...base,fecha,motivo:'El catálogo está desactualizado o no tiene fecha verificable.'};
  // Use a common latitude for all points so parallel roads do not shift relative to the route.
  const k=111320*Math.cos(ruta[0][0]*Math.PI/180);
  const xy=([lat,lng])=>[lng*k,lat*110574];
  const mapa=new Map(), compatibles=[], puntos=[];
  for(const p of catalogo.puntos){
   if(!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1]))continue;
   const [x,y]=xy(p),col=Math.floor(x/CELL),fila=Math.floor(y/CELL),key=col+':'+fila;
   const q={x,y,p};compatibles.push(q);if(!mapa.has(key))mapa.set(key,[]);mapa.get(key).push(q);
  }
  if(!compatibles.length)return {...base,fecha,motivo:'El catálogo no contiene puntos válidos.'};
  const encontrados=new Map();
  let [ax,ay]=xy(ruta[0]);
  for(let i=1;i<ruta.length;i++){
   const [bx,by]=xy(ruta[i]),dx=bx-ax,dy=by-ay,d2=dx*dx+dy*dy;
   const l=Math.floor((Math.min(ax,bx)-R)/CELL),r=Math.floor((Math.max(ax,bx)+R)/CELL),b=Math.floor((Math.min(ay,by)-R)/CELL),t=Math.floor((Math.max(ay,by)+R)/CELL);
   const lotes=[];
   if((r-l+1)*(t-b+1)>1000)lotes.push(compatibles);
   else for(let x=l;x<=r;x++)for(let y=b;y<=t;y++){const celda=mapa.get(x+':'+y);if(celda)lotes.push(celda);}
   for(const lote of lotes)for(const {x,y,p} of lote){
    const frac=d2?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/d2)):0;
    const dist=Math.hypot(x-ax-frac*dx,y-ay-frac*dy);
    if(dist>R)continue;
    const key=p.join('|'),prev=encontrados.get(key);
    if(!prev||dist<prev.dist)encontrados.set(key,{dist,lat:p[0],lng:p[1],limite:Number.isFinite(p[2])?p[2]:null});
   }
   ax=bx;ay=by;
  }
  for(const p of encontrados.values()){
   const estado=p.limite===null?'sin_altura':alto===null?'sin_altura_equipo':alto>=p.limite?'posible_incompatibilidad':'consultar';
   puntos.push({...p,estado});
  }
  const orden={posible_incompatibilidad:0,sin_altura:1,sin_altura_equipo:2,consultar:3};
  puntos.sort((a,b)=>orden[a.estado]-orden[b.estado]||a.dist-b.dist);
  return {...base,fecha,puntos:puntos.slice(0,30),total:puntos.length,motivo:alto===null?'Ingresá la altura real del equipo cargado.':puntos.length?'Confirmá que los puntos correspondan a tu calle y sentido de circulación.':'Sin puntos registrados cerca del trazado. No confirma el paso.'};
 }
 let datosAlturas;
 function cargarAlturas(){
  if(!datosAlturas)datosAlturas=fetch('assets/datos/safe-alturas-ar.json?v=20261208',{credentials:'same-origin',signal:AbortSignal.timeout(8000)})
   .then(r=>{if(!r.ok)throw Error('Catálogo no disponible');return r.json();})
   .catch(()=>{datosAlturas=null;return null;});
  return datosAlturas;
 }
 function montar(host,recorrido,alturaInicial='',cambio=()=>{}){
  host.innerHTML='<h4>Altura de paso · control previo al despacho</h4><label>Altura real del equipo cargado (m)<input data-altura-equipo inputmode="decimal" maxlength="5" placeholder="Ej.: 4,15"></label><button type="button" data-consultar-alturas>Revisar altura</button><div data-alertas-altura role="status"></div><p>Referencia: <a href="https://www.openstreetmap.org/copyright" rel="noopener" target="_blank">© colaboradores de OpenStreetMap (ODbL)</a>, vía <a href="https://www.ilovay.com/es/bridges/argentina" rel="noopener" target="_blank">ilovay</a>. No reemplaza la señalización ni la verificación por Logística.</p>';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const n=v=>v.toLocaleString('es-AR',{maximumFractionDigits:2});
  const altura=host.querySelector('input'),salida=host.querySelector('[data-alertas-altura]');
  altura.value=alturaInicial;
  let secuencia=0,invalidado=false;
  async function mostrar(){
   const revision=++secuencia;
   cambio(altura.value);
   if(invalidado){salida.textContent='Recorrido modificado. Recalculá para revisar la altura.';return;}
   if(!recorrido?.polilinea){salida.textContent='Calculá el recorrido para buscar restricciones cercanas.';return;}
   const alto=api.altura(altura.value);
   const ruta=decodificar(recorrido?.polilinea);
   salida.textContent='Buscando restricciones registradas…';
   const catalogo=await cargarAlturas();
   if(revision!==secuencia||!host.isConnected)return;
   const res=buscar(ruta,catalogo,alto);
   const labels={posible_incompatibilidad:'Posible incompatibilidad',sin_altura:'Altura sin dato',sin_altura_equipo:'Falta altura del equipo',consultar:'Confirmar calle y sentido'};
   const puntos=res.puntos.map(x=>{
    const url='https://www.openstreetmap.org/?mlat='+x.lat+'&mlon='+x.lng+'#map=19/'+x.lat+'/'+x.lng;
    return '<li><strong>'+esc(labels[x.estado])+'</strong> · '+(x.limite===null?'sin altura registrada':esc(n(x.limite))+' m')+' · <a href="'+esc(url)+'" rel="noopener noreferrer" target="_blank">Ver punto</a></li>';
   }).join('');
   salida.innerHTML='<p><strong>Recorrido sin verificar.</strong> '+esc(res.motivo)+'</p>'+
    (res.fecha?'<p>Copia del '+esc(res.fecha)+'. Los puntos cercanos pueden corresponder a otra calle, carril o sentido.</p>':'')+
    (puntos?'<ul>'+puntos+'</ul>':'')+(res.total>res.puntos.length?'<p>Se muestran los primeros '+res.puntos.length+' de '+res.total+' puntos cercanos.</p>':'');
  }
  altura.oninput=mostrar;
  altura.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();mostrar();}};
  host.querySelector('button').onclick=mostrar;
  return {mostrar,invalidar(){invalidado=true;mostrar();}};
 }
 const api={decodificar,altura,buscar,montar};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(typeof window!=='undefined')window.SafeAlturas=api;
})();
