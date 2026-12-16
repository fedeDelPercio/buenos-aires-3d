# V4 · Revisión visual

12/12/2026, Chrome local aislado, sin red, Buenos Aires.html?qa de las 11:37. Pantalla de 1152 × 648. No se crearon datos persistentes. Dos ejecuciones sin errores de JavaScript ni de consola. [Registro principal](v4-ui-result.json) y [segunda pasada](v4-ui-extra-result.json).

| Prueba | Estado | Evidencia |
|---|---|---|
| U1 · Vidrieras y carteles de Farmacity, Broadway, Apolo, Los Inmortales y McDonald's a las 15 y a las 22 | PASA | [Diez vistas y entrada a Güerrín](v4-ui-U1.jpg). Sin huecos ni carteles sueltos en estas tomas. |
| U1 · 3, avanzar con W hasta Güerrín | PASA | [Salón](v4-ui-U1-salon.jpg). Se puede pedir una porción. |
| U2 · R, cielo y caminata | PASA la lluvia. FALLA la continuidad del cielo | [Avenida en movimiento](v4-ui-U2.jpg) y hallazgo A. |
| U2 · 5, E, C, comparar tres momentos y R | PASA | [Barrido](v4-ui-U2-lluviaB.jpg) y [despejado](v4-ui-U2-despejado.jpg). Las escobillas despejan el cristal sin gotas en los instrumentos. |
| U3 · Punto 5, acercamiento con demo.pose, perfiles y frentes | PASA la distinción de siluetas. FALLA el interior visto por el lateral del Corolla | [Modelos](v4-ui-U3.jpg) y hallazgo B. |
| U3 · E, C, tablero y E de Etios, Corolla y Renegade | PASA | Aparecen modelo y marca correctos en [Etios](v4-ui-U3-27cabina.jpg), [Corolla](v4-ui-extra-U3-cabina.jpg) y [Renegade](v4-ui-U3-29cabina.jpg). Los tres permiten bajar. |

## A · Línea diagonal en el cielo

Severidad baja, confirmada. Mirar hacia arriba desde la plaza con `demo.pose(9,1.72,-81,9,65,-45,15,0)`. Repetir cambiando el último argumento por 1. En lugar de un cielo continuo se ve una línea punteada que cruza las nubes desde la izquierda hasta la parte superior central. [Despejado](v4-ui-extra-U2-cielo0.jpg) y [lluvia](v4-ui-extra-U2-cielo1.jpg).

## B · Patente visible desde dentro del Corolla

Severidad baja, confirmada. Con `demo.pose(29.386,1.72,175.08,27.716,.91,175.5,16)`, mirar la ventanilla trasera derecha. La carrocería debería ocultar la placa exterior. La patente se lee invertida a través de la ventanilla. [Primera captura](v4-ui-U3-28puerta.jpg) y [repetición](v4-ui-extra-U3-puerta.jpg).

## Observación adicional

Al pasar a la cámara del Corolla quedó [una toma negra con la interfaz visible](v4-ui-U3-28cabina.jpg). No se reprodujo al repetir dos capturas a 470 y 650 ms. [Segunda toma](v4-ui-extra-U3-cabinaB.jpg). No se registraron bloqueos. La medición de rendimiento y L1–L3 quedan fuera de este informe.
