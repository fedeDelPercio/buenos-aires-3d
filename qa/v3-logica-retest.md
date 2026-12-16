# Revisión de H-1 y H-2

Chrome 158.0.8127.108 sin conexión con `Buenos Aires.html?qa`. SHA-256 del HTML `57C63817553B1623FF36BA8421A9E20C2CEEE3865C93E70B8D3D3ED3935989BF`. Pruebas mediante simulación en memoria, sin cambios persistentes.

| Paso | Estado | Resultado |
|---|---|---|
| H-1 · Auto atravesado en Corrientes | PASA | En (30, −9) a 1,5 rad, el auto quedó estacionado durante los 120 s. Cruces en 9 de Julio, Corrientes y Metrobús norte y sur de 82, 12, 4 y 5 el primer minuto y 68, 22, 3 y 4 el segundo. Detención máxima de 17,95 s. |
| H-1 · Colisiones | PASA | En 2.400 pasos de 50 ms ningún vehículo se superpuso al auto estacionado. La menor separación en el eje de la prueba de colisión fue de 0,369 m. |
| H-2 · Fila de Güerrín | PASA | 10 huecos entre 11 personas a 40, 60 y 75 pasos/s. Con Shift y W y luego con W solo, 0 traspasos en 60 intentos. Separación mínima de 0,57 m. |
| H-2 · Puerta despejada | PASA | Con W en x=−402 se avanzó de z=5,74 a 15,815. Distancia a la fila superior a 1,82 m. |

Sin errores de JavaScript ni de consola. No hubo nuevos hallazgos. Se comprobó el obstáculo indicado en el informe y los 10 huecos de frente. Otras posiciones del auto y ángulos de entrada quedan fuera del alcance de esta repetición. [Datos](v3-logica-retest.json) y [script](v3-logica-retest.mjs).
