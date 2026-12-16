# Resultados de Buenos Aires 3D · revisión 5

Pruebas locales con Playwright y Chrome 158 en Windows, HTML autónomo sin acceso a la red. [Plan](plan-2026-12-12-v5.md). [Evidencias de UI](v5-ui-informe.md). [Evidencias de lógica](v5-logica.md).

| Flujo | Resultado | Evidencia |
|---|---|---|
| U1 | PASA. Subida, recorrido en movimiento, timbre y puerta trasera. | [Secuencia](v5-ui-U1.jpg) |
| U2 | PASA con H-1 visual. Conducción y salida desde los dos andenes, líneas 100 y 70. | [Secuencia](v5-ui-tercera-U2.jpg) |
| U3 | PASA. Inspección de los seis vehículos y los dos encuentros. | [Imágenes](v5-ui-tercera-U3.jpg) |
| L1 | PASA. 24 colectivos y 4 a 19 pasajeros. Cambio de control, descenso y freno al límite del mapa. | [Registro](v5-logica-colectivo.json) |
| L2 | PASA. 180 segundos en condiciones normales y 180 con una unidad estacionada sin solapamientos superiores a un milímetro en los pares muestreados. | [Registro](v5-logica-flujo.json) |
| L3 | PASA. Ganancia nula en seco, lluvia audible al activarla, 24,46 y 18,34 segundos de audio decodificado. | [Registro](v5-logica-sonido.json) |

## H-1 · Baja · Reverso del cartel de Metrobús

Reproducido al manejar el 100 y el 70. Frenar, dejar el volante con E y salir por la puerta del medio mirando al andén. El cartel exterior se veía en espejo a través del alero. Se esperaba ver un respaldo opaco. [Andén sur](v5-ui-tercera-U2-a-salida.jpg) y [norte](v5-ui-tercera-U2-b-salida.jpg). Se agregó un soporte opaco que cubre el dorso en las cuatro marquesinas. Se igualó además la altura de la cámara en las cuatro plataformas. Retest PASA en [andén sur](v5-ui-retest-U2-a-salida.jpg) y [andén norte](v5-ui-retest-U2-b-salida.jpg), con aceleración, frenado y descenso correctos.

## H-2 · Media · Instrumentos del colectivo invertidos

Reproducido con 8, E, E y el vehículo detenido. El velocímetro físico apuntaba a 120 y el tacómetro superaba 3.000 rpm, aunque el HUD indicaba correctamente cero. [Evidencia](v5-ui-retest-U2-a-cabina.jpg). Se invirtió el sentido angular local para que la aguja izquierda muestre el régimen de ralentí y la derecha parta de cero y acompañe al HUD en movimiento. Retest PASA. [Detenido](v5-ui-H2-detenido.jpg), [a 20 km/h](v5-ui-H2-avance.jpg) y [frenado](v5-ui-H2-frenado.jpg). El tacómetro volvió a ralentí. [Registro](v5-ui-H2-result.json).

## Observaciones de la corrida

Las aperturas simultáneas de varias instancias de Chrome excedieron los límites de tiempo de Playwright. Se repitieron en instancias aisladas y se midió rendimiento por separado. La compilación se actualizó durante la primera ronda de QA, ver el detalle de versiones en los informes de cada eje. Las pruebas de voz verifican el grafo de Web Audio y las duraciones. No validan fidelidad vocal ni el volumen físico de los parlantes. No se usó un celular físico.

## Compilación final y rendimiento

Se completaron `npm run build`, `npm run qa:v5` y `npm run qa`. Después del ajuste de variedad de pasajeros se repitieron el recorrido del colectivo y el muestreo de rendimiento en el HTML final. La prueba verificó que no se asignaran dos ocupantes a un asiento y que se agotaran los 15 modelos antes de repetir uno. Se escucharon además los dos archivos de diálogo completos. El mapa conserva la huella inicial.

[Mediciones](mediciones.json) en Chrome a 1440 × 810 con Intel Iris Xe y resolución interna adaptable. Promedios de muestras de 4,2 segundos. En el colectivo la escala lineal de renderizado fue del 75,5 % al 82,5 %. Las cifras corresponden a esta máquina.

| Escena | FPS medios |
|---|---:|
| Pasajero con lluvia | 46,1 |
| Chofer con lluvia | 48,5 |
| Chofer de día | 56,2 |
| Colectivo desde afuera | 56,6 |

Sin errores JS o WebGL en las mediciones. No quedaron hallazgos abiertos en los flujos probados. Las pruebas no validan cada esquina ni todos los estados de la simulación.

SHA-256 de Buenos Aires.html `2F65D5479FE66E15C350023813DC434AFC33F7EF8482CE630E91E37EDC16F75B`.
