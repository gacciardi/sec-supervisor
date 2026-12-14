'use strict';
// PDF A4 de una sola cara. Se genera en el navegador: no envía respuestas ni modifica PDI.
(function(root){
 const W=595.276,H=841.89,M=22,header=78,bottom=126,gap=12,col=(W-2*M-gap)/2;
 const cp={8364:128,8218:130,402:131,8222:132,8230:133,8224:134,8225:135,710:136,8240:137,352:138,8249:139,338:140,381:142,8216:145,8217:146,8220:147,8221:148,8226:149,8211:150,8212:151,732:152,8482:153,353:154,8250:155,339:156,382:158,376:159};
 function latin(s){let out='';for(const ch of String(s)){const c=ch.codePointAt(0);if(c<256)out+=String.fromCharCode(c);else if(cp[c])out+=String.fromCharCode(cp[c]);else throw Error('El texto contiene un carácter no imprimible: '+ch);}return out;}
 function pdfText(s){return latin(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)').replace(/[\r\n]/g,' ');}
 function crear(p,medir){
  const cs=p.definicion.controles.filter(c=>c.activo!==false);
  if(!cs.length||!Number.isInteger(p.version))throw Error('No hay una plantilla de PDI válida para imprimir.');
  const mitad=Math.ceil(cs.length/2),cols=[cs.slice(0,mitad),cs.slice(mitad)],textW=col-67;
  const widths=[761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500];medir=medir||((s,size)=>[...String(s)].reduce((n,c)=>n+(widths[c.charCodeAt(0)]||556),0)*size/1000);
  function wrap(t,size){const lines=[];let line='';for(const word of String(t).split(/\s+/)){const next=line?line+' '+word:word;if(medir(next,size)<=textW-5){line=next;continue;}if(line)lines.push(line);line='';let part='';for(const ch of word){if(medir(part+ch,size)>textW-5&&part){lines.push(part);part='';}part+=ch;}line=part;}if(line)lines.push(line);return lines;}
  let font=8,layout;
  while(font>=6.5){layout=cols.map((xs,j)=>xs.map((c,i)=>({c,n:j*mitad+i+1,lines:wrap(c.texto,font)})));const max=Math.max(...layout.map(xs=>xs.reduce((n,x)=>n+Math.max(10,x.lines.length*(font+1)+3),0)));if(max<=H-header-bottom-18)break;font-=.25;}
  if(font<6.5)throw Error('Esta plantilla es demasiado extensa para una hoja legible. Reducí la cantidad o extensión de controles antes de imprimir.');
  let commands='0 G 0 g 0.35 w\n';
  const text=(x,y,t,size=8,bold=false)=>{commands+='BT /'+(bold?'F2':'F1')+' '+size.toFixed(2)+' Tf 1 0 0 1 '+x.toFixed(2)+' '+(H-y).toFixed(2)+' Tm ('+pdfText(t)+') Tj ET\n';};
  const line=(x,y,x2,y2)=>{commands+=x.toFixed(2)+' '+(H-y).toFixed(2)+' m '+x2.toFixed(2)+' '+(H-y2).toFixed(2)+' l S\n';};
  const box=(x,y,w,h)=>{commands+=x.toFixed(2)+' '+(H-y-h).toFixed(2)+' '+w.toFixed(2)+' '+h.toFixed(2)+' re S\n';};
  text(M,30,'SAFE · PDI CAMIONES',15,true);text(W-188,29,'Planilla en papel · Versión '+p.version,8,true);
  text(M,45,'VIN / Chasis: ______________________________  Motor: __________________________',9);
  text(M,59,'Marca / modelo: ____________________ Fecha: __________ Km: __________ Color: __________',8);
  text(M,72,'Inspector: __________________________  Marcar una opción por control. NA = NO APLICA.',8);
  layout.forEach((xs,j)=>{const x=M+j*(col+gap);let y=header;
   box(x,y,col,15);text(x+3,y+10,'N°',7,true);text(x+21,y+10,'Control',7,true);
   text(x+col-44,y+10,'OK',5.5,true);text(x+col-28,y+6,'NO',5,true);text(x+col-28,y+12,'OK',5,true);text(x+col-12,y+10,'NA',5.5,true);
   y+=15;
   for(const row of xs){const h=Math.max(10,row.lines.length*(font+1)+3);box(x,y,col,h);line(x+18,y,x+18,y+h);
    text(x+2,y+font+2,String(row.n),font);row.lines.forEach((t,i)=>text(x+21,y+font+2+i*(font+1),t,font));
    for(let k=0;k<3;k++){line(x+col-48+k*16,y,x+col-48+k*16,y+h);box(x+col-43+k*16,y+(h-7)/2,7,7);}
    y+=h;
   }
  });
  const b=H-bottom+9;
  text(M,b,'Batería - marca: __________________  Fabricación: ______________  Combustible agregado: ______ L  Urea agregada: ______ L',7.5);
  text(M,b+16,'Golpes / daños y observaciones NO OK (indicar N° de control):',8,true);
  for(let y=b+30;y<=b+62;y+=16)line(M,y,W-M,y);
  text(M,b+78,'Firma del inspector: __________________________  Responsable: __________________________',8);
  text(M,b+94,'Cargar luego en SEC: PDI > Cargar desde papel > unidad y versión '+p.version+'. Conservar esta hoja firmada.',7);
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
   '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
   '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
   '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
   '<< /Length '+commands.length+' >>\nstream\n'+commands+'endstream'];
  let pdf='%PDF-1.4\n%âãÏÓ\n',offsets=[0];objects.forEach((o,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});
  const offset=pdf.length;pdf+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n';
  return {bytes:Uint8Array.from(pdf,c=>c.charCodeAt(0)),controles:cs.length,font};
 }
 function descargar(p){
  const result=crear(p),blob=new Blob([result.bytes],{type:'application/pdf'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='Safe-PDI-Camiones-v'+p.version+'-A4.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);return result;
 }
 root.SEC_PDI_PAPEL={crear,descargar};
 if(typeof module!=='undefined')module.exports=root.SEC_PDI_PAPEL;
})(typeof window==='undefined'?globalThis:window);
