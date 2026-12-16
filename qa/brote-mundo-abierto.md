# Buenos Aires infectada · Pruebas de mundo abierto

El 15 de diciembre de 2026 se probó el juego en Chrome para Windows. La versión completa se usó en el recorrido con lluvia. Para las dos sesiones simultáneas se usó el perfil liviano. La velocidad de renderizado varía según el equipo y la escena.

## Desde la plaza

Al iniciar la partida hay un Jeep y un Etios vacíos. Se comprobó la entrada con **E**, la cámara interior con **C**, la aceleración con **W**, el freno con **Espacio** y la persistencia del daño al volver a subir. Durante el asedio, el motor se detuvo al 0 %, el personaje salió y el auto quedó inutilizado. La vista se orienta hacia una salida y hay un segundo y medio de protección para empezar a correr. Se pudo tomar el segundo auto y reiniciar la partida sin duplicar ninguno de los dos.

![Un Jeep rodeado durante la primera horda](zombis-ruta-final-asedio.jpg)

## Desde Corrientes

El Etios arrancó en la última cuadra del centro. Recorrió 257 metros hacia el oeste antes de detenerse, con nueve zombis a menos de 55 metros y la primera horda activa. La prueba recorrió el empalme de las calles con la física del juego. Se alternó la cámara de noche y con lluvia.

![El auto entra al sector oeste](recorrido-z-empalme.jpg)

![Cabina del Etios de noche con lluvia](recorrido-z-lluvia.jpg)

En otra partida se usó **M → Barrios** para visitar los cuatro destinos, conservando el identificador de la partida, y se confirmó que los zombis perseguían al jugador y podían morderlo en el Distrito del Río.

![Los cuatro destinos en el mapa](zombis-ruta-final-mapa.jpg)

## Juego en equipo

Se probaron dos sesiones de Chrome con roles distintos, primero en el servidor local y después en la [versión publicada en Vercel](https://buenos-aires-3d-dun.vercel.app/?zombis). El invitado tomó el volante y el anfitrión viajó de acompañante. Los dos recibieron la posición del auto, los golpes de la horda en la calle del norte y la evacuación. El servidor se probó con ocho identidades y los cuatro asientos ocupados en un mismo auto. En las pruebas se colocaron personajes cerca de los puntos de interés para repetir los encuentros. La conducción, el daño y el estado de la partida los resolvió el juego.

![Ataque coordinado al auto compartido](zombis-duo-web-ataque-auto.jpg)

## Cómo repetir las pruebas

- `npm run qa:zombis` ejecuta simulación y red, compila las ediciones local y web y prueba las partidas de uno y dos jugadores en Chrome.
- `node qa/barrios.mjs` verifica 448 tramos, veredas, accesos, empalmes y límites del mapa.
- `node qa/vidaExtra.mjs 4` simula cuatro minutos de circulación. Se revisaron los autos estacionados que interferían con el Metrobús y se despejó la reserva central.
- `node qa/recorridoZ.mjs` repite el recorrido de Corrientes en calidad completa a partir del último `npm run build`.
- `node qa/zombis-duo.mjs --auto` ejecuta el caso del vehículo compartido. Usa la compilación web local o la dirección indicada por la variable de entorno `BA_SITE`.

