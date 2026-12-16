# Buenos Aires 3D · Cuarta revisión

Pruebas del 12 de diciembre de 2026 en el HTML autónomo con Chrome local. [Plan](plan-2026-12-12-v4.md). Se usaron dos procesos aislados para UI y lógica. Las mediciones de velocidad de fotogramas se hacen por separado.

| Cobertura | Resultado inicial | Evidencia |
|---|---|---|
| U1 · Vidrieras de día y noche, acceso a Güerrín | Pasa | [Diez vistas y salón](v4-ui-U1.jpg) |
| U2 · Lluvia, cielo y parabrisas | Funciona el barrido, H-2 al mirar hacia arriba | [Cabina](v4-ui-U2.jpg) |
| U3 · Siluetas, entrada y cámaras | Funciona la entrada y salida, H-3 y observación H-4 | [Comparativa](v4-ui-U3.jpg) |
| L1 · Geometría y manejo | Pasa tras la corrección de H-1 | [Dimensiones en mm](v4-medidas.json) y [pruebas](v4-logica-autos.json) |
| L2 · Tránsito y colisiones | Pasa | [180 segundos simulados](v4-logica-flujo.json) |
| L3 · Clima, modelos y consola | Pasa | [Informe de lógica](v4-logica.md) |

## H-1 · El Etios no avanzaba en la ubicación inicial

Alta. Al tomar el vehículo en (28,27 m, 156 m) y mantener W 680 ms, se esperaba que rodara, pero un poste interceptaba el volumen. Se midió la zona con [la prueba del cordón](cordon.mjs), se desplazaron las tres posiciones y se extendió el asfalto de la dársena hasta cubrirlas. Se repitió el recorrido y el frenado de los tres con [la prueba de dimensiones](dimensiones.mjs). Pasan.

## H-2 · Discontinuidad del cielo

Baja. En la plaza, mirar al cielo con `demo.pose(9,1.72,-81,9,65,-45,15,0)` o lluvia 1. Una [línea diagonal](rev-v4-inicio-cielo.jpg) cortaba las nubes. Corregida la selección de resolución de la textura en la unión de la panorámica. [Despejado](rev-v4-prueba-cielo.jpg) y [lluvia](rev-v4-prueba-tormenta.jpg).

## H-3 · Patente trasera visible desde adentro

Baja. En `demo.pose(29.386,1.72,175.08,27.716,.91,175.5,16)` se alcanzaba a ver [el reverso de la patente](rev-v4-inicio-corolla.jpg) por la ventanilla. Se incorporaron una bandeja y un tabique. El reverso del paragolpes ya no muestra la patente. [Mismo ángulo](rev-v4-prueba-corolla.jpg).

## H-4 · Fotograma aislado sin escena en un cambio de cámara

Observación. En una captura del Corolla se ve el HUD sin escena al pasar a la vista interior. Al repetir la secuencia, la cabina estaba completa, sin errores de consola. Revisar al alternar C varias veces. En una ejecución concurrente se superaron los 30 s de espera para abrir el HTML, el siguiente intento terminó bien.

## Repetición y control

| Hallazgo | Veredicto | Comprobación |
|---|---|---|
| H-1 | Pasa | [Los tres arrancan, avanzan, frenan y salen de la dársena](v4-logica-retest.md). [Asfalto](v4-ui-retest-H1.jpg). |
| H-2 | Pasa | El cielo se ve continuo [con lluvia](v4-ui-retest-H2-cielo1.jpg) y [sin lluvia](v4-ui-retest-H2-cielo0.jpg). |
| H-3 | Pasa | [Ventanilla](v4-ui-retest-H3-puerta.jpg) y [patentes delanteras y traseras](v4-ui-retest-H3.jpg) de los tres modelos. |
| H-4 | No se reprodujo | [Diez cambios de cámara](v4-ui-retest-H4.jpg) y [registro sin errores de consola](v4-ui-retest-result.json). |

La [primera prueba de frenado](fisica.mjs) a veces elegía un instante en el que ningún conductor tenía 22 metros libres. Ahora espera hasta dos ciclos del semáforo sin alterar el espacio exigido ni el umbral de frenado. Se comprobó la detención y la posibilidad de subir con E. [Resultado](fisica.json).

Se verificó el mismo SHA-256 de mapa que al inicio. [Medición en Chrome](mediciones.json) con resolución adaptativa en una ventana de 1440 × 810. La [comparación de día](rev-comparativa-tres.jpg) y [con lluvia](rev-comparativa-noche.jpg) alinea los tres vehículos en una sesión de prueba temporal sobre la plaza. En la demo se encuentran en la dársena al sur del punto 5.


