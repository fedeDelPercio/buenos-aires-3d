# Pruebas de la ciudad · revisión 7

[Plan](plan-2026-12-12-v7.md) · [Detalle de interfaz](qa-v7-ui.md) · [Detalle de lógica](qa-v7-code.md)

## Hallazgos corregidos y verificados

- H1. Ayuda al auto. Tras finalizar un empuje la segunda visita llamaba a un número en lugar del método de inicio. Se separó la distancia de arranque del método. Se verificó el avance porcentual y la cancelación.
- H2. Taxi. Una llegada en el carril ponía el observador dentro de un coche. Se reubicó el punto y se comprueba la distancia a los vehículos. Ver rev-v7b-taxi y rev-v7c-taxi. El café ya aparece separado del banco y se puede pedir desde la llegada.
- H3. Los avisos y los subtítulos se superponían. Se separaron verticalmente.
- H4. Al participar desde un costado el jugador quedaba lejos del coche. Ahora se acerca al centro del baúl y acompaña el avance.
- H5. Al repartidor oculto le quedaba una colisión y el paseo de perros carecía de contactos. Se filtran los ausentes y se definen cinco obstáculos que siguen a los perros.
- H6. Superposición de la bocina, el movimiento de la boca y demora en cargar la primera frase. Se verificaron el inicio en frío con una demora simulada de 9 segundos y el cambio de locutor.
- H7. Al probar el turista se detenía el mundo por la importación ausente de la función de la lente. Se corrigió el import y se completaron las 19 visitas.
- H8. Una respuesta rápida al limpiavidrios podía hacer que ofreciera lavar el vidrio después de terminar. El pedido, su aceptación y el cierre se registran por separado. Se probaron cinco interacciones anticipadas en [peatonal.mjs](peatonal.mjs).
- H9. La animación de salida se solapaba con el modelo sentado. La transición ahora dibuja un solo cuerpo y conserva el asiento vacío hasta la siguiente entrada. En [tres ciclos del mismo auto](v7-bajar.json) salió un solo conductor. A la tercera bajada estaba a más de 16 m. El trapito necesita una maniobra real de estacionamiento después de recorrer más de 9 m, en el tramo comercial de Corrientes.
- H10. Se retiraron las placas con nombres sobre la calzada. [Vista nocturna](rev-v7g-pellegrini.jpg). Permanecen la orientación del minimapa y la ubicación del jugador.
- H11. La selección por proximidad prefería a veces al Peugeot que estaba al costado. Se prioriza la carrocería apuntada con la cámara dentro del alcance de entrada. Se probó un Focus blanco frente al jugador con el 208 más cerca. [Aviso correcto](rev-v7g-focus-alerta.jpg) · [Frente](rev-v7g-focus-frente.jpg) · [Perfil](rev-v7g-focus-lado.jpg) · [Noche](rev-v7g-focus-noche.jpg).
- H12. Una fachada de pisos altos se repetía hasta el piso del patio. Se separó el primer nivel y se taparon juntas en los encuentros de los muros. Se probaron cuatro iteraciones y luego un filtro de sombras con interpolación de las muestras. [Base](pb-base-cierre.jpg) · [Cierre](pb-pcf-cierre.jpg) · [Detalle](pb-pcf-cerca.jpg) · [Patio](pb-pcf-patio.jpg). Los recorridos de 200 pasos en ambos sentidos se detienen en x = −127,03 y −105,83, con z = 49. [Güerrín](pb-pcf-guerrin.jpg) y [McDonald’s](pb-pcf-mcd.jpg) conservan sus frentes.
- H13. Al abrir el menú de nuevo tras elegir una opción inferior se conservaba el desplazamiento. Ahora vuelve al título y se puede cerrar con el teclado. [Pantalla de 390 × 844](rev-v7g-movil-menu.jpg).
- H14. El pasajero que perdía el colectivo podía arrancar fuera de la parada. El inicio queda en el andén y el movimiento sigue el recorrido de la línea. Se verificaron cinco inicios.
- H15. Al acercarse, las ventanillas de los dos vehículos especiales mostraban porciones de chapa. Ahora la malla de la cabina está abierta, con cristales transparentes, tablero, asientos y conductor. Se ajustó el punto de observación al llegar con J para evitar postes de luz.

## Revisión integrada en Chrome

Se probaron las **19 visitas** mediante el menú y se inspeccionaron las capturas. Para repetir las pruebas usá `npm run build` y después `npm run qa:v7`. El modo de prueba autónomo se abre con `?qa`. Las cifras de movimiento y el registro de inicios de Web Audio están en [v7-vida.json](v7-vida.json).

