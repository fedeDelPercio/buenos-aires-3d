# F5 · Retest del 12 de diciembre de 2026

Repetí la simulación aislada en Node con los datos de public/mapa.json y el código actualizado de src/city.js, src/traffic.js y src/places.js. No se ejecutó el navegador en esta verificación.

| Caso | Resultado | Medida |
|---|---|---|
| H1 · Muro de Corrientes | PASA | El punto (179,19, −12,60) se corrige a (179,19, −12,39). Al caminar desde z = −11,70 por siete segundos se llega al mismo límite. En 81.705 muestras de fachadas hubo 0 huecos de indexación, frente a 621 antes. |
| H2 · Edificios y sentidos | PASA | En las nueve rutas laterales actualizadas, 9.716 muestras de los ejes cada metro dieron cero interferencias con paredes a radio 0,92 m y cero sentidos opuestos detectados. |
| H3 · Esperas y parada de Corrientes | PASA para los dos problemas reportados | Los autos de Corrientes se detienen en x = −66, antes del cruce. No hay rutas laterales duplicadas en las paradas de 9 de Julio. Hay una limitación residual en autos que ya estaban en movimiento, detallada abajo. |
| H4 · Identificación del sentido | PASA | Las 12 unidades hacia z negativo usan las filas 0 a 11 del atlas NORTE. Las otras 12 usan 12 a 23, SUR. El atlas de 24 filas se usa para frente, costados y parte posterior. |
| Regresión de acceso y caminata | PASA | Las seis ubicaciones iniciales y sus proyecciones a calzada están libres de colisión con frentes. Desde x = −401, −402 y −403 en z = 5,74 se puede acceder caminando a Güerrín y llegar a z = 28,49. |

## Limitaciones residuales

En 120 s de simulación de plaza con dt = 0,05 y muestreo cada 0,5 s, el recuento de pares de centros separados menos de 1,65 m pasó de 550 a 4 con el generador de tránsito aislado inicializado en 1936. Con distribución inicialmente uniforme pasó de 566 a 3. Las cuatro muestras corresponden a autos de Corrientes y 9 de Julio ya en movimiento al inicio o al cambiar la fase. Una mejora sería dar prioridad a los vehículos que ya ocupan el cruce antes de habilitar el flujo transversal.

En el extremo oeste de Corrientes, en x entre −570 y −551, el centro de un carril queda hasta 0,42 m por fuera de la calzada calculada en 20 muestras, sin tocar edificios. Se puede ajustar el primer tramo de src/traffic.js 175 a los vértices reales de la avenida. Las demás rutas permanecen sobre alguna de las superficies de calzada según el ancho de los segmentos.
