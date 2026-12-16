import {EdgeTTS} from 'node-edge-tts'
import fs from 'node:fs'
import {execFileSync as run} from 'node:child_process'
const lines = {
  trapito: "¡Dale, dale! Ahí está bien. ¿Te lo cuido, jefe?",
  vuelta: "¡Todo en orden, maestro! Te lo cuidé de diez.",
  limpia: "¿Te paso el trapito, campeón? Te lo dejo un espejo.",
  listo: "¡Listo, una pinturita! Buen viaje, eh.",
  medias: "Disculpá, te robo un segundo. Mirá qué calidad. Tres pares por lo que sale uno.",
  oferta: "Tengo blancas, negras, invisibles. Pará, mirá cómo estiran. Y si llevás dos paquetes te regalo un par para tu vieja.",
  taxi: "¡Eh! ¿Qué hacés, animal? ¡Poné el guiño por lo menos!",
  bondi: "¡Pará, pará! ¡La parada es acá, flaco!",
  cruce: "¡Eh, pará un poquito! ¡Casi me llevás puesto!",
  turista: "Perdón, ¿sabés para qué lado queda el Obelisco? Ya di tres vueltas.",
  obvio: "¡Ah, era ese! En las fotos parecía más chico.",
  cafe: "¡Cafecito, café! ¡Calentito, con dos medialunas!",
  foto: "¡Un poquito más a la izquierda! Ahí va. ¡Sonreí!",
  perros: "¡Moro, vení para acá! ¡No me enredes la correa!",
  pelea: "¡Me dijiste que ya estabas llegando! ¡Hace una hora que te espero!",
  tarde: "¡Te dije que estaba saliendo! ¡El subte se quedó parado!",
  bronca: "¡Pero si vivís a dos cuadras, Martín!",
  ayuda: "¡Dale, en segunda! ¿Nos das una mano que no arranca?",
  empuja: "¡Ahora, ahora! ¡Soltá el embrague!",
  gracias: "¡Ahí va! ¡Gracias, che, nos salvaste!",
  musico: "¡Gracias, gente! Esta va para los que están volviendo a casa.",
  moto: "¡Buenas! Vengo por el pedido de dos grandes de muzza.",
}
let chunks=[], index={}, at=0
for (let [key,txt] of Object.entries(lines)){
 let woman=['bondi','cruce','turista','obvio','perros','pelea','bronca'].includes(key)
 let f='calle-'+key+'.mp3'
 if(!fs.existsSync(f)||fs.statSync(f).size<900){
   const tts=new EdgeTTS({voice:'es-AR-'+(woman?'Elena':'Tomas')+'Neural',lang:'es-AR',rate:['pelea','bronca','tarde','bondi','taxi'].includes(key)?'+21%':'+10%',pitch:['taxi','gracias','cafe','empuja'].includes(key)?'-10Hz':woman?'+9Hz':'+1Hz',timeout:12000})
   await tts.ttsPromise(txt,f)
 }
 const emphasis={pelea:1.138,tarde:1.192,bronca:1.155}[key]
 const filter='silenceremove=start_periods=1:start_threshold=-47dB:start_silence=0.035,highpass=f=120,lowpass=f=7900'
 const raised=emphasis?',silenceremove=stop_periods=-1:stop_duration=0.21:stop_threshold=-45dB:stop_silence=0.085,rubberband=pitch='+emphasis+':tempo=1.015:formant=preserved,equalizer=f=2450:t=q:w=.8:g=4,acompressor=threshold=.104:ratio=3:attack=7:release=81:makeup=1.89,alimiter=limit=.90:level=false':''
 let buf=run('ffmpeg',['-loglevel','error','-i',f,'-ac','1','-ar','24000','-af',filter+raised,'-f','s16le','-'])
 if(buf.length<15000)throw Error(key)
 index[key]=[+(at/48000).toFixed(4),+(buf.length/48000).toFixed(4),txt]
 chunks.push(buf,Buffer.alloc(9600));at+=buf.length+9600
 console.log(key,index[key][1])
}
run('ffmpeg',['-loglevel','error','-y','-f','s16le','-ar','24000','-ac','1','-i','-','-b:a','80k','../../public/calle.mp3'],{input:Buffer.concat(chunks)})
fs.writeFileSync('../../src/frases.js','export const frases = '+JSON.stringify(index,null,2))
