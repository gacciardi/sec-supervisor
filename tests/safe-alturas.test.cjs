'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {decodificar,altura,buscar}=require('../safe-alturas');
const hoy=Date.parse('2026-12-09T00:00:00Z');
const ruta=[[-34.6,-58.5],[-34.6,-58.4]];
const A=[-34.6,-58.491,4.1],B=[-34.6,-58.48,null],C=[-34.6,-58.45,5.1],D=[-34.601,-58.43,2.1];
const datos={actualizado:'2026-12-08',puntos:[A,B,C,D,A]};
test('decodifica una polilínea de Maps y tolera trazados inválidos',()=>{
 assert.deepEqual(decodificar('_p~iF~ps|U_ulLnnqC_mqNvxq`@'),[[38.5,-120.2],[40.7,-120.95],[43.252,-126.453]]);
 for(const s of [null,'','¿?','__','??_','z'.repeat(160001)])assert.deepEqual(decodificar(s),[]);
});
test('distingue centímetros y separador decimal, no supone altura de ficha',()=>{
 assert.equal(altura('4,15'),4.15);assert.equal(altura('4.3'),4.3);
 for(const v of ['','4.15 m','415','0','4.151'])assert.equal(altura(v),null);
});
test('prioriza posibles conflictos incluidos los límites iguales; omite puntos lejanos y duplicados',()=>{
 const r=buscar(ruta,datos,4.1,hoy);
 assert.equal(r.estado,'sin_verificar'); assert.equal(r.total,3);
 assert.deepEqual(r.puntos.map(x=>x.estado),['posible_incompatibilidad','sin_altura','consultar']);
});
test('sin coincidencias, datos frescos o altura del equipo nunca declara el paso apto',()=>{
 assert.equal(buscar(ruta,{...datos,puntos:[D]},4.1,hoy).estado,'sin_verificar');
 assert.equal(buscar(ruta,{...datos,actualizado:'2026-10-01'},4.1,hoy).total,0);
 assert.equal(buscar(ruta,null,4.1,hoy).estado,'sin_verificar');
 assert.equal(buscar(ruta,datos,null,hoy).puntos[1].estado,'sin_altura_equipo');
});
test('la copia real señala una restricción de AMBA en un trazado de prueba que cruza sus coordenadas',()=>{
 const real=require('../assets/datos/safe-alturas-ar.json');
 const p=real.puntos.find(([lat,lng,h])=>lat>-35&&lat< -34&&lng>-59&&lng< -58&&h>=2&&h<4);
 assert.ok(p);
 const [lat,lng,h]=p;
 const r=buscar([[lat,lng-.0001],[lat,lng+.0001]],real,4.1,hoy);
 assert.ok(r.puntos.some(x=>x.lat===lat&&x.lng===lng&&x.limite===h&&x.estado==='posible_incompatibilidad'));
});
