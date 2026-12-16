# Lógica de la quinta revisión

Chrome 158.0.8127.108 local sin red, Playwright y el HTML autónomo con ?qa. Se usó el estado de la simulación en memoria. El SHA-256 del mapa coincide con el plan. El HTML fue reemplazado a las 13:28:55 durante las pruebas. L2 corresponde a 80ED5D43, L3 a 6F14A777. L1 comenzó antes del cambio y recargó para probar el límite del recorrido, de modo que no se garantiza una única versión para todo L1.

| Paso | Resultado | Evidencia |
|---|---|---|
| L1 · Ocupación y pasillo | PASA | 24 colectivos, de 4 a 19 pasajeros. Los dos 100 tenían 5 y 9. Con 8 y E, el pasillo se recorrió con W desde 4,07 hasta −4,96 m. |
| L1 · Viaje y descenso | PASA | El 100 alcanzó 10 m/s. B pidió parada, E en movimiento no permitió bajar, frenó y permitió bajar por atrás con 0,67 m libres. Retomó la marcha hasta 4,08 m/s. |
| L1 · Conductor y viaje rápido | PASA | Con 8, E y E, el 100 quedó fuera de la ruta automática. W y D elevaron la velocidad a 5,29 m/s y cambiaron el rumbo en 0,067 rad. El tráfico no desplazó al vehículo manejado. E en marcha no dejó el volante. Espacio, E, W y E permitieron frenar y bajar. Con 1 desde otro colectivo conducido no quedó ningún vehículo controlado. |
| L1 · Límite | PASA | Pasajero a bordo al final del recorrido, detenido a 3,001 m del extremo. Desplazamiento máximo de 0,506 m por paso de 50 ms, sin salto al inicio. |
| L2 · Tránsito habitual | PASA | 180 s, 452 vehículos. Cruces norte y sur del Metrobús por minuto de 4/4, 2/4 y 6/4. Mayor tiempo detenido de 20,5 s. Sin penetraciones superiores a 1 mm en 1.880.243 pares cercanos muestreados cada 0,1 s. |
| L2 · Colectivo estacionado | PASA | 8, E, E, E y 1 para dejar el 100 en el andén. En otros 180 s los cruces fueron 3/4, 2/3 y 4/4. Máximo de 21,85 s detenido. Sin penetraciones en 1.917.829 pares. |
| L3 · Lluvia | PASA | En seco la ganancia fue 0 al activar, silenciar y reactivar. Con R llegó a 0,085, al silenciar se desconectó y al reactivar volvió a 0,058. Al despejar con R volvió a 0 y se mantuvo al silenciar y reactivar. |
| L3 · Voces | PASA | Web Audio decodificó 24,463 s en Güerrín y 18,335 s en el andén. Sin repetición al quedarse ni al volver tras 3 s. Reproducción al regresar tras 17 s. Al alternar los encuentros, cada fuente recibió la orden de parar a más tardar al comienzo de la siguiente. |

Sin nuevos defectos reproducibles. La primera apertura de L3 agotó el margen de 75 segundos de Playwright al ejecutar otras pruebas concurrentes. El segundo intento completó los pasos. Sin errores de JavaScript ni de consola. En L3 se observaron las órdenes y duraciones de Web Audio con tiempo de juego acelerado, sin escucha completa en parlantes.

Evidencias y scripts de [viaje](v5-logica-colectivo.json) y [controles](v5-logica-colectivo.mjs), [tráfico](v5-logica-flujo.json) y [simulación](v5-logica-flujo.mjs), [audio](v5-logica-sonido.json) y [activaciones](v5-logica-sonido.mjs).
