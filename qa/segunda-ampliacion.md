# Buenos Aires infectada · Segunda ampliación

[Partida publicada](https://buenos-aires-3d-dun.vercel.app/?zombis) · Chrome para Windows · 15 de diciembre de 2026

## Recorrido y mapa

La segunda ampliación agrega cuatro cuadras ficticias de cada lado. El límite jugable pasó de 1.070 a 1.534 metros al este y oeste y de 1.010 a 1.474 metros al norte y sur, en coordenadas del juego. Los cuatro destinos anteriores mantienen su posición. En **M → Barrios** se puede llegar a los ocho sin reiniciar la horda.

| Destino nuevo | Ubicación de llegada en el juego | Vista |
| --- | --- | --- |
| Parque de los Arcos | Norte, a 1.338 m del eje horizontal | [Galería](zombis-publicado-arcos.jpg) |
| Paseo del Faro | Este, a 1.348 m del eje vertical | [Faro](zombis-publicado-zona1.jpg) |
| Plaza del Tango | Sur, a 1.238 m del eje horizontal | [Anfiteatro](zombis-publicado-zona2.jpg) |
| Jardín del Sol | Oeste, a 1.348 m del eje vertical | [Escultura](zombis-publicado-zona3.jpg) |

Las pruebas de geometría recorrieron 1.152 tramos de calzada y sus veredas, verificaron los cuatro extremos de la cuadrícula y comprobaron que las fachadas no se extiendan a través de varias manzanas. Se comprobó el acceso a 544 autos estacionados y la salida de los dos autos iniciales.

## Sesiones en Vercel

Con dos sesiones de Chrome en perfil liviano, el invitado recibió una mordida y fue a Güerrín. La compra dejó el contador en 2/3. Al terminar la porción, el anfitrión y el invitado registraron la misma recuperación, una sola vez. El anfitrión conservó su propia vida. Mientras el invitado tenía **M → Compañeros** abierto, el anfitrión se trasladó del Paseo del Faro a la Plaza del Tango. La ubicación y la distancia pasaron de 1,8 km a 1,5 km.

![Mapa abierto con el compañero en el Paseo del Faro](zombis-duo-web-equipo.jpg)

[Compañero en Plaza del Tango](zombis-duo-web-equipoSur.jpg) · [Radar](zombis-duo-web-radar.jpg) · [Recuperación con pizza](zombis-duo-web-vida.jpg)

## Controles y supervivencia

Se probaron las diez teclas de números y la selección desde el teclado numérico. Los desplazamientos se hicieron desde el mapa. En **M → Comer** se verificaron los doce destinos disponibles durante una horda, el pedido en Güerrín, el pedido en el carrito contiguo y el tope de tres vidas con un segundo café. En los ensayos de curación se acercó un atacante y se redujo el ritmo de los demás para aislar el efecto de cada consumo. El daño, la compra y la curación usaron la lógica normal del juego.

![Superzombi en la Plaza de la República](zombis-publicado-trapito.jpg)

[Elección del puesto](zombis-publicado-consumir.jpg) · [Porción en la mano](zombis-publicado-pizza.jpg) · [Cortado](zombis-publicado-cafe.jpg)

Las pruebas locales cubrieron las cinco dificultades, las cinco oleadas, ataques al vehículo, evacuación en cooperativo y una sala HTTP de ocho conexiones. La prueba gráfica multijugador se hizo con dos jugadores.

## Cruce en auto

En el enlace público, con el perfil gráfico normal, se ubicó el Etios antes del límite oeste anterior, en x = −1.007 m. Con acelerador y freno del juego recorrió 266 m en 13,8 s hasta x = −1.273 m. La horda siguió activa, con ocho zombis a menos de 55 m y el motor al 98 %. Se cambió a la cabina de noche, se activó la lluvia y se bajó del auto para viajar al Paseo del Faro.

El indicador del juego marcó 60 FPS al detener el auto y entre 58 y 59 FPS en las capturas de los cuatro destinos con perfil liviano. Son muestras puntuales de este equipo. El rendimiento depende del hardware, el perfil y la escena.

[Cruce](recorrido-z-extremos-empalme.jpg) · [Zona nueva](recorrido-z-extremos-barrio.jpg) · [Cabina con lluvia](recorrido-z-extremos-lluvia.jpg) · [Faro de noche](recorrido-z-extremos-rio.jpg)

## Repetir las pruebas

```powershell
npm.cmd run qa:zombis
npm.cmd test
$env:BA_SITE = 'https://buenos-aires-3d-dun.vercel.app/'
node qa/zombis-duo.mjs --salud
node qa/vidaZ.mjs publicado $env:BA_SITE
node qa/recorridoZ.mjs --extremos
```
