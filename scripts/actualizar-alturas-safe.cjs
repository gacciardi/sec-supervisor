'use strict';
const {writeFileSync}=require('node:fs');
const {resolve}=require('node:path');
const ORIGEN='https://api.ilovay.com/api/v1/seo/countries/AR/restrictions.geojson';
(async()=>{
 const r=await fetch(ORIGEN,{signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error('La fuente devolvió HTTP '+r.status);
 const json=await r.json();
 if(json.type!=='FeatureCollection'||!Array.isArray(json.features)||json.features.length<1000)throw Error('Catálogo inesperado; no se reemplazó la copia anterior.');
 const puntos=json.features.map(f=>{
  const [lng,lat]=f.geometry?.coordinates||[],h=f.properties?.h??null;
  if(f.geometry?.type!=='Point'||!Number.isFinite(lat)||!Number.isFinite(lng)||lat< -56||lat> -20||lng< -75||lng> -52||h!==null&&(!Number.isFinite(h)||h<=0||h>30))throw Error('Punto inesperado; no se reemplazó la copia anterior.');
  return [lat,lng,h];
 });
 const archivo=resolve(__dirname,'../assets/datos/safe-alturas-ar.json');
 writeFileSync(archivo, JSON.stringify({actualizado:new Date().toISOString().slice(0,10),fuente:ORIGEN,puntos})+'\n');
 console.log(puntos.length+' puntos guardados.');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
