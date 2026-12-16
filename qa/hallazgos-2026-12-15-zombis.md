# Buenos Aires infectada · Pruebas del modo zombis

[Selector de dificultad en el juego público](https://buenos-aires-3d-dun.vercel.app/?zombis)

## Recorrido

En una sala de Vercel, dos sesiones independientes de Chrome entraron a la misma partida. Un invitado eliminó a un zombi con un impacto en la cabeza. Se verificó el mismo identificador y una sola baja en los dos clientes. El invitado recibió tres mordidas, pasó a la cámara de espectador y el compañero siguió jugando sin mordidas. Al dejar la partida el anfitrión, el invitado volvió al paseo.

En la simulación individual se revisaron cinco dificultades y se completaron cinco hordas por nivel mediante pruebas de lógica. En Chrome se verificaron las animaciones, la derrota, el reintento, el inicio de la dificultad máxima, el menú en formato vertical y la vuelta al paseo. Algunas pruebas fijan las posiciones de los actores para reproducir el contacto o el impacto. Las dificultades no se calibraron con un grupo de jugadores humanos.

- [Selector](zombis-duo-web-selector.jpg) · [Horda al atardecer](zombis-final-horda.jpg) · [Ataque a un civil](zombis-final-ataque.jpg)
- [Imposible](zombis-final-extremo.jpg) · [En vertical](zombis-final-vertical-juego.jpg) · [Espectador en la sala](zombis-duo-web-fuera.jpg)

## Cómo repetir las pruebas

`npm run qa:zombis` ejecuta las pruebas locales y vuelve a generar las dos versiones. Los recorridos de Chrome se hacen en serie. Para probar la sala publicada, la variable `BA_SITE` debe contener la dirección del juego con una barra al final.

| Archivo | Comprobación |
| --- | --- |
| `qa/horda.mjs` | 60 derrotas con jugadores inmóviles, victorias por simulación, cinco dificultades, bajas inmediatas, resistencia, contador y duplicados |
| `qa/horda-sala.mjs` | Ocho clientes HTTP locales, mensajes de siete invitados, 46 actores y validación de datos con la ciudad sincronizada |
| `qa/infectados.mjs` | Reutilización de mallas, poses, pausa, dos niveles de detalle y desvanecimiento |
| `qa/zombis.mjs` | Selector, ataque y caída de un civil, sucesión de mordidas, reintento y orientación vertical |
| `qa/zombis-duo.mjs` | Dos sesiones gráficas, enlace de invitación, horda compartida, baja, tres mordidas individuales, espectador y salida |
| `qa/zombis-impactos.mjs` | Impactos al cuerpo en la escena y regreso al modo de drones |

El servidor de sala admite ocho conexiones. La comprobación visual se hizo con dos navegadores en un mismo equipo. El anfitrión de la partida debe mantener activa la pestaña. No se midieron ocho clientes con renderizado simultáneo ni se garantiza una velocidad de cuadros en otros dispositivos.
