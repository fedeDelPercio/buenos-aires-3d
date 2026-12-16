# QA de la revisión 7 · Interfaz

Se usó Chrome sin red, con una sesión nueva del archivo local. El script `qa/qa-v7-ui.mjs` registró la primera corrida en [qa-v7-ui-a.json](qa-v7-ui-a.json). Para la inspección visual complementaria se revisaron las capturas del recorrido `qa/recorrida-v7.mjs v7b`. El fallo al volver a la escena de empujar detuvo la primera corrida. Los resultados corresponden a esa compilación y requieren retest del HTML regenerado.

## Hallazgos

### H1 · No se puede repetir la escena de empujar

- **Bloqueante, F7, probable.** Entrar por J a «¿Nos das una mano?», tocar E y F, esperar el arranque, volver a seleccionar la escena. Se esperaba otro auto listo para empujar. Quedó la plaza, la acción desapareció y la consola registró `n.start is not a function`. El valor en metros se había escrito sobre el método de inicio. Ver `errors` y los estados `finish` y `again` del [registro](qa-v7-ui-a.json).

### H2 · La cámara del taxi quedó completamente tapada

- **Alta, F4, probable.** Abrir J, «¡Poné el guiño!». Se esperaba ver al taxista. A los 820 ms la escena sólo muestra una superficie oscura y el texto de la reacción en [la captura](rev-v7b-taxi.jpg). El lugar de llegada estaba en un carril activo. Repetir varias veces después de trasladar el punto.

### H3 · Los subtítulos tapan los mensajes de estado

- **Media, F7, confirmado en dos momentos.** En 1110 × 690, pulsar E y F detrás del auto. Esperar el arranque. El diálogo tapa el aviso de E y después el de éxito. Se esperaba poder leer ambos. Ver [progreso](qa-v7-ui-a-f.jpg) y [resultado](qa-v7-ui-a-finish.jpg).

### H4 · La ayuda arranca sin que el jugador alcance el auto

- **Media, F7, probable.** Desde la posición inicial de J, pulsar F sin caminar. El coche se mueve y la cámara avanza en paralelo sin alcanzar el baúl. En `progress` el jugador sigue a 1,75 m al costado del eje del auto y 1,73 m detrás de quienes lo empujan. Ver la [imagen](qa-v7-ui-a-f.jpg) y el [registro](qa-v7-ui-a.json). Una aproximación breve antes de empujar resolvería la desconexión visual.

## Cobertura de la primera corrida

| Flujo | Estado y alcance | Evidencia |
|---|---|---|
| F1 | PASA en las cuatro vistas sin manchas, con marcos visibles. NO PROBADO el descenso ni todas las combinaciones de hora y orientación. | rev-v7b-torre0 a torre3, dos al atardecer, una a las 14 y otra a las 22 |
| F2 | PASA la presencia de camarógrafo, entrevistado y notero con equipo en ambos móviles. NO PROBADO el sonido ni su corte, la distancia exacta y el paso por la entrada. | rev-v7b-julio y parada |
| F3 | PASA el menú con 19 visitas en 390 × 844, desplazamiento, abrir al músico dos veces, volver con 1. W y F no movieron al jugador mientras estaba abierto. Sin desborde horizontal. | qa-v7-ui-a-mobile-bottom.jpg, qa-v7-ui-a-musico-mob.jpg y estados menu a musico2 |
| F4 | FALLA taxi H2. PASA presencia del trapito y limpiavidrios junto al auto, vendedor de medias, persona con el brazo levantado junto al colectivo, cruce, moto junto a la pizzería, turista, café y grupo de fiesta. NO PROBADO en esta corrida su movimiento completo, sonido, activación autónoma, flash e interacción. | rev-v7b-trapito, limpia, medias, bondi, cruce, moto, turista, cafe, foto y taxi |
| F5 | PASA presencia de la ambulancia y del auto rojo, parcialmente oculto detrás de otros vehículos. NO PROBADO desplazamiento, sonido, frenado y cambios de luz. | rev-v7b-same y fiat |
| F6 | PASA presencia del malabarista con tres pelotas, del paseador con cinco perros y del músico con guitarra. Un transeúnte tapa a la segunda persona que discute. NO PROBADO la animación completa, propina ni sonido. | rev-v7b-malabares, perros, musico y pelea |
| F7 | PASA que E no toma el auto y F logra el arranque. No se detectó superposición con autos o peatones en las muestras de progreso y fin. FALLA repetición y presentación H1, H3 y H4. NO PROBADO soltar, ignorar y alejarse tras el fallo. | qa-v7-ui-a.json y fotos del hallazgo |
| F8 | NO PROBADO el regreso al colectivo por interrupción de la corrida. PASA la carga local sin red. FALLA la consola en H1. | qa-v7-ui-a.json |

