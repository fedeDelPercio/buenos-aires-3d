# QA de código V7 · 12 de diciembre de 2026

Modo completo local, sin base ni cuentas. Ejecuté dos veces la lógica de escenas y movilidad con Node y Three.js. El arnés [qa-v7-code.mjs](qa-v7-code.mjs) aísla los eventos y simula el motor gráfico, las voces y el terreno. [Registro de las dos pasadas](qa-v7-code-log.txt). Los números de línea identifican la fuente al momento de revisión.

| Flujo | Estado del eje código | Evidencia |
|---|---|---|
| F1, F3 | NO PROBADO | Sólo UI, fuera de este eje. |
| F2 | PASA | traffic.js 558–559, calle.js 195–202, audio.js 211–244. Dos personajes extra por móvil y 10,05 m de diferencia horizontal respecto de Güerrín. J ubica al jugador dentro de 4,3 m. La fuente se detiene a más de 9 m. |
| F4 | PASA en el arnés tras correcciones | Medias, turista, café, limpiavidrios y trapito muestran su acción. Vuelta al coche dispara vuelta, cruce supera 14,9 m. A los 20,5 s el reparto está oculto y deja libre su posición. Ver bloque de resultados 0 y 1. |
| F4 autónomo | NO PROBADO en tráfico real | El código de calle.js 716–738 comprueba salida de un auto, parada y reacción del taxi. El colectivo depende del flujo local. Foto con destello en artistas.js 272. |
| F5 | PASA por inspección | calle.js 645–672 y 802–821, traffic.js 797–805 y 852, ambiente.js 164–191. La ambulancia y el Fiat usan carril con control de solapamiento y umbrales de 102 y 57 m. La inspección no comprueba la apariencia ni una pasada real. |
| F6 | PASA por lógica | artistas.js 19 y 157, cinco perros y tres pelotas. El registro muestra tip y los tres turnos pelea, tarde y bronca. ambiente.js 164–191 corta bucles al silenciar o alejarse. |
| F7 | PASA tras correcciones | Dos repeticiones con avance al 40 %, arranque, nueva visita, soltar, alejarse y arranque autónomo al despejar el obstáculo. La separación mínima observada frente al peatón es 0,375 m. nearest excluye el auto. |
| F8 | PASA en liberación de actores | Después de 50 aperturas y cierres del trapito por corrida, quedan 0 actores, 0 autos y 0 peatones de cruce agregados. |
| F8 controles, reproducción y pausa | NO PROBADO en navegador | El pedido del eje fue no abrir Chrome. Pendientes conducción, rotación, audio físico, consola y medición de memoria de GPU. |

## Hallazgos transmitidos al desarrollador

### H1 · Segunda visita bloqueada al empujar
- Severidad bloqueante. F7. Elegir ayuda, tocar F y volver a la escena. Se esperaba un nuevo ciclo. El valor numérico asignado a start sobrescribía el método llamado al entrar.
- Evidencia inicial en calle.js 141, 565 y 746. Confianza probable por inspección. Una versión intermedia todavía calculaba progreso con el método en la línea 549. Retest PASA en ambas corridas con assistStart y progreso al 40 %.

### H2 · El auto empujado ignoraba peatones
- Severidad alta. F7. Ubicar un peatón delante al empujar. Se esperaba una detención. La comprobación inicial sólo incluía autos y jugador.
- Evidencia inicial en calle.js 518–522. Confianza probable por inspección. Retest PASA en las dos corridas con la nueva comprobación de peatones.

### H3 · Moto y obstáculo invisible
- Severidad media. F4. Esperar 20,5 s tras iniciar el reparto e intentar pasar a 10 cm de la última posición. Se esperaba paso libre. El actor oculto desviaba la trayectoria 47 cm en las dos corridas iniciales.
- Evidencia inicial en calle.js 133 y 389 y mobility.js 41–49. Confianza confirmada en el arnés. Retest PASA dos veces con absent en mobility.js 43 y 66.

### H4 · Superposición de bocina y voces
- Severidad media. F4 y F6. Al iniciar un taxi con otra voz activa, la bocina se activaba cada cuadro hasta poder hablar. La primera frase podía consumirse sin reproductor si el archivo aún no cargaba. Al alternar actores no se reseteaba la boca previa.
- Evidencia inicial en calle.js 584–586 y ambiente.js 107–116. Confianza probable por código. Se incorporó una condición antes del bocinazo, se reinicia talk y se intenta reproducir al cargar la pista. NO PROBADO con salida de audio real ni en red lenta más allá de la duración de la primera frase.

## Segunda corrida sobre la revisión más reciente

Tomé los identificadores del [informe general](hallazgos-2026-12-12-v7.md). El [registro de dos corridas independientes](qa-v7-code-retest.txt) procede del código vigente de escenas, movimiento, paseo y mezcla de voz, con geometría de Three.js y simulación de los dispositivos. Ejecuté `node qa/qa-v7-code.mjs` sin abrir Chrome.

| General | Resultado | Evidencia |
|---|---|---|
| H1 | PASA | En las dos visitas por corrida, la llamada al método de inicio está disponible. La intervención alcanza 40 % en un segundo. Soltar y alejarse cancelan. Sin ayuda, el grupo arranca solo una vez liberada la calle. |
| H4 | PASA | En ambas corridas, desde 1,75 m a un costado, a los 2 s el jugador está centrado detrás del vehículo con desfase lateral cero y separación longitudinal de 0,807 m. |
| H5 | PASA | Los cinco contactos coinciden con las cinco posiciones de los perros a menos de 0,00001 m. Se mueven entre 1,92 y 2,28 m en un segundo, bloquean el paso a los cinco centros y se detienen al acercarse. A 100 m, el evento queda inactivo, las cinco posiciones quedan libres y no quedan actores registrados. A los 20,5 s la moto ausente tampoco bloquea el paso. |
| H6 | PASA en lógica aislada | De 51 intentos de hablar con el canal ocupado durante los primeros 50, sonó una sola bocina simulada. Al cargar el banco a los 0,78 s se inició la primera reproducción una sola vez. Al cambiar de locutor el movimiento de boca pasó a cero en el primero y 0,525 en el segundo. |

No se evaluaron aquí el dispositivo de salida físico, el navegador ni una conexión cuyo tiempo de descarga excediera la duración de la primera intervención.
