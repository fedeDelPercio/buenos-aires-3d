# QA · Lanús, Roca y paseos

Pruebas realizadas en Chrome y en salas locales. El [plan](plan-lanus-vida.md) resume los pasos.

| Flujo | Resultado y evidencia |
|---|---|
| Fachadas | Pasan los 13 puntos de llegada y sus colisiones. Galería en `backups/lanus-comercios-qa/galeria-final.jpg`. La revisión de geometría `node qa/barrios.mjs` también pasó. |
| Compra | `node qa/lanus-locales.mjs` pasó para Las Palmas y los dos McDonald’s. Prueba mostrador, entrega, pago exacto, consumo y salida. Capturas en `backups/lanus-locales-qa`. |
| Roca | `node qa/roca.mjs` pasó. Prueba la escalera, rampa de Andén 4, apertura, salón, viaje de 5,05 segundos y descenso en ambos sentidos. Capturas en `backups/roca-qa`. |
| Encuentros | Los dos NPC dispararon una sola reproducción al acercarse. El audio de Aguante Lanú es el recorte del grito y la frase completa se muestra como texto. `node qa/sonido-v7.mjs` pasó la regresión de voces y ambiente. |
| Tránsito | `node qa/lanus-transito.mjs` pasó. Cinco líneas visibles y en movimiento, ascenso y conducción del 37, prueba de un auto cruzando Anatole France, cuatro cuidacoches y paso peatonal de la 9 de Julio. Capturas en `backups/lanus-transito`. |
| Servidor | `node qa/contrato-salas.mjs` comprobó que el colectivo 79 conserva su identificación, ocupación y modo pasajero en una sala compacta. `node qa/vidaExtra.mjs` pasó rutas y sincronización. |
| Viaje compartido | `node qa/gestos-duo.mjs` pasó con dos jugadores. Ambos subieron en Lanús, se vieron en el espacio del Roca al llegar y bajaron al andén de Constitución. |

Se corrigieron dos problemas durante la verificación. Las porciones en Las Palmas ahora se sirven desde su caja y conservan el recorrido de compra de Güerrín. El Roca toma su duración de un reloj monotónico para completar el viaje aunque caiga la tasa de cuadros. Los dos recortes provienen de clips publicados. Las fachadas y los salones son reconstrucciones, y los recorridos de los colectivos cubren el entorno jugable.
