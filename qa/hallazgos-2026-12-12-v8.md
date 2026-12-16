# Manos en primera persona · Buenos Aires 3D

## Cómo probarlo

| Acción | Controles | Captura de Chrome |
| --- | --- | --- |
| Pedir una porción en Güerrín | 3, E para entrar y E para pedir | [Pago](rev-v8final-pizza-pago.jpg) · [Entrega](rev-v8final-pizza-agarra.jpg) · [Porción en mano](rev-v8final-pizza.jpg) |
| Comer | Clic, botón amarillo o Espacio | [Mordisco](rev-v8final-pizza-uso.jpg) · [Manos libres](rev-v8final-pizza-fin.jpg) |
| Pedir un cortado | J → Café al paso → F | [Entrega](rev-v8final-cafe-agarra.jpg) · [Cortado](rev-v8final-cafe.jpg) · [Vista vertical](rev-v8final-movil.jpg) |
| Tomar | Clic, botón amarillo o Espacio | [Primer sorbo](rev-v8final-cafe-uso.jpg) · [Manos libres](rev-v8final-cafe-fin.jpg) |
| Indicar dónde queda el Obelisco | J → ¿Dónde está el Obelisco? → F | [Señalar](rev-v8final-senala2.jpg) |
| Ayudar a empujar | J → ¿Nos das una mano? → F. Otra F para soltar | [Empuje](rev-v8final-empuja.jpg) |
| Manejar un auto | 5, E y C una vez adentro. A y D para doblar | [Volante](rev-v8final-auto.jpg) · [Giro](rev-v8final-dobla.jpg) · [Exterior](rev-v8final-exterior.jpg) |
| Manejar el 100 | 8, E para subir y otra E para conducir | [Cabina](rev-v8final-bondi.jpg) · [Giro](rev-v8final-busdobla.jpg) |

## Qué se corrigió al probar

- Se cerraron las muñecas del modelo y se ajustó el pulgar al vaso para que no se meta dentro del café.
- Se corrigió la etiqueta del botón para la pizza y se separó el clic de consumo del arrastre de cámara y la captura del puntero.
- Se reubicó el subtítulo del turista para que se vea el Obelisco y el indicador de progreso para dejar despejado el baúl.
- Se postergó el ajuste automático de resolución hasta el comienzo del siguiente fotograma para evitar un cuadro vacío después del renderizado.
- Se ajustó la prueba de sonido para distinguir las grabaciones de las bocinas aleatorias cuando arrancan a la vez.

## Comprobaciones reproducibles

Después de `npm run build`, ejecutá `npm run qa:v8` con Chrome y FFmpeg instalados. La prueba de gestos captura los pasos del pago y la entrega, mide el giro de ambas manos y emula un toque en una vista de 390 × 844. La prueba de estados incluye pausa, traslado antes de la entrega, caminata, arrastre, doble clic, puntero capturado, pedidos sucesivos y recuperación del vaso al bajar, señalar o soltar el auto. La de sonido comprueba los dos efectos y el silencio.

Para recorrer la versión publicada sin la consola de pruebas, usá `node qa/v8-web.mjs https://buenos-aires-3d-dun.vercel.app/`.

La compra es una animación con billetes ficticios. Se lleva un pedido a la vez. Las manos son modelos 3D animados para la vista del jugador. La prueba táctil es una emulación de Chrome de escritorio.
