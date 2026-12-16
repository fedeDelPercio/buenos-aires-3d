# QA de lógica v3

12/12/2026. Chrome headless local, Playwright, contexto sin red, archivo Buenos Aires.html?qa con SHA-256 A8202836E9C3C6820B9177656B3C32D3F7E1F5A4948C23A996FCC990B4FF5CC2. Sin cuentas ni datos persistidos. Simulación en memoria. No se evaluó rendimiento.

| Paso | Estado | Evidencia |
|---|---|---|
| L1 · Flujo | PASA | v3-logica-flujo.json, 420 s y 449 vehículos. Corrientes 122 cruces, 9 de Julio sur/norte 300/276, Metrobús norte/sur 29/32. Hubo cruces todos los minutos en todos esos ejes. |
| L1 · Bloqueos | PASA | Máximo detenido 20,25 s, sin solapamiento superior a 1 mm entre 889.772 pares cercanos muestreados cada medio segundo. |
| L2 · Peatones | PASA | v3-logica-encuentros.json. Al caminar hacia el NPC del andén se detuvo a 0,57 m. En sentido inverso el peatón de prueba se desvió 0,588 m y siguió su camino. |
| L2 · Fila | FALLA | Los 11 NPC detienen el avance frontal a 0,57 m. Corriendo se atraviesan dos huecos. Ver V3-L2-1. |
| L2 · Puerta | PASA | Con W en x=-402 se avanzó de z=5,74 a 15,76 sin tocar la fila. |
| L2 · Auto | PASA | Ensayo controlado con peatón, frenado a 0,368 m, caída y recuperación. Con otro vehículo transversal, separación mínima 0,006 m y retroceso 4 m. |
| L3 · Voces | PASA | v3-logica-encuentros.json. Con audio apagado no se dispararon clips. Al encender, dos reproducciones por personaje, una al acercarse y otra al regresar después de 51 s simulados. Sin repeticiones al quedarse, volver enseguida, conducir, entrar ni mutear. Web Audio en ejecución y clips con señal de 7,03 y 2,34 s. |
| L3 · Teclado y clima | PASA | Atajos 3, R, L, T, Escape, R y 7. Lluvia y 22 h, apertura y cierre del panel, regreso al andén. v3-logica-parada.jpg y v3-logica-encuentros.json. Sin errores JS ni de shaders en consola. |

### V3-L2-1 · Al correr se puede atravesar la fila de Güerrín

- Severidad media.
- Flujo L2, colisión entre peatones.
- Pasos para reproducir. En la vereda, ubicarse en x=-399,76 o -396,40 y z=9,2 mirando hacia +z. Mantener Shift izquierdo y W por 1,42 s con 60 pasos de simulación por segundo.
- Esperado. El jugador debe detenerse o desviarse manteniendo 0,57 m de cada NPC.
- Obtenido. Terminó detrás de la fila en z=12,17 o 12,21. La distancia entre centros llegó a 0,355 y 0,361 m.
- Evidencia en v3-logica-encuentros.json, people.spaces[0] y [4]. src/mobility.js, líneas 40-60, aplica correcciones sucesivas sin volver a verificar la separación del primer peatón.
- Confianza confirmada. En segunda sesión con movimiento de tráfico y peatones activo, v3-logica-fila.json reprodujo ambos traspasos a 60 pasos/s. A 40 pasos/s se atravesaron 4 huecos de 10 con distancia mínima de 0,318 m. A 75 pasos/s, o al caminar sin correr, no hubo traspasos.

No se evaluó la calidad audible en parlantes. Las voces se verificaron midiendo el disparo y la señal de los clips dentro de Chrome. Se usaron casos controlados en memoria para aislar al peatón en movimiento y ambos contactos vehiculares.
