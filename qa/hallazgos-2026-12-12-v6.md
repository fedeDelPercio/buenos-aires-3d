# Vista del 100, encuentros y publicación en Vercel

## Vista del chofer

Con **8 → E → E**, al girar la cabeza, dos paneles y el respaldo ocupaban el campo visual. En el puesto de manejo quedó una consola baja y un pasamanos. El giro de cámara hacia atrás desplaza la cabeza hacia el pasillo. Se conservan el marco y los vidrios de la puerta delantera.

[Vista anterior](rev-v6-antes-fondo.jpg) · [Puerta delantera](rev-web-derecha.jpg) · [Asientos en diagonal](rev-v6-mouse-diagonal.jpg) · [Vista hacia atrás](rev-web-fondo.jpg)

En Chrome, el recorrido con teclado y mouse cubre la entrada, el giro a 90°, en diagonal y a 180°, la espera con el vehículo detenido, el centrado al acelerar, el freno, las dos cámaras, el pasillo y la bajada. [Registro local](v6-recorrido.json).

## Encuentros

- **3** lleva a la pizzería. El [móvil de C5N](https://x.com/amoreyra/status/1459564802771243011) dura 99,38 s en la demo. El fragmento breve anterior empieza cerca de 13,46 s.
- **7** lleva al andén. El [móvil de Crónica publicado por TN](https://tn.com.ar/sociedad/2023/09/09/la-vida-del-atendedor-de-boludos-la-enfermedad-que-lo-alejo-del-colectivo-y-por-que-insulto-al-periodista/) dura 68,76 s en la demo. El fragmento breve anterior empieza cerca de 28,93 s.

Se escucharon las dos fuentes y se comparó la envolvente de las voces con los recortes originales. [Mediciones](v6-comparar.json). Se marcaron a mano los intervalos de respuesta de cada personaje. El movimiento de boca usa el volumen de la señal en esos intervalos. La sincronización es aproximada.

La prueba local desconecta la red, compara los archivos incluidos, decodifica el contenido completo y comprueba los primeros turnos de habla y el corte al alejarse. El registro de reproducción distingue entre el análisis fuera de línea y los dos encuentros que suenan en el juego.

## Versión pública

[Enlace de producción](https://buenos-aires-3d-dun.vercel.app/) · [Registro de Chrome sin sesión](v6-web.json) · [Vista de inicio](rev-web-plaza.jpg)

La carpeta de publicación incluye únicamente el juego compilado, sus recursos y una portada tomada desde la escena. Las 22 texturas, el mapa y los dos MP3 suman 18,71 MB antes de la compresión HTTP. En Chrome de escritorio con WebGL 2, la última carga inicial tomó 12,93 s. Las 32 solicitudes del juego se completaron sin errores. Se compararon ambos audios y la portada descargados con sus archivos locales y coincidieron byte por byte. La carga y la fluidez varían con la red y la GPU. No se hizo una prueba en teléfonos físicos.

Para repetir las pruebas, ejecutá por separado `npm run qa:v6` y `node qa/v6-web.mjs https://buenos-aires-3d-dun.vercel.app/`. El segundo recorrido abre la URL pública sin parámetros de depuración. La prueba reproduce el comienzo de cada grabación y luego cambia de ubicación para verificar el corte.
