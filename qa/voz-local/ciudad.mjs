import {EdgeTTS} from 'node-edge-tts'
import fs from 'node:fs'
import {execFileSync as run} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const lines={
  alfajores:'¡A ver, pasajeros! ¡Alfajores de chocolate, dos por mil! ¿Quién se lleva dos?',
  pellegrini:'Próxima estación, Carlos Pellegrini. Combinación con las líneas C y D.',
  uruguay:'Próxima estación, Uruguay.',
  florida:'Próxima estación, Florida.',
  radio:'Atención, Buenos Aires. Tres a tres con Francia. Si entra este penal, Argentina es campeón del mundo. Toma carrera... ¡Le pegó!',
  gol:'¡Gol! ¡Gol argentino! ¡Somos campeones del mundo! ¡Vamos, Argentina!',
  dale:'¡Dale! ¡Dale! ¡Vamos, Argentina!',
}
for (const [key,line] of Object.entries(lines)){
 const sub=['pellegrini','uruguay','florida'].includes(key)
 const file='ciudad-'+key+'.mp3'
 if(!fs.existsSync(file)||fs.statSync(file).size<1000){
   const tts=new EdgeTTS({voice:'es-AR-'+(sub?'Elena':'Tomas')+'Neural',lang:'es-AR', rate:sub?'-1%':'+11%',pitch:sub?'0Hz':key==='radio'?'-6Hz':'+15Hz',timeout:15000})
   await tts.ttsPromise(line,file)
 }
 const f='../../public/'+key+'.mp3'
 const filters='silenceremove=start_periods=1:start_threshold=-47dB:start_silence=0.035,highpass=f=175,lowpass=f=5400,acompressor=threshold=.108:ratio=4:attack=7:release=78:makeup=1.65,'+(sub?'aecho=.9:.85:130:.23,':key==='gol'||key==='dale'?'rubberband=pitch=1.09:tempo=1.03,':'')+'alimiter=limit=.90:level=false'
 run('ffmpeg',['-loglevel','error','-y','-i',file,'-af',filters,'-ac','1','-ar','24000','-b:a','80k',f])
 console.log(key, run('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',f]).toString())
}
