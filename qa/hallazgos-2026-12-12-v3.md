# Revisión de la tercera versión del 12/12/2026

Pruebas en Chrome local con el HTML autónomo. Se combinaron [el plan](plan-2026-12-12-v3.md), [la revisión visual](v3-ui-informe.md) y [las pruebas de lógica](v3-logica.md).

| Flujo | Primera pasada | Evidencia |
| --- | --- | --- |
| U1 | Pasa. Entrada a pie, 8 escalones, ascensor, 35 escalones manuales, mirador y salida. | [Escalera](v3-ui-U1-half.jpg) y [mirador](v3-ui-U1-top.jpg) |
| U2 | Pasa en escritorio y emulación móvil, incluyendo espejos, lluvia y salida. | [Cabina](v3-ui-U2.jpg) |
| U3 | Pasa con observación de soportes H-3 | [Pantallas](v3-ui-extra-U3.jpg) y [100](v3-ui-U3-100.jpg) |
| U4 | Pasa con observación H-4. Fila quieta, fuego animado, acceso al local y al andén. | [Horno](v3-ui-comparacion.json) |
| L1 | Pasa en condiciones normales. Se agregó el caso H-1 con el auto abandonado | [7 minutos](v3-logica-flujo.json) y [10 minutos](flujo.json) |
| L2 | Contactos con vehículos y marcha a pie pasan. H-2 falla con carrera | [Encuentros](v3-logica-encuentros.json) |
| L3 | Pasa. Dos clips con señal, pausa entre reproducciones, silencio y cambios de hora y clima | [Voces](v3-logica-encuentros.json) |

## H-1 · Alta · Cruce de Corrientes obstruido

Colocar un auto abandonado en x 30, z −9 girado a 1,5 radianes. Se espera que lo rodeen si tienen espacio. Se cortaba el caudal de los dos Metrobus y Corrientes. Se agregaron desvíos sobre la trayectoria en función del ancho y longitud del obstáculo. En la nueva prueba hubo circulación en los dos sentidos todos los minutos. [Antes](bloqueo-antes.json) y [después](bloqueo-iteracion.json).

## H-2 · Media · Fila de Güerrín

Correr con Shift y W hacia el centro de los diez huecos desde z 9,2, variando el paso de simulación. Se esperaba detener al jugador. Antes pasaba por dos huecos a 60 Hz y cuatro a 40 Hz. Se validan todos los contactos después de la corrección de posición. Usar v3-logica-fila.mjs y probar la entrada libre.

## H-3 · Baja · Brazos de soporte

Mirar hacia arriba al lateral sur de la pantalla en la esquina oeste junto a la librería. Se esperaba que los tres brazos se unieran a una estructura. Dos terminaban en el aire, según [la captura](v3-ui-extra-U3-westS.jpg). Se sumaron travesaños y columnas ancladas. Comprobar de perfil.

## H-4 · Baja · Nombre de estación

Viajar con 7. Se esperaba que el nombre del andén coincidiera con el destino elegido. Se veía el sentido norte de la vía. Se da prioridad al andén sur y se iluminó el sector. Comprobar también el encuentro con el pasajero.

Se observó un fotograma oscuro transitorio al cambiar de posición que no se reprodujo de forma consistente en los reintentos.
## Retest

| ID | Estado | Evidencia |
| --- | --- | --- |
| H-1 | PASA | [120 s de cruce obstruido](v3-logica-retest.md). Ninguna penetración con el auto abandonado en 2400 pasos. Se mantuvo la circulación en los cuatro flujos cada minuto. Máxima detención de 17,95 s. |
| H-2 | PASA | [Resultados](v3-logica-retest.json). En 60 intentos a 40, 60 y 75 Hz no se atravesó la fila y la separación mínima fue 0,57 m. Se pudo entrar libremente por la puerta. |
| H-3 | PASA | [Vista de perfil](v3-ui-retest-H3-perfil.jpg) y [vista opuesta](v3-ui-retest-H3-opuesto.jpg). Los tres brazos llegan al bastidor metálico. |
| H-4 | PASA | [Estación](v3-ui-retest-H4-anden.jpg). Coinciden ambos nombres. Se llega a 0,70 m del personaje. Se volvió a verificar el tablero, la salida y el modo táctil en [la misma pasada](v3-ui-retest-result.json). |

El dispositivo móvil es emulado. Las pruebas de audio comprueban que los clips llegan al grafo de Web Audio con señal. Se escucharon los dos archivos por separado. No se ensayaron parlantes físicos ni todos los posibles obstáculos simultáneos en toda la red de tránsito.
## Comprobación de entrega

La compilación autónoma con SHA-256 DB86F961CD7A3E06BCEF2A4C03EB62C7C147A25E01525019229479EEF16DBAC7 incluye la última pasada de textura del pelo, el rostro, el cuello y los abrigos. [Julio](rev-julio-cerca.jpg) y [el pasajero](rev-parada-cerca.jpg) activaron su clip una vez cada uno en qa/escenas.mjs. No hubo errores de consola. Se corrigió el ensayo de frenado en qa/fisica.mjs para que el vehículo evaluado tenga al menos 22 m libres hasta el próximo auto. Antes, el auto escogido podía quedar en una fila y detenerse fuera del alcance de la interacción.

La ejecución final de npm run qa terminó con código 0. [Tránsito](transito.json) registró 37 y 165 cruces en los dos ejes sin superposiciones detectadas. [Física](fisica.json) verificó frenado, abordaje, caída y recuperación. Las [mediciones](mediciones.json) en Chrome con una Intel Iris Xe, lienzo de 1440 × 810 y resolución adaptativa dieron 35,7 FPS al atardecer, 33,1 desde el volante, 39,5 en seguimiento y 35,3 de noche bajo la lluvia. Son promedios de ventanas de unos cuatro segundos, con escala interna entre 0,59 y 0,895. No garantizan una frecuencia constante.


