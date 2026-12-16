# Segunda versión · Hallazgos y retest del 12 de diciembre de 2026

Aplicación autónoma en Chrome local. Modo completo, sin cuentas ni datos externos. SHA256 de public/mapa.json antes y después de las primeras pruebas 03C40947222C53BC8D61EBCCE8EF8C1D73F690516C62FCC44D660ACB8BC05861.

| Caso | Cobertura inicial | Evidencia |
| --- | --- | --- |
| R1 | Escritorio completo. Cámara táctil pendiente. | rev-ui-informe.md, rev-ui-result.json, rev-ui-touch-result.json |
| R2 | Tres plazas, cola inmóvil, ingreso y pedido, mirador e inspección de los modelos. | rev-ui-map.jpg, rev-ui-queue.jpg, rev-ui-order.jpg, rev-ui-top.jpg |
| R3 | Aproximación, traspaso de control del mismo auto, 16 contactos, 8 ensayos de peatones y 20 aproximaciones a paredes. | rev-logica.md, rev-logica.json |
| R4 | Recorrida y observación de capturas en Chrome. | revision.mjs, fisica.mjs, traffic.mjs, perf.mjs |

1. **H-1. Media.** En un teléfono emulado de 390 × 844, pulsar 5, entrar y buscar cámara. Se esperaba poder alternarla y ver el espejo completo. Faltaba el botón y el espejo quedaba cortado en rev-ui-touch-dash.jpg. Corregido con botón de cámara y desplazamiento del retrovisor en vertical.
2. **H-2. Media.** Al pararse entre autos, mirando uno de frente y con otro muy cerca detrás, E ofrecía el de atrás. Ver rev-freno.jpg de la primera prueba y rev-ui-touch-exit.jpg. Corregido ponderando la dirección de la mirada al elegir un auto al alcance.
3. **H-3. Baja.** Durante la desaceleración en vista C, las velocidades diferían en un fotograma y se veía el espejo lateral gris en rev-ui-dash.jpg. Se sincronizó la lectura por cuadro y se usan dos recortes de la cámara trasera en los espejos laterales.
4. **H-4. Baja.** Tras un impacto a 7 m/s, el auto interno conservaba esa velocidad hasta el paso siguiente aun cuando el jugador ya estaba detenido. Ver rev-logica.json. Se actualizan ambas velocidades en el mismo paso.
5. **H-5. Baja.** La carrocería ocultaba la caída al avanzar de frente. Se abrió el ángulo de la cámara de seguimiento brevemente para ver la caída. La cámara del conductor conserva su posición.

Los cambios de pose son animaciones articuladas de duración limitada. Cuando el auto ocupa el camino de retorno, el peatón espera de pie a que quede espacio.

## Resultado después de corregir

| Prueba | Veredicto | Evidencia nueva |
| --- | --- | --- |
| H-1 | PASA en emulación táctil | [Cambio de cámara en 390 × 844](rev-ui-retest-mobile-H1-settled.jpg). El espejo queda dentro de la pantalla. Una captura de la primera transición mostró la imagen negra a 200 ms con la interfaz visible. Las dos repeticiones posteriores se vieron bien. Sin prueba en un teléfono físico. |
| H-2 | PASA | [Prueba entre dos autos](rev-ui-retest-H2-between.jpg). Se priorizó al Cronos visible a 0,835 m frente al Focus detrás del jugador a 0,465 m. |
| H-3 | PASA | [Espejos](rev-ui-retest-H3-mirror.jpg). Tablero, lectura del jugador y velocidad real redondeada coincidieron en los 209 fotogramas medidos. |
| H-4 | PASA | [Resultados de lógica](rev-logica-retest.json). En los 8 contactos con personas y en los 12 de vehículos, ambas velocidades quedaron en cero en el mismo paso. |
| H-5 | PASA | [Inicio de la caída](rev-impacto.jpg) y [posición final](rev-caida.jpg). La figura es visible durante la caída. |

[R1 y R2](rev-ui-retest-informe.md) y [R3](rev-logica-retest.md) se volvieron a probar en Chrome sin conexión. El archivo del mapa mantiene el mismo SHA256. El cuerpo del vehículo se aproxima con una caja orientada en planta y el de los peatones con puntos de apoyo y radios. No se hizo una inspección manual de cada parcela ni se verificó cada combinación posible de recorridos.

## R4 · Prueba de la distribución autónoma

El comando `npm run qa` terminó sin errores de consola en Chrome. El [cruce central](transito.json) sumó 30 pasos hacia el este y 146 sobre el eje norte-sur en 120 segundos simulados, sin superposiciones en las muestras cada 0,5 s. La simulación empezó con 449 vehículos y 23 recorridos. En la [prueba de contacto](fisica.json) el vehículo en marcha se detuvo a 1,79 m del jugador y se seleccionó el mismo vehículo. La animación del peatón se completó y volvió al punto de espera. Los ensayos de contactos se provocaron con posiciones de prueba dentro del motor.

[Medición con Intel Iris Xe y calidad adaptable](mediciones.json) en una ventana de 1440 × 810, durante 4,2 s por escena. El promedio fue de 59,4 FPS al atardecer, 58,3 FPS en seguimiento del auto con resolución interna al 93 % y 57,8 FPS de noche con lluvia. No se midieron otros equipos.

| Comparación visual | Capturas |
| --- | --- |
| Entorno de Lavalle | [Plaza y senderos](rev-plaza.jpg) · [Pared entre locales](rev-hueco.jpg) |
| Modelos | [Frente](rev-frente.jpg) · [Perfil](rev-perfil.jpg) · [Luces](rev-luces.jpg) · [Bandera](rev-bandera.jpg) · [Fila](rev-gente.jpg) |
| Entrada y manejo | [Puerta](rev-door.jpg) · [Cambio de conductor](rev-subir.jpg) · [En tránsito](rev-calle.jpg) · [Cabina](rev-volante.jpg) · [Descenso](rev-bajar.jpg) |

## Apertura final

Se volvió a ejecutar el HTML con #jugar sin instrumentación de QA. La escena respondió al movimiento y al traslado a Güerrín sin errores. En otra sesión táctil emulada la [primera captura a 200 ms](rev-ui-retest-final-H1-first.jpg) mostró la cabina completa. No se pudo reproducir el cuadro negro de la sesión anterior.



