# Hallazgos · 12 de diciembre de 2026

La primera corrida se hizo sobre el HTML local, sin red ni base de datos. La evidencia inicial de UI está en qa-ui-result.json, qa-ui-edge-results.json y las capturas. La de geometría y tráfico en qa-logica.md. H1 a H5 corresponden a ese documento.

| ID | Prioridad | Pasos y problema reproducido | Cambio | Estado |
|---|---|---|---|---|
| H1 | Alta | Probar el muro en x=179,19 y z=−12,6. No detenía al jugador | Ordenar extremos antes de expandir los límites | PASA |
| H2 | Alta | Muestrear Libertad y Esmeralda. Había autos dentro de manzanas | Rutas por los vértices de OSM | PASA |
| H3 | Alta | Observar esperas de 9 de Julio. Dos rutas solapadas y parada en el cruce | Unificar los carriles y mover la línea de detención | PASA |
| H4 | Media | Leer carteles en ambos sentidos. Eran iguales | Identificar sentido norte o sur | PASA |
| H5 | Media | P, esperar 3 segundos y hacer clic en Manejar. Cambiaba la posición | Congelar los botones y dejar la indicación de pausa visible | PASA |
| H6 | Media | 2, E. Peatones atravesaban los escalones | Desviar ruta al borde de la plaza | PASA |
| H7 | Baja | Mirador. Secciones de baranda sueltas a la altura de la ventana | Continuar los tramos y rematar debajo del mirador | PASA |
| H8 | Media | Vista inicial tapada, tipografías espejadas y pared en el salón | Despejar el eje, corregir coordenadas de textura y uniones de locales | PASA en qa-inicio.jpg, qa-adentro.jpg y qa-guerrin.jpg |



## Verificación de cierre

| Flujo | Resultado | Evidencia |
| --- | --- | --- |
| F1 | PASA. Arranque en Chrome, movimiento, captura y liberación del mouse, ayuda y menús a 390 px | qa-listo.jpg, qa-ui-result.json, qa-ui-F1-mobile.jpg |
| F2 | PASA. Entrada, pedido, salida y retorno | qa-guerrin.jpg, qa-adentro.jpg y qa-ui-F2-order.jpg |
| F3 | PASA. Ascenso, cuatro vistas y descenso. H6 y H7 sin repetirse | qa-retest-ui-H6-stepsB.jpg, qa-retest-ui-H7-spiral.jpg, qa-retest-ui-H7-south.jpg, qa-vista.jpg |
| F4 | PASA. Manejo, freno, cámara, modelos, hora, lluvia, audio activo y pausa | qa-rearview.jpg, qa-ui-result.json, qa-retest-ui-ok-result.json |
| F5 | PASA en los casos probados. Se repitieron las pruebas de muros, sentidos, marcas de destino y espera en cruces | qa-logica-retest.md y transito.json |
| F6 | PASA en Chrome sobre Intel Iris Xe. El paquete local funcionó con la red desactivada | mediciones.json, qa-final-plaza.jpg, qa-final-luces.jpg, qa-final-volante.jpg |

H5 requirió una segunda corrección. Un clic sobre el botón deshabilitado podía llegar al lienzo y capturar el mouse. El lienzo ahora ignora esos eventos durante la pausa y comprueba la captura antes de solicitarla. La última corrida de pausa y reanudación no registró errores.

Se corrigió un fallo de compilación del material del Obelisco introducido durante el ajuste de color. El informe intermedio qa-retest-ui-final-result.json conserva la falla anterior. La corrida posterior qa-retest-ui-ok-result.json y la medición final no registraron errores de WebGL.

En el retest intermedio de H3 seguían apareciendo 4 pares cercanos en 120 segundos. Después se añadió prioridad al tránsito que ya está cruzando y se ajustó el tramo oeste de Corrientes. En la simulación de cierre con 444 vehículos en el mapa, se registraron 34 pasos de este a oeste o viceversa y 146 norte-sur o viceversa en la zona central. En los muestreos cada 0,5 segundos no se detectaron pares con centros a menos de 1,65 m en esa zona. El control de centros no garantiza que todos los bordes de las carrocerías se mantengan separados.

La medición de rendimiento usó Chrome automatizado con WebGL 2, Direct3D 11 y aceleración de la Intel Iris Xe a 1440 × 810. Se midieron 4,2 segundos por escenario ya cargado. El promedio fue de aproximadamente 60 FPS al atardecer, al manejar y de noche bajo la lluvia. El percentil 95 del tiempo entre cuadros quedó entre 16,8 y 16,9 ms. Estos valores no son una garantía para otros equipos o sesiones largas.

En qa/weather.mjs se verificó una respuesta real de Open-Meteo y luego una desconexión intencional. Se mostró el aviso de indisponibilidad y se mantuvo el modo local. El error de red provocado en este caso es esperado.

No se probó un celular físico, otros navegadores, reproducción auditiva por parlantes ni todas las posibles trayectorias y combinaciones de clima. El audio se comprobó por el estado del contexto de Web Audio. La simulación no valida la correspondencia fotográfica de cada local con el Buenos Aires actual.
