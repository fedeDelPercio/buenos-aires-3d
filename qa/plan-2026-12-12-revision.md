# QA de la segunda versión · 12 de diciembre de 2026

Modo completo en la copia local independiente Buenos Aires.html?qa con Chrome, sin red, sin base ni cuentas. Archivos nuevos de esta sesión sin commit. Control previo SHA256 del mapa 03C40947…5861. Guardar evidencia en qa/ con prefijos rev-ui y rev-logica. No modificar la aplicación.

## R1 · UI · Acercarse, subir y manejar
1. Desde el inicio, F y V no hacen aparecer ni cambian vehículos. La ayuda muestra E y C.
2. Con 5 se llega a pie junto al Cronos. E abre la puerta. Sale el conductor y el jugador toma ese auto. Pausar a mitad de la transición, comprobar que se congela y continuar. Pulsar E seguido no duplica.
3. Avanzar, doblar y mirar las ruedas. Con C aparecen los instrumentos y el espejo, con R los limpiaparabrisas. E en movimiento no permite bajar. Frenar, usar E, verificar que el auto queda ahí. Volver a subir. Usar traslado durante el cambio y verificar que se libera el auto. Comprobar UI estrecha y errores.

## R2 · UI · Recorrida
1. Con M comprobar tres espacios verdes en Lavalle. Con 3 verificar la fila quieta, el ingreso y el pedido. Con 2 y E probar acceso y mirador. 
2. Revisar de cerca los autos y los peatones, la puerta y el tablero. Registrar problemas visuales de entidad.

## R3 · Código · Tránsito
1. En simulación de Chrome acercar jugador a pie al frente de un auto EN MARCHA, comprobar que se detenga sin atravesarlo, se pueda subir con E, el móvil deje su ruta y no se duplique.
2. Probar automóvil de jugador frente a tráfico de frente y de costado incluyendo colectivo. Verificar que ambos sentidos de movimiento respeten volúmenes y se pueda retroceder.
3. Contacto del auto del jugador con caminante y peatón en espera. Esperar frenado, caída, recuperación y cero penetración. Verificar que el NPC en espera siga en reposo.
4. Probar ambas paredes laterales de los locales de Lavalle, x = -240 y -255.5 entre z = -125.5 y -127.7. Colisión a pie y verificar que el ingreso real de Güerrín no quede bloqueado. Revisar estados extremos y reportar hallazgos reproducibles.

## R4 · Principal · Rendimiento y capturas
1. Recorrer con HTML sin conexión y registrar cuadros por segundo, consola y evidencia visual de día y noche.
2. Validar el tráfico durante 120 s, revisitar las cuatro capturas del usuario, comprobar rotación y caídas, revisar el empaquetado final.
