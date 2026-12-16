# Pruebas R1 y R2 · 12 de diciembre de 2026

Chrome aislado sin conexión, archivo Buenos Aires.html?qa. Se hicieron dos corridas. La de escritorio usó 1152 × 648 px. La otra emuló pantalla táctil de 390 × 844 px. No hubo errores de ejecución, de consola ni de carga de recursos. Las mediciones completas están en rev-ui-result.json y rev-ui-touch-result.json.

| Prueba | Resultado | Evidencia |
|---|---|---|
| R1.1 F y V | PASA | Se mantuvieron 449 vehículos, sin conducción activa. La ayuda especifica E y C. Ver rev-ui-help.jpg |
| R1.2 Entrada en un auto ocupado, pausa y doble E | PASA | El mismo objeto pasó de ocupado a conducido, salió un conductor y el tiempo de la transición se congeló en 0,5665 s. Ver rev-ui-door.jpg y rev-ui-exitDriver.jpg |
| R1.3 Acelerar, girar y frenar | PASA | El giro de las ruedas avanzó de 0 a 20,93 rad. El rumbo cambió de 3,13 a 2,84 rad. Intentar bajar en movimiento dio el aviso de freno. Ver rev-ui-accel.jpg, rev-ui-noExit.jpg y rev-ui-brake.jpg |
| R1.3 Cabina y clima | PASA con detalle visual | C activa instrumentos y retrovisor central. R activa barrido visible en rev-ui-wiper.jpg y rev-ui-wiperB.jpg |
| R1.3 Estacionar, volver a subir, traslado a mitad de transición | PASA | En x=29,3078 y z=142,4411 quedó el mismo auto y se volvió a tomar. Trasladar al jugador durante el descenso y durante el ingreso dejó cero autos en transición. Ver rev-ui-parked.jpg y ambos JSON |
| R1.3 Controles táctiles | FALLA parcial | Se puede entrar al vehículo y bajar. No hay botón de cámara en modo táctil. Ver rev-ui-touch-drive.jpg |
| R2.1 Lavalle | PASA | Tres áreas verdes en rev-ui-map.jpg y parque en rev-ui-park.jpg |
| R2.1 Güerrín y mirador | PASA | Coordenadas de la fila constantes, pedido confirmado y mirador con cámara a 61,76 m. Ver rev-ui-queue.jpg, rev-ui-order.jpg y rev-ui-top.jpg |
| R2.2 Inspección visual | PASA con detalles | Se inspeccionaron carrocería, puerta, pasajeros, caminantes, mostrador y tablero. Ver rev-ui-profile.jpg, rev-ui-front.jpg, rev-ui-door.jpg, rev-ui-nearPeople.jpg y rev-ui-dash.jpg |

## Hallazgos

1. Media, confirmado en pantalla táctil emulada. Al entrar al destino 5 y subir tocando E, no hay control para cambiar de cámara. La tecla C funciona con teclado emulado. En vertical el retrovisor queda cortado a la derecha, como muestra rev-ui-touch-dash.jpg.
2. Baja, probable. Tras acelerar y soltar W en cabina, el tablero indicó 16 km/h y el indicador de interfaz 17 km/h en un fotograma. Coinciden al parar. Ver rev-ui-dash.jpg. El espejo lateral izquierdo permanece gris, el central refleja la escena.
3. Mejora. Tras salir del Cronos en tráfico detenido, la selección automática ofreció un Focus aunque la cámara apunta al Cronos. El auto ofrecido depende de la distancia y no de hacia dónde mira el jugador. Ver rev-ui-touch-exit.jpg.

No se probó un teléfono físico. Los scripts de estas pruebas son rev-ui.mjs y rev-ui-touch.mjs. Se puede pasar un argumento de sufijo para generar evidencia nueva sin sustituir la anterior.
