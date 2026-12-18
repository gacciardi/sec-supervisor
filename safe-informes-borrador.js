'use strict';
(function(scope){
 const campos=['fecha','lugar','destinatario','empresa_destinataria','asunto','referencia','firmante','cargo','contenido'];
 const limpiar=d=>Object.fromEntries(campos.map(k=>[k,String(d?.[k]??'')]));
 const iguales=(a,b)=>JSON.stringify(limpiar(a))===JSON.stringify(limpiar(b));
 class Autoguardado{
  constructor({id,version=0,prefijo,storage,enviar,alEstado=()=>{},alGuardar=()=>{},uuid=()=>crypto.randomUUID(),espera=1200}){Object.assign(this,{id,version,prefijo,storage,enviar,alEstado,alGuardar,uuid,espera});this.clave=prefijo+id;this.revision=0;this.sucia=false;this.local=false;this.detenido=false;this.timer=null;this.vuelo=null;this.cerrado=false;}
  copia(){return {id:this.id,version:this.version,datos:this.datos,solicitud_id:this.solicitud,pendiente:this.pendiente,actualizado:new Date().toISOString()};}
  persistir(){try{this.storage.setItem(this.clave,JSON.stringify(this.copia()));this.local=true;}catch{this.local=false;this.alEstado('No se pudo guardar la copia en este navegador. Mantené la página abierta hasta que SEC confirme el guardado.');}}
  cambiar(d){this.datos=limpiar(d);this.solicitud=this.uuid();this.revision++;this.sucia=true;this.persistir();if(this.detenido){this.alEstado('Hay un conflicto con otra versión. La copia de este equipo se conserva; volvé a abrirla desde Informes.');return;}this.alEstado(this.local?'Cambios protegidos en este equipo. Guardando borrador en SEC…':'Guardando borrador en SEC…');clearTimeout(this.timer);this.timer=setTimeout(()=>this.guardar().catch(()=>{}),this.espera);}
  async guardar(){clearTimeout(this.timer);if(this.vuelo){await this.vuelo;if(this.sucia&&!this.detenido)return this.guardar();return;}if(!this.sucia||this.detenido||this.cerrado)return;this.vuelo=this.ejecutar();try{await this.vuelo;}finally{this.vuelo=null;}if(this.sucia&&!this.detenido&&!this.cerrado)return this.guardar();}
  async ejecutar(){const rev=this.revision,solicitud=this.solicitud,datos={...this.datos},version=this.version;this.pendiente={solicitud_id:solicitud,version};this.persistir();try{const r=await this.enviar(this.id,{...datos,version,solicitud_id:solicitud});this.version=r.version;this.pendiente=null;this.sucia=this.revision!==rev;this.alGuardar(r);if(this.sucia){this.persistir();}else{this.storage.removeItem(this.clave);this.local=true;this.alEstado('Borrador guardado en SEC · '+new Date().toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'}));}}catch(e){if(e.status===409||e.status===404)this.detenido=true;this.persistir();this.alEstado(this.detenido?'El informe cambió en otra ventana. Tu copia se conserva en este equipo; volvé a abrirla desde Informes.':this.local?'Sin confirmar en SEC. El borrador está protegido en este navegador y se reintentará.':'No se pudo guardar. No cierres la página hasta confirmar el guardado.');throw e;}}
  cerrar(){clearTimeout(this.timer);this.cerrado=true;}
  async esperar(){await this.guardar();if(this.sucia)throw Error('Hay cambios pendientes de guardar en SEC');}
 }
 function copias(storage,prefijo){const rs=[];for(let n=0;n<storage.length;n++){const k=storage.key(n);if(!k?.startsWith(prefijo))continue;try{const c=JSON.parse(storage.getItem(k));if(c&&typeof c.id==='string'&&c.datos)rs.push(c);}catch{}}return rs.sort((a,b)=>String(b.actualizado).localeCompare(String(a.actualizado)));}
 const api={Autoguardado,copias,iguales,limpiar};if(typeof module==='object'&&module.exports)module.exports=api;else scope.SafeInformesBorrador=api;
})(typeof window==='object'?window:globalThis);
