# Buenos Aires 3D · U1–U4, 12 de diciembre

Chrome local aislado con Playwright, sin red, archivo Buenos Aires.html?qa. Pantalla táctil emulada de 1152 × 648 y 390 × 844. Ejecución completa con el HTML de las 10:52 y revisión puntual con el de las 10:56:57. No se modificaron datos persistentes. No se midió rendimiento.

| Paso | Estado | Evidencia en qa/ |
|---|---|---|
| U1 · Entrar con 2 y W, detenerse, llegar a la cabina | PASA | v3-ui-U1-door.jpg, v3-ui-U1-steps2.jpg, v3-ui-U1-cab.jpg. Al soltar W, X se mantuvo en −3,405 m. |
| U1 · Subir con E, acelerar con E y avanzar por las escaleras | PASA | v3-ui-U1-up.jpg, v3-ui-U1-spiral.jpg, v3-ui-U1-half.jpg y half2. La cámara permaneció a 57,824 m sin pulsar W. |
| U1 · Mirador, giro, descenso y salida | PASA | v3-ui-U1-top.jpg, turn, return y out. Se vio el panorama y se volvió a la plaza sin trabas. |
| U2 · 5, E, C, acelerar, frenar, mirar hacia ambos lados y al piso | PASA | v3-ui-U2.jpg. El velocímetro y el indicador coincidieron en 15 km/h y después 0. Piso cerrado y espejos con reflejo. |
| U2 · Lluvia, espejos, cámara y salida táctil | PASA | v3-ui-U2-portrait.jpg, mobileThird, mobileFirst, out y v3-ui-extra-U2-mobile-left.jpg y right. Espejo central visible de frente y laterales enteros al girar. |
| U3 · McDonald's y pantallas en ambos sentidos | PASA | v3-ui-U3.jpg y v3-ui-extra-U3.jpg. Soportes visibles en los seis ángulos laterales. Observación estética debajo. |
| U3 · Automóvil y colectivo 100 | PASA | v3-ui-U3-auto.jpg, 100 y 100profile. Trompa y banda roja, ventanas y ruedas visibles. Se colocó el modelo de la línea 100 en la plaza en memoria para observarlo de cerca. |
| U4 · 3, fila, paso al salón, porción y horno | PASA | v3-ui-U4.jpg y v3-ui-comparacion.json. Once personas de la fila mantuvieron su posición. En las dos tomas fijas cambiaron 34.799 de 39.560 píxeles de la zona del fuego en al menos 10 niveles de luminancia. |
| U4 · 7 y acercamiento al personaje | PASA | v3-ui-U4-platform.jpg, actor, closer. La distancia bajó de 4,21 a 0,57 m. |

## Observaciones

### Algunos brazos de la pantalla terminan en el aire

- Severidad baja, U3, probable.
- Desde la esquina oeste/sur de la plaza, mirar la pantalla junto a la librería casi de perfil. La estructura se apoya en el edificio, pero dos travesaños intermedios terminan delante del muro. Sería preferible que cada brazo llegara a la pared. Ver v3-ui-extra-U3-westS.jpg.

### Dos nombres de andén en la primera compilación

- Severidad baja, U4, resuelto al repetir con el HTML de las 10:56:57.
- Al presionar 7, el rótulo de ubicación indicaba Norte y la notificación Obelisco Sur. La segunda revisión mostró Obelisco Sur en ambos lugares. Ver v3-ui-U4-platform.jpg y v3-ui-extra-U4-platform2.jpg.

### Un cuadro oscuro al cruzar la puerta en la primera ejecución

- Severidad baja, U1, una observación aislada.
- Al cruzar el umbral y soltar W, en una toma apareció sólo la interfaz sobre un fondo oscuro. El siguiente cuadro mostró las gradas sin mover al jugador. No se repitió en cuatro capturas de la revisión posterior. Ver v3-ui-U1-steps.jpg, v3-ui-U1-steps2.jpg y v3-ui-extra-U1.jpg.

No se registraron errores de JavaScript ni de consola. Resultados en v3-ui-result.json y v3-ui-extra-result.json. Para repetir, ejecutar `node qa/v3-ui.mjs -otra` y `node qa/v3-ui.mjs -otraExtra extra`. No se ensayó hardware móvil físico. El control del tráfico y las voces corresponde a L1–L3, fuera de esta revisión.
