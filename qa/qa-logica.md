# F5 · Revisión del 12 de diciembre de 2026

Modo completo local. Inspección por código y ejecución aislada en Node, sin navegador. Se usaron public/mapa.json y las funciones de src/city.js y src/traffic.js. Se omitió el dibujo. Las cantidades se refieren a la primera versión examinada.

| Verificación | Estado | Evidencia |
|---|---|---|
| Geometría y puntos de interés | PASA | 15.906 volúmenes. Güerrín en (−402,55, 15,17). McDonald’s en (78,26, 16,79). Las seis ubicaciones iniciales y sus proyecciones sobre la calle para manejar quedan libres de paredes. |
| Pasillo de Güerrín | PASA | Desde (−402, 5,74), simular siete segundos a 3,25 m/s con radio 0,31 permite llegar a z = 28,49. También desde x = −401 y −403. |
| Colisiones de fachadas | FALLA | H1. |
| Rutas secundarias y sentidos | FALLA | H2. |
| Fases de semáforos | PASA | src/engine.js 153–155 y src/traffic.js 188. Ciclo de 24 s, cada dirección tiene verde 9,6 s. |
| Distancia entre vehículos y ubicación de detenciones | FALLA | H3. |
| Metrobús | PASA | 24 unidades, 12 líneas. Las dos trayectorias siguen el mapa a intervalos de un metro y no chocan contra las plataformas de estaciones. Distancia lateral mínima al eje de una plataforma de seis metros de ancho, 5,36 m. |
| Destinos según sentido | FALLA | H4. |
| Hora, lluvia y pausa | FALLA | src/game.js 231–239 avanza 0,014 h/s, con lluvia en 69 de cada 187 s del modo variable. Borde de pausa en H5. |
| Compatibilidad con dispositivos reales, rendimiento y cámara | NO PROBADO | Cubierto por otros responsables de F1–F4 y F6. |

## H1 · Alta · Una pared se puede atravesar

En src/city.js 9–10 se calcula el margen antes de ordenar los extremos de cada barrera. Si el segmento va de mayor a menor, desaparece de las celdas vecinas. En el frente de la parcela 05-071-030A entre (188,19, −12,70) y (178,13, −12,70), la llamada a collide(179.19,-12.6,.31) deja las coordenadas intactas. Desde (179,19, −11,70) al caminar hacia z negativo a 3,25 m/s durante siete segundos se termina en (179,00, −17,59), dentro del edificio. Se esperaba no cruzar z = −12,39. Confirmado con punto y trayectoria.

## H2 · Alta · Vehículos fuera de calle

Las rectas de src/traffic.js 167–168 omiten giros y sentidos reales. Al muestrear las rutas cada metro y evaluar collide con radio 0,92 contra fachadas se detectaron 336 muestras con interferencia en Esmeralda y 70 en Libertad. En Libertad, la posición (−191,91, 510) está 11 m fuera del borde de la calzada. Una comparación entre la dirección y el vector de calle cada 5 m encontró recorridos en contra de los sentidos de Suipacha, Tucumán, Viamonte, Sarmiento, Perón y Bartolomé Mitre. Se esperaba que las rutas siguieran el trazado vial. Confirmado en datos y geometría.

## H3 · Alta · Vehículos superpuestos

Las calles laterales y los carriles exteriores confluyen sin coordinarse. Las detenciones en (−52, −19) y (−53, −19) quedan más cerca que el ancho de un auto. Situación análoga en (56, 19) y (57, 19). Se ejecutó moveTraffic con dt = 0,05 s durante 120 s con jugador en (9, −81), fase inicial 4 y generador inicializado en 1936 para la simulación aislada de transporte. Al tomar una muestra cada medio segundo se registraron 550 pares con distancia entre centros inferior a 1,65 m en la plaza, 520 entre rutas laterales y exteriores. Con distribución inicial uniforme se registraron 566. Corrientes además detiene a los autos en x = 49, en medio del cruce. Evidencia en src/traffic.js 111, 157–162 y 189–196. Confirmado.

## H4 · Media · Ambos sentidos anuncian el mismo destino

En src/traffic.js 6, 92–93, 115, 147–149 y 163–165 se crean dos trayectos opuestos y ambos usan los mismos doce carteles. Por ejemplo, ambos coches de la línea 9 muestran Retiro. Se espera que los destinos varíen según sentido. Confirmado por las dos listas de vehículos y la selección de texturas.

## H5 · Media · La pausa permite acciones por botón

En src/game.js 192–195 las teclas F y E se ignoran al pausar, pero en 208–209 los clics llaman incondicionalmente a drive o interact. El aviso de pausa desaparece a los 2,6 segundos en src/ui.js 100–103 y puede parecer que los controles se bloquearon. Se espera que la pausa sea visible mientras dure y que las acciones de teclado y ratón se comporten igual. Probable por inspección.