| Flujo | Resultado y evidencia |
|---|---|
| Mirador | Se corrigió la iluminación de las caras interiores. [19:17, avenida](rev-v7g-torre0.jpg) · [14:00](rev-v7g-torre1.jpg) · [22:00](rev-v7g-torre2.jpg) · [19:17, lateral](rev-v7g-torre3.jpg). |
| Entrevistas | [Julio](rev-v7g-julio.jpg) y [el inspector](rev-v7g-parada.jpg) con notero y cámara. Se verificaron las dos pistas, el disparo por proximidad, la salida, el reinicio y el cambio de locutor. [Grabaciones](v6-recorrido.json). |
| Llegadas y pedidos | Se comprobó la respuesta a F del [trapito](rev-v7g-trapito.jpg), [limpiavidrios](rev-v7g-limpia.jpg), [vendedor de medias](rev-v7g-medias.jpg), [turista](rev-v7g-turista.jpg) y [café](rev-v7g-cafe.jpg). |
| En la calle | Se revisaron la reacción del [taxista](rev-v7g-taxi.jpg), el [pasajero](rev-v7g-bondi.jpg), la espera y reanudación del [cruce](rev-v7g-cruce.jpg), el arribo de la [moto](rev-v7g-moto.jpg) y el grupo de la [foto de quince](rev-v7g-foto.jpg). |
| Emergencia y música | El [SAME](rev-v7g-same.jpg) tiene prioridad y balizas alternantes. El [Fiat 147](rev-v7g-fiat.jpg) se mueve al ritmo de la pista, con corrección de la posición de reproducción por el efecto Doppler. Se comprobó que la carrocería oscila mientras las ruedas siguen el asfalto. |
| Animaciones | Se midieron las tres trayectorias de los [malabares](rev-v7g-malabares.jpg), los cinco contactos de los [perros](rev-v7g-perros.jpg), los tres turnos de la [discusión](rev-v7g-pelea.jpg) y la reproducción de guitarra y propina del [músico](rev-v7g-musico.jpg). Las voces de ficción son sintéticas. |
| Arranque | Se probaron [ayuda](rev-v7g-ayuda.jpg), interrupción, repetición y espera sin intervención. Con ayuda arrancó tras algo más de 3,14 m, sin ayuda después de unos 25 s. |
| Tránsito | Durante 120 s simulados se tomaron muestras cada 0,5 s en el área central. [Registro](transito.json) con 452 vehículos, 23 rutas y cero superposiciones detectadas en la zona evaluada. Se comprobó también el frenado, caída y recuperación en `qa/fisica.mjs`. |

Las capturas muestran instantes de una simulación con tráfico y apariciones variables. La prueba móvil usó una ventana reducida en Chrome de escritorio. Los modelos son interpretaciones y la prueba de audio no cubre auriculares ni parlantes físicos.

## Rendimiento y repetición

Se midió la demo autónoma en Chrome de escritorio con Intel Iris Xe, a 1440 × 810 y resolución interna automática. En los tramos más exigentes el motor bajó la escala a 0,59. Son muestras de 4,2 segundos por vista. El tránsito y el entorno de ejecución varían entre recorridos.

- La [primera medición](mediciones-v7-inicial.json) dio 26 FPS al volante del colectivo con lluvia. Se ajustó la selección de geometría visible en los espejos y la frecuencia del reflejo en el asfalto. Las personas del salón se dibujan si entran en el campo de visión del conductor. [Lado](rev-v6-mouse-lado.jpg) · [Diagonal](rev-v6-mouse-diagonal.jpg) · [Fondo](rev-v6-mouse-atras.jpg).
- En la [última medición general](mediciones.json), las ocho vistas promediaron entre 32,3 y 47,4 FPS cada una. La conducción del colectivo con lluvia dio 37,7 FPS. En una [corrida aparte](v7-rendimiento.json) con 57 visitas y el colectivo en marcha de noche y con lluvia, el promedio fue 33,9 FPS y el cuadro más largo duró 133 ms. Al sentarse al volante se midieron 29,7 FPS y un cuadro de 217 ms. [Comparación anterior](v7-rendimiento-inicial.json).
- Al volver a la plaza luego de cada vuelta por las 19 escenas, quedaron 394 actores, 452 vehículos y 34 texturas. La geometría registrada por WebGL subió de 1050 a 1067 durante las tres vueltas. Se cargan recursos cuando entran en cámara. Estos recuentos no demuestran estabilidad de memoria en sesiones largas. También se validó que **P** congele y reactive la simulación.
- Para repetir las mediciones, ejecutá `node qa/perf.mjs` y luego `node qa/v7-rendimiento.mjs`, sin otras ventanas de prueba compitiendo por la GPU.

## Web pública

Se abrió [Buenos Aires 3D](https://buenos-aires-3d-dun.vercel.app/) en un perfil nuevo de Chrome tras publicar. La primera comprobación del audio excedió los 6 segundos de espera. Se amplió el margen de la prueba, se agregó diagnóstico y se adelantó la descarga de los tres MP3 con prioridad baja.

La prueba posterior a la última publicación terminó con 33 respuestas HTTP sin fallos y sin errores de ejecución. Chrome avisó que los MP3 se descargaron antes de poder reproducirse. Cada archivo se descargó una vez y se verificó byte por byte. El inicio sin caché demoró 40,8 segundos en esa corrida. La partida comienza tras descargar los recursos y preparar WebGL. El enlace no requiere una cuenta. [Informe de red](v7-web.json).

Se probaron el embarque en la línea 100, manejo, frenado y regreso al salón. También se verificaron las 19 opciones del menú, las dos entrevistas, el empuje y la propina. [Plaza](rev-v7web-plaza.jpg) · [Interior](rev-v7web-fondo.jpg) · [Julio](rev-v7web-julio.jpg) · [Inspector](rev-v7web-parada.jpg) · [Empuje](rev-v7web-empuje.jpg) · [Músico](rev-v7web-musico.jpg).

