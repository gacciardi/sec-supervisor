'use strict';
(function(){
 const R=30, CELL=1000, DAY=86400000, MAX_AGE=30, PRIORIDAD_CM=20, TRAMO_M=250;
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
  const base={estado:'sin_verificar',puntos:[],tramos:[],otros:[],total:0,fecha:null};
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
  let recorridoM=0;
  for(let i=1;i<ruta.length;i++){
   const [bx,by]=xy(ruta[i]),dx=bx-ax,dy=by-ay,d2=dx*dx+dy*dy,largo=Math.sqrt(d2);
   const l=Math.floor((Math.min(ax,bx)-R)/CELL),r=Math.floor((Math.max(ax,bx)+R)/CELL),b=Math.floor((Math.min(ay,by)-R)/CELL),t=Math.floor((Math.max(ay,by)+R)/CELL);
   const lotes=[];
   if((r-l+1)*(t-b+1)>1000)lotes.push(compatibles);
   else for(let x=l;x<=r;x++)for(let y=b;y<=t;y++){const celda=mapa.get(x+':'+y);if(celda)lotes.push(celda);}
   for(const lote of lotes)for(const {x,y,p} of lote){
    const frac=d2?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/d2)):0;
    const dist=Math.hypot(x-ax-frac*dx,y-ay-frac*dy);
    if(dist>R)continue;
    const key=p.join('|'),prev=encontrados.get(key);
    if(!prev||dist<prev.dist)encontrados.set(key,{dist,km:(recorridoM+frac*largo)/1000,lat:p[0],lng:p[1],limite:Number.isFinite(p[2])?p[2]:null});
   }
   ax=bx;ay=by;recorridoM+=largo;
  }
  for(const p of encontrados.values()){
   const margen=p.limite===null||alto===null?null:Math.round((p.limite-alto)*100);
   const estado=p.limite===null?'sin_altura':alto===null?'sin_altura_equipo':margen<=0?'posible_incompatibilidad':margen<=PRIORIDAD_CM?'margen_critico':'consultar';
   puntos.push({...p,margen,estado});
  }
  if(alto===null)return {...base,fecha,total:puntos.length,motivo:'Ingresá la altura real del equipo cargado para priorizar la revisión.'};
  const rango={posible_incompatibilidad:0,margen_critico:1,sin_altura:2};
  const tramos=[],otros=[];
  puntos.sort((a,b)=>a.km-b.km||a.dist-b.dist);
  for(const p of puntos){
   if(!Object.hasOwn(rango,p.estado)){otros.push(p);continue;}
   let tramo=tramos.at(-1);
   if(!tramo||(p.km-tramo.desde)*1000>TRAMO_M){tramo={desde:p.km,hasta:p.km,puntos:[]};tramos.push(tramo);}
   tramo.hasta=p.km;tramo.puntos.push(p);
  }
  for(const t of tramos)t.prioritario=[...t.puntos].sort((a,b)=>rango[a.estado]-rango[b.estado]||(a.margen??Infinity)-(b.margen??Infinity)||a.dist-b.dist)[0];
  // Keep all candidates. Grouping is only visual, not a claim they are the same crossing.
  return {...base,fecha,puntos,tramos,otros,total:puntos.length,motivo:tramos.length?'Revisá con Logística los tramos prioritarios. Los registros pueden ser de una vía o un sentido distinto.':puntos.length?'El catálogo no señaló candidatos prioritarios. Esto no confirma el paso.':'Sin puntos registrados cerca del trazado. Esto no confirma el paso.'};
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
   const labels={posible_incompatibilidad:'Posible incompatibilidad',margen_critico:'Margen crítico',sin_altura:'Altura sin dato',consultar:'Límite registrado'};
   const diferencia=x=>x.margen===null?'':x.margen===0?' · sin margen':x.margen<0?' · '+n(-x.margen)+' cm por debajo del equipo':' · '+n(x.margen)+' cm de margen teórico';
   const detalle=x=>{
    const url='https://www.openstreetmap.org/?mlat='+x.lat+'&mlon='+x.lng+'#map=19/'+x.lat+'/'+x.lng;
    return '<li>km '+n(x.km)+' · '+(x.limite===null?'sin altura registrada':n(x.limite)+' m'+diferencia(x))+' · <a href="'+esc(url)+'" rel="noopener noreferrer" target="_blank">Ver punto</a></li>';
   };
   const tramos=res.tramos.map(t=>{
    const p=t.prioritario,l=t.puntos.length,k=t.desde===t.hasta?'km '+n(t.desde):'km '+n(t.desde)+' a '+n(t.hasta);
    const sinDato=t.puntos.filter(x=>x.estado==='sin_altura').length;
    return '<details><summary><strong>'+labels[p.estado]+'</strong> · '+k+
     (p.limite===null?'':' · '+n(p.limite)+' m'+diferencia(p))+
     ' · '+l+(l===1?' registro':' registros')+
     (sinDato&&p.estado!=='sin_altura'?' ('+sinDato+' sin altura)':'')+
     '</summary><ul>'+t.puntos.map(detalle).join('')+'</ul></details>';
   }).join('');
   salida.innerHTML='<p><strong>Recorrido sin verificar.</strong> '+esc(res.motivo)+'</p>'+
    (res.total?'<p>'+res.total+' registros cercanos · '+(alto===null?'ingresá la altura para ver las prioridades':res.tramos.length+' tramos prioritarios')+'.</p>':'')+tramos+
    (res.otros.length?'<details><summary>Otros registros del catálogo ('+res.otros.length+')</summary><ul>'+res.otros.map(detalle).join('')+'</ul></details>':'')+
    (res.fecha?'<p>Copia del '+esc(res.fecha)+'. Hasta 20 cm de diferencia se destacan solo para ordenar la revisión, no como margen de seguridad.</p>':'');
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
