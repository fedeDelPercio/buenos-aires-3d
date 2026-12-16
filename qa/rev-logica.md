# R3 · Tránsito y colisiones

Dos pasadas con Chrome headless sin conexión sobre Buenos Aires.html de 44.317.412 bytes, generado a las 10.03. Ensayos con intervalos de 1/60 s en la simulación activa. Los datos de prueba se cargaron únicamente en la pestaña aislada. Cero errores de consola. El SHA256 del mapa antes y después coincide con 03C40947…5861.

| Caso | Estado | Evidencia |
|---|---|---|
| R3.1 · Frenado y toma del vehículo | PASA | El Peugeot 208 a 7,62 m/s frenó con 1,79 m libres ante el jugador. E tomó la misma instancia que abandonó la ruta. El total quedó en 449, con un solo vehículo controlado. Capturas rev-logica-approach.jpg y rev-logica-board.jpg. |
| R3.2 · Contacto entre vehículos | PASA | 12 combinaciones de frente, lateral y diagonal con auto y colectivo, hacia adelante y atrás. En todos los casos frenó sin superposición y pudo alejarse 2,5 m. Otros cuatro casos de aproximación autónoma frenaron y reanudaron marcha tras cederles espacio. |
| R3.3 · Peatón caminando y en espera | PASA con observación | En ambos sentidos el auto frenó a 0,397 m del punto de apoyo del peatón. La caída alcanzó el valor 1. Al retirar el auto, el caminante volvió a su recorrido y quien esperaba regresó a su posición con walk = 0. Si el auto sigue allí, ambos se levantan y esperan sin penetrar el vehículo. |
| R3.4 · Muros y puerta | PASA | Ninguna de las 20 aproximaciones laterales cruzó los muros de Lavalle. En Güerrín, el pasillo desde z = 5,74 hasta z = 21,99 quedó libre en x = −401, −402 y −403. |

## Observación de prioridad baja

En el instante exacto de un impacto, advanceCar pone p.speed en 0 y p.car.speed conserva la última velocidad hasta el siguiente avance válido. Reproducido con +7 y −7 m/s. El jugador se detiene, sin efecto visual observado. Conviene sincronizar ambas propiedades al frenar. Evidencia en rev-logica.json, sim.people[].carSpeed, y src/mobility.js, función advanceCar.

Se pueden repetir las pruebas con node qa/rev-logica.mjs. El segundo pase incluyó el caso de dejar el auto en el lugar y el cruce en ambos sentidos de cada muro. La verificación de colisión se refiere a las huellas y puntos de apoyo del modelo. El control visual de extremidades durante la caída no se incluyó en esta corrida.
