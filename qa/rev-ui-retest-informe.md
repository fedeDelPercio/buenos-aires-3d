# Retest R1 y R2 · 12 de diciembre de 2026

Chrome aislado sin red y copia autónoma de Buenos Aires.html?qa. Ningún error de ejecución o de consola en las dos sesiones.

| Hallazgo | Estado | Evidencia |
|---|---|---|
| H-1 · Cámara táctil y espejo recortado | PASA | En 390 × 844 con entrada táctil emulada, el botón de 46 px alterna la perspectiva. Se ve el retrovisor completo en rev-ui-retest-mobile-H1-settled.jpg y rev-ui-retest-mobile-H1-repeat.jpg |
| H-2 · Selección de auto | PASA | Se bajó del Cronos y se añadió en memoria un auto detenido detrás del jugador para reproducir la situación. La interfaz y el selector eligieron al Cronos visible a 0,835 m aunque el otro estaba a 0,465 m. Ver rev-ui-retest-H2-between.jpg y rev-ui-retest-result.json. El auto de prueba se retiró antes de volver a subir al original |
| H-3 · Espejo lateral y velocidad | PASA | Se ve el tránsito en el espejo izquierdo. Las velocidades del HUD, el texto digital del tablero y la simulación redondeada coincidieron en 209 de 209 cuadros desde 0 hasta 18 km/h y al frenar. Ver rev-ui-retest-H3-mirror.jpg, rev-ui-retest-H3-coast.jpg y rev-ui-retest-result.json |

Observación de H-1. En la primera sesión quedó registrada una captura de escena negra 200 ms después de tocar el botón. El HUD seguía visible. No se repitió en los dos cambios posteriores de la sesión móvil. No se usó un teléfono físico.
