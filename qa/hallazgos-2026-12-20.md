# QA · Expansión a Constitución y Lanús

Modo completo en Chrome local. Los recorridos se probaron con WebGL y las salas de prueba usan el relay local.

| Flujo | Resultado | Evidencia |
|---|---|---|
| Corredor integrado | Pasa | `node qa/corredor.mjs`. Cruce al volante de Rivadavia, grafo vial conectado hasta Brasil, calles a ambos lados y límites comprobados. |
| Edificio de Evita y UADE | Pasa | `backups/corredor-qa/f2-hitos-vistas-final.jpg`. Llegada desde M, encuadre de día y de noche, avance por vereda y colisiones de fachadas. |
| Estación Constitución | Pasa | `backups/corredor-qa/f2-constitucion-anden-real.jpg`. Desde M y a pie por plaza, entrada principal, hall y andén. |
| Tres destinos y mapa de Lanús | Pasa | `backups/corredor-qa/lanus/qa-mapas.jpg`. Destinos, calles, mapa de escritorio y pantalla angosta de 412 px, vuelta al Obelisco y regreso. |
| Campaña y pasos de Lanús | Pasa | `node qa/lanus.mjs`. Oleada en Lanús y altura de ambos pasos. |
| Simulación y contrato local de salas | Pasa | `node qa/vidaExtra.mjs` y `node qa/contrato-salas.mjs`. |
| Cooperativo en los dos mapas ampliados | Pasa | `node qa/gestos-duo.mjs`. Dos clientes, sincronización de tránsito y compañero visible en Constitución, Carlos Casares y mapa de equipo. |

## Hallazgos corregidos

1. Una franja de relleno interceptaba la vista de la UADE. Se amplió la reserva del campus hasta la calzada de Lima. El destino en M quedó frente al acceso.
2. Un poste podía quedar sobre un carril del tramo sur. La colocación comprueba ahora el ancho de todas las calzadas adyacentes.
3. El empalme lateral de Rivadavia podía colisionar con un lote de borde. Se reservó el ancho del enlace y se retesteó el grid.
4. El acceso a Quindimil caía en una manzana. Se reubicó en una vereda libre. Un auto estacionado usaba un identificador de colectivo y podía interrumpir el render. Se corrigió el modelo asignado.
5. La expansión superaba el límite del paquete de tránsito. Los peatones se codifican en un byte cada uno y los recorridos largos conservan su rango. El ensayo de tránsito devolvió un paquete de 3980 caracteres, dentro del límite de 6000. La prueba de duración de rutas se actualizó para el nuevo trazado.
6. La precarga del selector de zombis intentaba precalentar un modelo inexistente cuando estaban seleccionadas las piñas. Se reprodujo en la compilación anterior y se resolvió antes de probar la campaña ampliada.

Los interiores de los hitos, salvo la estación, quedan fuera del alcance. El tren de Constitución es escenográfico. No se evaluó carga masiva de salas ni se probó en producción.
