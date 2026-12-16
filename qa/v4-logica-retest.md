# Cuarta revisión de H-1 y L1

Chrome 158.0.8127.108, Playwright aislado sin red. Buenos Aires.html?qa con SHA-256 B402776E30937514E47E12E92D060A92AEF0018FBFCA126A688682D10AABDB36. [Script](v4-logica-retest.mjs) y [resultados](v4-logica-retest.json).

| Paso | Estado | Resultado |
|---|---|---|
| H-1 · Avanzar y frenar | PASA | Desde la ubicación actual de cada auto, con 680 ms simulados de W en pasos de 10 ms, los tres avanzaron 1,376 m y alcanzaron 3,967 m/s. Con Espacio se detuvieron a 1,793 m del inicio. Sin contacto con el poste. |
| L1 · Dimensiones | PASA | Largo, ancho sin espejos, altura y distancia entre ejes en mm. Etios 3777 × 1695 × 1510 y 2460. Corolla 4630 × 1780 × 1435 y 2700. Renegade 4268 × 1805 × 1698 y 2570. |
| L1 · Acceso y rodamiento | PASA | Caminar, entrar con E, alternar cámaras con C y salir con E en los tres. Giros de rueda de 0,947, 0,903 y 0,811 vueltas respectivamente. Distancia de rodadura igual al recorrido. |
| Consola | PASA | Sin errores JavaScript, nueve consultas a WebGL con resultado 0. |

Sin nuevos hallazgos. No se repitió la simulación de tráfico de L2.
