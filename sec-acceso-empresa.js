'use strict';
(function(root){
 const encoder=new TextEncoder();
 function crc32(bytes){let crc=0xffffffff;for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
 function unir(parts){const bytes=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const p of parts){bytes.set(p,at);at+=p.length;}return bytes;}
 function zip(files){
  const locals=[],centrals=[];let offset=0;
  const now=new Date(),year=Math.min(2107,Math.max(1980,now.getFullYear())),day=((year-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate(),time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
  for(const file of files){
   const name=encoder.encode(file.name),data=encoder.encode(file.content),crc=crc32(data);
   const local=new Uint8Array(30),l=new DataView(local.buffer);
   l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x0800,true);l.setUint16(10,time,true);l.setUint16(12,day,true);l.setUint32(14,crc,true);l.setUint32(18,data.length,true);l.setUint32(22,data.length,true);l.setUint16(26,name.length,true);
   locals.push(local,name,data);
   const central=new Uint8Array(46),c=new DataView(central.buffer);
   c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(12,time,true);c.setUint16(14,day,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);
   centrals.push(central,name);offset+=local.length+name.length+data.length;
  }
  const directory=unir(centrals),end=new Uint8Array(22),v=new DataView(end.buffer);
  v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,directory.length,true);v.setUint32(16,offset,true);
  return unir([...locals,directory,end]);
 }
 function crear(empresa,origin){
  if(!empresa||empresa.retirada||empresa.activo!==true)throw Error('El acceso solo se genera para empresas activas.');
  const codigo=String(empresa.codigo||'').toLowerCase();
  if(!/^[a-z0-9][a-z0-9_-]{1,39}$/.test(codigo))throw Error('El código de empresa no es válido para generar el acceso.');
  const base=new URL(origin);if(!['https:','http:'].includes(base.protocol))throw Error('Dirección de SEC inválida.');
  const url=new URL('/index.html',base.origin);url.searchParams.set('empresa',codigo);
  const files=[{name:'SEC-'+codigo+'.url',content:'[InternetShortcut]\r\nURL='+url.href+'\r\n'},
   {name:'LEEME.txt',content:'SEC - '+String(empresa.nombre||codigo)+'\r\n\r\n1. Descargá y descomprimí este ZIP en la PC.\r\n2. Mové SEC-'+codigo+'.url al Escritorio.\r\n3. Abrilo con doble clic e ingresá con tu usuario o legajo y tu contraseña de SEC.\r\n\r\nEnlace de ingreso: '+url.href+'\r\n\r\nEste archivo no contiene contraseñas ni inicia sesión automáticamente.\r\n'}];
  return {url:url.href,filename:'Acceso-SEC-'+codigo+'.zip',bytes:zip(files)};
 }
 function descargar(e,origin=location.origin){
  const result=crear(e,origin),blob=new Blob([result.bytes],{type:'application/zip'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=result.filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return result;
 }
 root.SEC_ACCESO_EMPRESA={crear,descargar};
 if(typeof module!=='undefined')module.exports=root.SEC_ACCESO_EMPRESA;
})(typeof window==='undefined'?globalThis:window);