## Retest con HTML actualizado

Chrome sin conexión completó el script `node qa/qa-v7-ui.mjs b` con código de salida 0 y sin errores de consola. [Registro](qa-v7-ui-b.json).

| Flujo | Estado y evidencia nuevos |
|---|---|
| F1 | PASA el descenso con E. El estado `down` confirma el paso del mirador a la escalera. |
| F3 | PASA nuevamente el menú, inmovilidad al mantener W, regreso con 1, 19 opciones y desplazamiento hasta el final a 390 × 844. [Captura](qa-v7-ui-b-mobile-bottom.jpg). |
| F4 · H2 | PASA. El taxi quedó visible las tres veces. [Primera](qa-v7-ui-b-taxi1.jpg), [segunda](qa-v7-ui-b-taxi2.jpg) y [tercera](qa-v7-ui-b-taxi3.jpg). |
| F4 · interacciones | PASA la acción F de [cafetero](qa-v7-ui-b-aftercafe.jpg), [vendedor](qa-v7-ui-b-aftermedias.jpg), [turista](qa-v7-ui-b-afterturista.jpg) y [trapito](qa-v7-ui-b-aftertrapito.jpg). FALLA el orden del texto al aceptar muy rápido al limpiavidrios. |
| F6 | PASA acercarse al músico y dejar la propina. [Respuesta](qa-v7-ui-b-aftermusico.jpg). |
| F7 · H1 | PASA. Se inició tres veces. En la primera, E no tomó el auto y F completó el empuje. En la segunda, un clic inició, el siguiente soltó y S permitió retirarse. Al ignorar el pedido en la tercera visita, el coche arrancó tras 25,31 s de simulación [sin ayuda](qa-v7-ui-b-alone.jpg). |
| F7 · H3 y H4 | PASA. Los avisos de [avance](qa-v7-ui-b-f.jpg) y [fin](qa-v7-ui-b-finish.jpg) quedaron separados del subtítulo. El personaje se centró en el eje z = 1,46 m al 75 % del avance, [entre los dos ayudantes](qa-v7-ui-b-behind.jpg). |
| F8 | PASA 3, 7, 8, E y E, con los estados de pasajero y chofer y la [vista rotada](qa-v7-ui-b-bus.jpg), sin textos residuales. No se midió memoria de GPU ni se probó la pausa manual P. |

### Incidencia menor al aceptar muy rápido

- **Media, F4, probable.** Abrir J, «El limpiavidrios» y tocar F en los primeros 0,4 s. Se esperaba terminar con «¡Listo, una pinturita!». Se ve [la respuesta de cierre](qa-v7-ui-b-afterlimpia.jpg) pero al instante vuelve la pregunta inicial «¿Te paso el trapito, campeón?», estado `afterlimpia.line` del [registro](qa-v7-ui-b.json). El mecanismo de diálogo inicial se dispara después de la respuesta.

El resto de las comprobaciones de sonido, simulación autónoma, tránsito y rendimiento quedaron a cargo de los otros recorridos del proyecto.
