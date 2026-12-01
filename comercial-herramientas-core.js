'use strict';
const ComercialCoreSEC=(()=>{
 function coordenadas(lat,lng){if(lat==null||lng==null||String(lat).trim()===''||String(lng).trim()==='')return false;lat=Number(lat);lng=Number(lng);return Number.isFinite(lat)&&Number.isFinite(lng)&&lat!==0&&lng!==0&&Math.abs(lat)<=90&&Math.abs(lng)<=180;}
 const comparar=(a,b)=>String(a??'').localeCompare(String(b??''),'es',{numeric:true,sensitivity:'base'});
 const rutas=v=>Array.isArray(v.rutas)?[...new Set(v.rutas.filter(Boolean))].sort(comparar):[];
 function ordenarVendedores(filas){return [...filas].sort((a,b)=>{const ra=rutas(a)[0],rb=rutas(b)[0];return (ra?rb?comparar(ra,rb):-1:rb?1:0)||comparar(a.vendedor,b.vendedor);});}
 return {coordenadas,rutas,ordenarVendedores};
})();
if(typeof module!=='undefined')module.exports=ComercialCoreSEC;

