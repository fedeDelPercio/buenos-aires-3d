# Retest V5 · 13:34:54

Chrome local, una instancia, Playwright sin red y HTML autónomo. Sin errores en [el registro](v5-ui-retest-result.json).

| Paso | Veredicto | Evidencia |
|---|---|---|
| H-1 · Dorso del cartel | PASA | Respaldo opaco sin letras en espejo en [Obelisco Sur](v5-ui-retest-U2-a-salida.jpg) y [Obelisco Norte](v5-ui-retest-U2-b-salida.jpg). |
| U2 · Subir, conducir, girar, cambiar de cámara, frenar, dejar el volante y salir por la puerta central | PASA | [Secuencia completa](v5-ui-retest-U2.jpg). Línea 100 con cinco pasajeros y 70 con diez. |
| U2 · Coherencia del tablero con el indicador de velocidad | FALLA | [Puesto del 100](v5-ui-retest-U2-a-cabina.jpg) y [del 70](v5-ui-retest-U2-b-cabina.jpg). |

## Agujas del tablero invertidas

Severidad media. Confirmado en dos líneas. Usar 8 y pulsar E dos veces, sin acelerar. El velocímetro debería estar en cero y el tacómetro en ralentí. El indicador de pantalla y el estado de simulación marcan cero, pero las agujas señalan cerca de 120 km/h y 3,5. Repetido en el 70 detenido en su parada natural. El segundo abordaje se preparó con la cámara de QA y se usó el teclado para conducir.
