# V5 · Revisión visual con Chrome

Pruebas locales del 12/12/2026 con Buenos Aires.html?qa, Playwright sin red, pantalla de 1120 × 630. No quedaron datos guardados en la demo. U1 se completó con la compilación de las 13:26:08. La captura del puesto en U2 y luego la carga de la página agotaron las esperas durante las corridas simultáneas. U2 y U3 se completaron en una instancia limpia con la compilación de las 13:28:55, sin errores de consola ni de JavaScript.

| ID | Resultado | Pasos y evidencia |
|---|---|---|
| U1 | PASA | M, botón 8, E, vista a ambos lados, W hasta el fondo y giro. En la línea 100 había 5 pasajeros. B a 9,7 m/s, aviso de parada, frenado hasta cero y E para bajar por atrás. [Recorrido](v5-ui-U1.jpg) y [registro](v5-ui-result.json). |
| U2 | PASA | 8, E dos veces, W, D, C, espacio, E, W hasta la puerta central y E. Se repitió en el 70 detenido en la estación norte. Se probaron dos salones con 5 y 10 pasajeros. Ambas unidades avanzaron, giraron y volvieron a velocidad cero. [Cabinas, exteriores y salidas](v5-ui-tercera-U2.jpg). |
| U3 | PASA | 5, E, C, aceleración a 7 km/h, freno y E en el Cronos. Fotografías oblicuas de los modelos 0, 1, 2, 27, 28 y 29, con trompas distintas. En 7 y 3, al acercarse a menos de 1 m el personaje sigue el giro, el contador de conversaciones sube de 0 a 1 y no hay huecos en el cuello. [Comparativa](v5-ui-tercera-U3.jpg) y [registro](v5-ui-tercera-result.json). |

## Señalización del andén en espejo

Severidad baja. U2, confirmado al salir de dos colectivos. Al dejar el puesto, avanzar hasta la puerta central y bajar con E, el cartel superior del andén se ve al revés y el techo tapa parte de las letras. El nombre debería leerse desde el andén o verse un dorso liso. [Salida de la línea 100](v5-ui-tercera-U2-a-salida.jpg) y [salida de la línea 70](v5-ui-tercera-U2-b-salida.jpg).

## Alcance

Para observar el segundo colectivo se avanzó la simulación hasta su detención en la estación y se ubicó al jugador junto a la puerta con demo.pose. Para comparar las seis trompas se exhibió cada modelo en el mismo lugar de la plaza, sólo en memoria. Se usaron giros de cámara y posiciones de QA para encuadrar personas y ventanas. No se evaluó el rendimiento ni se escucharon los diálogos completos.
