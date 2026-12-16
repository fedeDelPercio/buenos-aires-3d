# Retest R3 · 12 de diciembre de 2026

Chrome headless sin conexión, Buenos Aires.html de 44.320.603 bytes. El SHA256 de mapa.json se mantuvo en 03C40947…5861. Sin errores de consola.

| Caso | Estado | Resultado |
|---|---|---|
| H-4 | PASA | En los 8 contactos con peatones, con avance y retroceso a 7 m/s, p.speed y p.car.speed llegaron a cero en el mismo paso. También en 12 choques de prueba entre vehículos. |
| H-5 | PASA | En rev-impacto.jpg se ve el cuerpo inclinado delante del auto. En rev-caida.jpg se ve completo en la calzada, sin que lo tape el capó. Revisión visual de estas dos imágenes. |
| R3.1 | PASA | El auto en marcha frenó con 1,78 m libres. E tomó el mismo vehículo y lo retiró de la ruta. Una sola instancia controlada, 449 vehículos en total. |
| R3.2 | PASA | Los 12 contactos contra vehículos y los 4 con tráfico autónomo evitaron la superposición y permitieron retroceder. |
| R3.3 | PASA | Caída y retorno tras liberar el camino, con peatones en espera de vuelta en reposo. Cuando el auto sigue en el camino esperan de pie. |
| R3.4 | PASA | Las 20 aproximaciones laterales se detuvieron en Lavalle. Los tres recorridos de acceso a Güerrín llegaron a z = 21,99. |

Evidencia en rev-logica-retest.json, rev-logica-retest-approach.jpg y rev-logica-retest-board.jpg. El ensayo se repite con node qa/rev-logica-retest.mjs.
