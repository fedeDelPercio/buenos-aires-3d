# Lógica, cuarta revisión

Chrome 158.0.8127.108 con Playwright en modo local completo, sin red. Dos procesos separados. HTML 5D0B594C625BCCE2867F443C84008FA0FCCA5AE6DCE0F1EB675C02CD8274A3F0. El SHA-256 del mapa coincide con el plan. Sin datos persistentes ni mediciones de rendimiento.

| Paso | Estado | Resultado observado |
|---|---|---|
| L1 · Mallas | PASA | Largo, ancho sin espejos, altura y distancia entre ejes en milímetros. Etios 3777 × 1695 × 1510 y 2460. Corolla 4630 × 1780 × 1435 y 2700. Renegade 4268 × 1805 × 1698 y 2570. |
| L1 · A pie y al volante | PASA | En los tres, caminar, E, avanzar con W 0,8 s, frenar con Espacio y bajar con E. Velocidad de 0 a 4,66 m/s y al frenar 0. Avance inicial 1,918 m y recorrido total 2,484 m. Vueltas de rueda de 1,311, 1,251 y 1,123. Las tres distancias calculadas por rodadura coinciden con el recorrido. |
| L2 · Circulación | PASA | En 180 s con 452 vehículos, 36 Etios, 37 Corolla y 44 Renegade en circulación recorrieron al menos 1192, 1056 y 1043 m respectivamente. Hubo cruces en todas las vías cada minuto. Máximo detenido 20,55 s. Sin penetraciones de más de 1 mm entre 1.913.124 pares cercanos analizados cada 0,1 s. |
| L2 · Colisiones | PASA | Ocho ensayos controlados del Etios con Corolla o Renegade. En ambos roles, alineados y perpendiculares, frenaron sin superponerse y retrocedieron 4 m. |
| L3 · Cámara y lluvia | PASA | R y C en los tres autos. La intensidad subió por encima de 0,45 y al desactivar bajó de 0,25. La cámara pasó de exterior a cabina y regresó. Nueve consultas WebGL sin errores y consola sin errores JS. |
| L3 · Compatibilidad | PASA | Mallas de los IDs 0 a 14 sin vértices no finitos. Circularon los 15 tipos y 24 colectivos de IDs 15 a 26. |

Sin nuevos defectos reproducibles. La primera apertura del script de autos superó los 30 s de espera de Playwright. Se completó al reintentar en otro proceso con margen de espera mayor. Se evaluaron estados y posiciones simuladas, no la apariencia del barrido ni la fidelidad de las texturas, que corresponden al eje visual.

[Autos, cámaras y lluvia](v4-logica-autos.json) · [Script de autos](v4-logica-autos.mjs) · [Circulación y choques](v4-logica-flujo.json) · [Script de circulación](v4-logica-flujo.mjs)
