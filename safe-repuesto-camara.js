'use strict';
async function fotoRepuestoAPI(id,method='GET',blob){
 const h=headers();delete h['Content-Type'];let body;if(blob){body=new FormData();body.append('foto',blob,'repuesto.jpg');}
 const r=await fetch(BASE+'/repuestos/'+encodeURIComponent(id)+'/foto',{method,headers:h,cache:'no-store',...(body?{body}:{})});
 if(!r.ok){let d;try{d=await r.json();}catch{}throw Error(d?.error||'No se pudo guardar la foto.');}
 return method==='GET'?r.blob():r.json();
}
function camaraRepuesto(host,registro,{alCapturar,guardarAlCapturar=false}={}){
 host.innerHTML='<div class="safe-foto-vista"><p data-foto-vacia>Sin foto del repuesto</p><img data-foto-img hidden alt="Foto del repuesto"><video data-foto-video hidden autoplay playsinline muted></video></div><div class="safe-foto-acciones"><button type="button" data-foto-abrir>Abrir cámara</button><label>Cámara<select data-foto-dispositivo><option value="">Predeterminada</option></select></label><button type="button" data-foto-tomar disabled>'+(guardarAlCapturar?'Capturar y guardar foto':'Capturar foto')+'</button><button type="button" class="secundario" data-foto-parar hidden>Cerrar cámara</button></div><p data-foto-estado role="status">Conectá una cámara USB o usá la cámara de la PC. El navegador pedirá permiso para utilizarla.</p>';
 const $=s=>host.querySelector(s),video=$('[data-foto-video]'),img=$('[data-foto-img]'),vacia=$('[data-foto-vacia]'),estado=$('[data-foto-estado]'),abrir=$('[data-foto-abrir]'),tomar=$('[data-foto-tomar]'),parar=$('[data-foto-parar]'),dispositivo=$('[data-foto-dispositivo]');
 let stream=null,url=null,cerrado=false,serie=0,ocupado=false,fotoVersion=0;
 const liberar=()=>{serie++;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.hidden=true;parar.hidden=true;tomar.disabled=true;};
 const mostrar=blob=>{if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);img.src=url;img.hidden=false;vacia.hidden=true;};
 const errorCamara=e=>e?.name==='NotAllowedError'?'La cámara no está autorizada. Permití su uso desde el aviso del navegador o desde el icono junto a la dirección.':e?.name==='NotFoundError'?'No se encontró una cámara. Conectala a la PC y volvé a intentar.':e?.name==='NotReadableError'?'La cámara está ocupada o no pudo iniciarse. Cerrá la aplicación que la esté usando y reintentá.':'No se pudo abrir la cámara. Verificá que esté conectada y habilitada.';
 async function iniciar(){
 if(!navigator.mediaDevices?.getUserMedia){estado.textContent='Este navegador no permite abrir la cámara. Usá Chrome o Edge actualizado en la PC.';return;}
 liberar();const intento=serie;abrir.disabled=true;estado.textContent='Abriendo cámara…';
 try{const s=await navigator.mediaDevices.getUserMedia({video:{...(dispositivo.value?{deviceId:{exact:dispositivo.value}}:{}),width:{ideal:1280},height:{ideal:960}},audio:false});
 if(cerrado||intento!==serie){s.getTracks().forEach(t=>t.stop());return;}stream=s;video.srcObject=s;video.hidden=false;img.hidden=true;vacia.hidden=true;await video.play();if(cerrado||intento!==serie)return;tomar.disabled=false;parar.hidden=false;estado.textContent='Acomodá el repuesto frente a la cámara y capturá la foto.';
 try{const devices=await navigator.mediaDevices.enumerateDevices(),actual=s.getVideoTracks()[0]?.getSettings()?.deviceId;dispositivo.replaceChildren();const def=document.createElement('option');def.value='';def.textContent='Predeterminada';dispositivo.append(def);for(const d of devices.filter(x=>x.kind==='videoinput')){const o=document.createElement('option');o.value=d.deviceId;o.textContent=d.label||'Cámara';dispositivo.append(o);}dispositivo.value=actual||'';}catch{}
 }catch(e){liberar();if(!cerrado)estado.textContent=errorCamara(e);}finally{abrir.disabled=false;}
 }
 abrir.onclick=iniciar;dispositivo.onchange=()=>{if(stream)iniciar();};
 parar.onclick=()=>{liberar();img.hidden=!url;vacia.hidden=!!url;estado.textContent='Cámara cerrada.';};
 tomar.onclick=async()=>{if(ocupado||!stream)return;ocupado=true;tomar.disabled=true;const w=video.videoWidth,h=video.videoHeight;
 try{if(!w||!h)throw Error('Esperá a que aparezca la imagen de la cámara.');const canvas=document.createElement('canvas'),factor=Math.min(1,1280/Math.max(w,h));canvas.width=Math.round(w*factor);canvas.height=Math.round(h*factor);canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.82));if(!blob||blob.size>2097152)throw Error('La imagen es demasiado grande. Probá acercar el repuesto y tomarla nuevamente.');if(cerrado)return;liberar();fotoVersion++;mostrar(blob);alCapturar?.(blob);
 if(guardarAlCapturar){abrir.disabled=true;estado.textContent='Guardando foto…';await fotoRepuestoAPI(registro.id,'PUT',blob);registro.tiene_foto=true;estado.textContent='Foto guardada en la ficha del repuesto.';}else estado.textContent='Foto capturada. Presioná Guardar para conservarla junto con la ficha.';
 }catch(e){estado.textContent=e.message||'No se pudo tomar la foto.';}finally{ocupado=false;abrir.disabled=false;if(stream)tomar.disabled=false;}
 };
 if(registro.id&&registro.tiene_foto)fotoRepuestoAPI(registro.id).then(blob=>{if(!cerrado&&!stream&&fotoVersion===0)mostrar(blob);}).catch(()=>{if(!cerrado)estado.textContent='No se pudo cargar la foto anterior. Podés tomar una nueva.';});
 return ()=>{cerrado=true;liberar();if(url)URL.revokeObjectURL(url);url=null;};
}
