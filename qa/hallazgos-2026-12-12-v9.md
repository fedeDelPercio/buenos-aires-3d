# Pruebas de la versión 9 · Buenos Aires 3D

Se probó el [sitio público](https://buenos-aires-3d-dun.vercel.app/), el servidor local y el HTML autónomo. El [perfil liviano](https://buenos-aires-3d-dun.vercel.app/?liviano) reduce la memoria dedicada a imágenes y sombras. 
   
El recorrido se hizo con Chrome, Playwright y dos contextos de navegador independientes. Las pruebas de reglas se ejecutaron además en Node. Las capturas están tomadas en el juego.

## Compartir la ciudad

1. Un jugador abre **N**, crea una sala, copia el enlace de invitación y cierra con **Esc**.
2. El segundo abre el mismo enlace desde otro contexto, elige su nombre y usa **Y** para escribir. Se comprueban el mensaje recibido, el movimiento a pie y la hora compartida.
3. El primero busca un taxi con **9**, entra con **E** y se detiene. El segundo usa **N → Ir con… → E**, se sienta atrás, viaja y baja al frenar.
4. Ambos vuelven a la plaza. Uno activa el festejo con **G → muchachos**. El otro agita la bandera y desactiva el festejo para los dos.
5. Con **8, E, E** el primero maneja el 100. El acompañante se sube y vuelve a pie al salir el conductor.
6. Se comprueba que los jugadores en espacios diferentes no se ven. Luego coinciden en McDonald’s y viajan en la línea B de Carlos Pellegrini a Uruguay.
7. Se interrumpe la conexión del segundo jugador, se vuelve a conectar y se verifica su identidad y posición. Al salir de la sala se retiran el avatar y el marcador.

El servidor de Vercel se probó con dos clientes WebSocket y solicitudes HTTP. En local se verificaron el límite de ocho clientes, el rechazo de un noveno, la salida y la reutilización del lugar. El ensayo de ocho usa mensajes de protocolo. Las pruebas con escena 3D completa se hicieron con dos jugadores en una misma computadora.

![Dos jugadores en la plaza](multi-amiga.jpg)
![Viaje de acompañante](multi-pasajero.jpg)
![Viaje en colectivo](multi-colectivo.jpg)
![Dos jugadores en el local](multi-mc.jpg)
![Festejo compartido](multi-mundial.jpg)

## Recorridos individuales

| Caso | Qué se comprobó |
|---|---|
| Festejo | Código incorrecto, penales, gol, papeles, fuegos, bandera y fin con el mismo código. |
| Taxi | Entrada, pasajera, recorrido, frenado, cobro y propina. Inicio de otra carrera, cancelación y salida. En Node se probó también el efecto de una colisión y la tarifa nocturna. |
| Línea B | Las cuatro conexiones entre estaciones vecinas, paso con escala y saldo insuficiente en Node. En la web, viajes hacia ambas cabeceras jugables, dos validaciones de SUBE y compra y consumo del alfajor en Florida. Saldo final de $27.700. |
| Locales | Once accesos. En Chrome se probaron McDonald’s, el kiosco, las entregas, los débitos, el consumo y las salidas. En El Nacional y Broadway se revisaron el telón, los artistas y la vista desde la platea. |
| Eventos | Dieciocho encuentros disponibles. La turista está desactivada y el vendedor de medias conserva su interacción. |

![Compra en la estación](subte-final-alfajor.jpg)
![Hamburguesa en mano](rev-final-local-burger.jpg)
![Compra de alfajor](rev-final-local-chocolate.jpg)
![Cobro del viaje](taxi-web-pago.jpg)
![El Nacional](rev-final-local-butaca.jpg)
![Broadway](rev-final-local-swing.jpg)

## Ajustes surgidos al probar

- Se separaron los números superpuestos del mapa, se ajustó el cartel de compra mientras hay un producto en la mano y se corrigieron rótulos del subte.
- Se reencuadró la cámara del pasajero para ver la calle entre los apoyacabezas. En el taxi el asiento delantero queda para los clientes del taxímetro.
- Se agregó historial de mensajes de la sesión y se separó el punto inicial de quien entra por invitación.
- Se agregaron referencias de posición de los vehículos y peatones enviadas por el anfitrión. Se comprobó que el segundo cliente las recibe, que se rechaza ocupar dos veces el mismo asiento y que el enlace de una sala no muestra jugadores de otra.
- Se forzó el cierre del canal WebSocket. El cliente pasó a HTTP y, tras simular la caída y el regreso de la red, recuperó el canal original con la misma identidad.
- Se amplió la tolerancia de la conexión ante pausas al cargar la ciudad. Los recorridos independientes se ejecutaron de a uno para no saturar la memoria del equipo.

La última ejecución pública de `qa/amigos-web.mjs --extras --liviano` y `qa/comercios-web.mjs` terminó con código 0 en ambos recorridos. Los errores de red durante el corte inducido eran esperados. Tras reconectar se verificó la vuelta a WebSocket, la recepción de posiciones y la salida de la sala.

## Alcance

El rendimiento varía con el equipo. Dos instancias 3D en la misma máquina de 8 GB provocaron pausas y caídas de cuadros durante la carga y algunos cambios de zona. Durante una compilación simultánea y dos clientes exigentes quedaron unos 150 MB libres y una sesión perdió la conexión. La prueba completa se repitió con ambas ventanas en perfil liviano y sin compilar mientras se jugaba. Una sola instancia alcanzó 53–60 FPS en el recorrido del subte a 864 × 486 después de cargar. No se verificó el rendimiento gráfico de ocho equipos a la vez ni una sesión de larga duración. Las físicas se calculan en cada navegador, de modo que puede haber pequeñas diferencias entre escenas.

Los locales y el subte son recreaciones jugables con recorridos y tiempos adaptados. Se incluyen tres estaciones de la línea B. El dinero, los precios y la tarifa funcionan dentro de la partida. Los espectáculos y los audios nuevos del Mundial y del subte son producciones para la demo.
