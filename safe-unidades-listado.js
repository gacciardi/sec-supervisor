'use strict';
window.SafeUnidadesListado=(()=>{const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),nombre=x=>String(x??'').trim().replace(/\s+/g,' '),clave=x=>'m:'+nombre(x).normalize('NFKC').toLocaleLowerCase('es');
function opciones(rs,modelo=x=>x.modelo){const modelos=new Map();for(const r of rs){const n=nombre(modelo(r)),k=clave(n);if(!modelos.has(k))modelos.set(k,n||'Sin modelo informado');}return '<option value="">Todos los modelos</option>'+[...modelos].sort((a,b)=>a[1].localeCompare(b[1],'es',{numeric:true})).map(([k,n])=>'<option value="'+esc(k)+'">'+esc(n)+'</option>').join('');}
function filtrar(rs,valor,modelo=x=>x.modelo){return valor?rs.filter(r=>clave(modelo(r))===valor):rs;}
function resumen(rs,total,tipo='unidades'){return '<p role="status">Mostrando <strong>'+rs.length+'</strong> de <strong>'+total+'</strong> '+esc(tipo)+'.</p>';}
function chasis(rs,valor){const limpiar=v=>String(v??'').replace(/\s+/g,'').toLocaleUpperCase('es'),q=limpiar(valor);return q?rs.filter(r=>limpiar(r.unidad?.vin??r.vin).includes(q)):rs;}
return {opciones,filtrar,chasis,resumen};})();
