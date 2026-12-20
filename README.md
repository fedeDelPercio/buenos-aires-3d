# BAGAME · Buenos Aires en mundo abierto

**[Jugar en el navegador](https://buenos-aires-3d-dun.vercel.app/)** · **[Ver el tráiler](https://buenos-aires-3d-dun.vercel.app/trailer)** · [Cómo se grabó](trailer/README.md)

Para equipos con poca memoria usá la [versión liviana](https://buenos-aires-3d-dun.vercel.app/?liviano). Reduce la resolución de las texturas y sombras, acorta la distancia de detalle de las fachadas desde la calle y desactiva el antialiasing. Se conecta a las mismas salas y conserva la opción al copiar la invitación.

Para jugar sin conexión, generá `BAGAME.html` con `npm run build` y abrilo con Chrome o Edge. Para modificar el juego seguí la [guía de colaboración](CONTRIBUTING.md). Contiene el motor, el mapa, las imágenes y el audio. Funciona sin servidor ni instalación. Necesita WebGL 2 con aceleración gráfica. El audio se habilita al interactuar con la escena.

![Plaza de la República al atardecer](qa/qa-final-plaza.jpg)

## Corredor hasta Constitución

Desde el Obelisco, seguí la 9 de Julio hacia el sur. El corredor incorpora el trazado de las calles y calles laterales a ambos lados de la avenida. Los frentes genéricos permiten recorrer el barrio mientras se completan sus edificios particulares.

En **M → Barrios** podés viajar al **Edificio de Evita**, **UADE** o **Plaza Constitución**. Desde la plaza, cruzá Brasil, caminá por el hall y subí la rampa al **Andén 4**. En la puerta abierta del Roca, usá **E** para subir y **E** para bajar al llegar. El viaje es de unos cinco segundos, con salida y llegada representadas a escala de juego. Para la vuelta, en Lanús buscá la escalera del andén oeste junto al acceso de la estación. El [trazado y las referencias de arquitectura](datos/corredor.md) documentan qué partes fueron adaptadas.

## Estación Lanús

**Z** abre el selector de zombis. La campaña empieza en Capital Federal. Al ganar la quinta oleada, elegí **Continuar en Lanús**. En cooperativo el anfitrión inicia la segunda etapa para el grupo. El progreso se guarda en cada navegador. Si querés ir directamente, elegí **Estación Lanús** desde el selector. La partida libre deja intacto el progreso de la campaña.

En paseo libre, **M → Viajar a Lanús** abre el distrito ampliado. Elegí **Av. 25 de Mayo** para recorrerla hacia **Carlos Casares** o andá al norte por Yrigoyen hasta **Manuel Quindimil**. Los tres también figuran como destinos. El relieve fino y las fachadas fuera de los puntos principales son aproximados. [Datos de Lanús](datos/lanus.md).

Desde el mapa encontrás Las Palmas, los dos McDonald’s, Burger King, Baum, Patagonia, Big Pons, OMI, La Panera Rosa, Vea, la Municipalidad, El Patio Lanusita y Dolce Vita. Entrá con **E** a Las Palmas o a cualquiera de los McDonald’s. Acercate a la caja, comprá con **E** y comé con clic o **Espacio**. Los interiores son recreaciones. [Ubicaciones y referencias](datos/lanus-comercios.md).

En **J** elegí **¡Aguante Lanú!** o **Por quince pesos** para escuchar los recortes de los hinchas. El episodio de River o Boca muestra el diálogo completo como texto y reproduce el grito final. [Audio de Aguante Lanú](https://www.myinstants.com/en/instant/aguante-lanuuu-91674/) · [Audio de Alto Guiso](https://www.myinstants.com/en/instant/alto-guiso-44913/).

En Lanús circulan los colectivos **33, 37, 45, 51 y 79**. Se pueden abordar y manejar. En las bocacalles del Paseo 9 de Julio vas a ver autos y cuidacoches, y el tramo peatonal queda libre para caminar. [Líneas, colores y trazado](datos/colectivos-lanus.md).

En el paseo podés usar **M → Viajar a Lanús** y **M → Volver al Obelisco**. Hay siete puntos de traslado locales. El paso bajo nivel y la escalera del puente conectan los dos lados de las vías. Los trenes del Roca son escenográficos. Consultá [referencias, alcance y atribución de mapas](datos/lanus.md).

## Buenos Aires infectada

[Abrí el selector de zombis](https://buenos-aires-3d-dun.vercel.app/?zombis) o apretá **Z** desde el paseo. Elegí la dificultad y empezá en el jardín de la Plaza de la República. Podés recorrer todas las calles sin límite de tiempo ni penalización por alejarte del Obelisco. **M → Barrios** te lleva a cada zona nueva y conserva la partida. Si viajás desde un auto lo dejás estacionado en el lugar de origen. Con **Tab** cambiás el equipo a pie y con **Q** volvés al paseo.

**Autos en modo zombis**. Hay dos autos vacíos a los costados del jardín BA. También podés tomar uno estacionado o acercarte a uno del tránsito para que frene. **E** para subir o bajar con el vehículo detenido, **WASD** para manejar, **Espacio** para frenar y **C** para alternar entre cabina y cámara exterior. Acercate al auto de un compañero detenido y usá **E** para viajar juntos, hasta cuatro personas por auto.

A partir de unos **14 km/h** podés atropellar zombis de frente o marcha atrás. Cada atropello resta uno o dos puntos de resistencia. Si te rodean y golpean el auto, el daño aumenta con la cantidad de atacantes. En paseo y en zombis los choques fuertes y los impactos repetidos también desgastan el vehículo. Sale humo al llegar al 45 % y fuego al llegar al 18 %. Al quedarse sin vida se detiene y explota después de 1,8 segundos. Tenés un instante para salir con **E** antes de la evacuación automática. Corré con **Shift** y buscá otro. Cada vehículo guarda su propio daño hasta que termina la partida.

**M → Barrios** abre ocho destinos en la zona ficticia. Además de Parque del Norte, Distrito del Río, Feria del Sur y Mercado del Oeste, hay otras cuatro cuadras hacia cada lado. Buscá el Parque de los Arcos al norte, el Paseo del Faro al este, la Plaza del Tango al sur y el Jardín del Sol al oeste. También se pueden recorrer en el paseo libre.

**M → Compañeros** muestra nombres, ubicaciones y distancias mientras haya otras personas en tu sala. En el radar, cada inicial identifica a un compañero y la flecha del borde marca hacia dónde queda cuando está lejos.

**M → Comer** durante una horda ofrece Güerrín y once puestos de café. Entrá a la pizzería y pedí en el mostrador con **E**, o acercate a un carrito y pedí un cortado con **E**. Con la compra en la mano, hacé clic, tocá el aviso amarillo o apretá **Espacio**. Al terminar recuperás una vida, hasta un máximo de tres. El efecto es individual y se sincroniza con la sala.

Los **trapitos** son superzombis. Llevan chaleco naranja y una franela roja, se abalanzan sobre los jugadores y hacen más daño a los autos. El contador de la horda muestra cuántos siguen en pie.

Sobreviví a cinco hordas. Cada impacto en la cabeza elimina al zombi de inmediato. Los corpulentos resisten seis impactos al cuerpo más que los demás. Los proyectiles múltiples de una misma descarga cuentan como un impacto por zombi. Podés salvar a los civiles si frenás al atacante durante el forcejeo.

| Dificultad | Primera horda en solitario | Quinta horda en solitario | Impactos al cuerpo | Trapito |
| --- | ---: | ---: | ---: | ---: |
| Fácil | 7 | 15 | 12–18 | 24 |
| Normal | 10 | 22 | 16–22 | 32 |
| Difícil | 14 | 30 | 20–26 | 40 |
| Pesadilla | 19 | 43 | 26–32 | 52 |
| Imposible | 26 | 58 | 34–40 | 68 |

Para jugar en cooperativo, creá una sala con **N** y compartí su enlace. Abrí **Z**, elegí la partida por anfitrión y tocá **Unirme a la horda**. En la misma sala podés crear otra partida independiente. Debajo del botón ves los nombres, la cantidad de jugadores y las bajas de cada uno en esa oleada. El marcador se actualiza mientras juegan y vuelve a cero al cambiar de horda. Las bajas en auto cuentan para quien maneja.

Durante la cuenta regresiva, los círculos naranjas en la calle y en el mapa indican dónde aparecerán los zombis. También se avisan los refuerzos. Si un auto bloquea el lugar o el equipo se aleja, la horda puede elegir otro punto. **Espacio** te permite saltar a pie, caer sobre el techo de un auto y volver a saltar desde ahí. Para cruzarlo de una, tomá carrera con **Shift**. Desde un auto podés saltar a un colectivo cercano. Mientras estés sobre el techo, los zombis dañan el vehículo. Cuando lo destruyen perdés el apoyo y la protección.

Cada jugador empieza con **tres vidas**. Cada mordida quita una. Al perder la última, pasás a ver la partida desde la perspectiva de un compañero. La cruz roja indica dónde cayó un compañero. Para reanimarlo, acercate a pie a menos de 2,6 m, tocá **E** y quedate cerca 2 segundos. Podés cancelar con **E** o alejándote. Vuelve con una vida y 3 segundos de protección. Si alguien sobrevive a las cinco hordas, gana el equipo. Cuando cae el último jugador, termina la ronda. El anfitrión coordina la simulación. En línea, abrir un menú no pausa la partida. Conviene mantener la pestaña activa porque el navegador puede suspenderla en segundo plano. Si el anfitrión abandona, los demás vuelven al paseo.

Las [pruebas de la segunda ampliación y el cooperativo](qa/segunda-ampliacion.md) y las [pruebas de conducción anteriores](qa/brote-mundo-abierto.md) incluyen capturas y comandos para repetir los recorridos.

## Mochila de Los Piojos

Usá **I** o el botón de la mochila junto al minimapa. La mochila negra lleva un pin de Los Piojos y otros de Duff, Pink Floyd y Linkin Park. Podés girar el modelo 3D arrastrando el mouse o con el dedo. En una sala también ves las mochilas de los otros jugadores a pie.

Cuando tengas una porción, un café, una hamburguesa, un alfajor o una gaseosa en la mano, abrí la mochila y tocá **Guardar** o apretá **E**. Para recuperarlo elegí **Sacar** y después hacé clic para comer o tomar. En zombis recuperás una vida al terminar. La comida guardada queda en ese navegador, incluso si recargás. Cada persona tiene su propio inventario. El panel también muestra tu equipo y sus cargas actuales.

## Equipo en el paseo y Defensa del Obelisco

**1 a 6** eligen el equipo directamente, también desde el teclado numérico. Para trasladarte, abrí **M** y seleccioná el destino en la lista. **Tab** abre el selector con las seis opciones. También podés tocar la flecha junto al icono de la mira. Si elegís mientras viajás o estás en un interior, el personaje lo equipa al volver a pie a la calle con las manos libres. **Q** permite equipar o guardar en el paseo. El equipo es ficticio.

En **M → Armerías** aparecen cinco puestos de suministros marcados con cuadrados celestes. Hay uno frente al Obelisco y cuatro en los barrios exteriores. Acercate a pie al mostrador y usá **E** para completar las reservas y recuperar las tres granadas, también en modo zombis. No tiene costo. Guardar el equipo con Q conserva el inventario en el paseo.

En la calle, un impacto directo puede matar a un peatón y los que están cerca salen corriendo. La caída se comparte en la sala y el personaje puede reaparecer fuera de la vista. También reaccionan los personajes de las entrevistas, la fila de Güerrín y los eventos callejeros. Los jugadores y algunos personajes de servicio, como el vendedor de café durante el brote, quedan protegidos.

[Entrá al FPS](https://buenos-aires-3d-dun.vercel.app/?fps) o usá el [perfil liviano](https://buenos-aires-3d-dun.vercel.app/?fps&liviano). También podés empezar desde el paseo con **Q** o con el botón de la mira, a pie y al aire libre.

**F** te lleva al jardín frente a las letras BA. Defendé la plaza durante cinco oleadas. El escudo se recupera si pasás unos segundos sin recibir impactos. Los derribos consecutivos multiplican tu puntuación. El jefe aparece en la última oleada. Hay 23 drones en total y el récord queda guardado en el navegador.

| Control | Acción en el FPS |
| --- | --- |
| Clic izquierdo | Disparar. Mantenelo para repetir con Ráfaga |
| Botón derecho | Mantener la mira |
| 1, 2, 3 | Ráfaga, Trueno y Prisma. Repetí el número seleccionado para volver a los puños |
| 4, 5, 6 | Piñas, cuchillo y granada |
| Tab o rueda | Elegir entre las seis opciones |
| R | Recargar energía |
| W A S D, Shift, C y Espacio | Caminar, correr, agacharte y saltar |
| F | Iniciar, unirte o volver a jugar. Durante la ronda, cancelar la defensa sin guardar el equipo |
| Q | Volver al paseo |
| P, H y T | Pausa, ayuda y clima |

En pantalla táctil, arrastrá sobre la escena para mirar, usá la palanca para caminar y tocá la silueta del equipo que quieras. La mira se activa y desactiva con un toque.

Para jugar en equipo, abrí **N**, creá una sala y compartí el enlace. Un jugador inicia con **F** y los demás se suman con **F** desde el FPS. Comparten drones, escudo y puntos. La persona que inicia la defensa coordina esa ronda. Si cancela con **F** o **Cancelar para todos**, los demás vuelven a la práctica y pueden empezar otra ronda. Los invitados pueden usar **F** o **Salir de la defensa** para retirarse sin interrumpir al grupo. La sala sigue abierta. La partida individual funciona en el HTML sin conexión. Las salas necesitan el sitio web.

![Defensa del Obelisco desde la plaza](qa/fps-c-accion.jpg)

## Novedades jugables

- **G** abre Trucos. Escribí `muchachos` y pulsá **Enter** para ver la definición del Mundial. En la plaza, **F** saca o guarda la bandera y **Espacio** salta. Volvé a ingresar el truco para terminar. El relato, el canto y la música son recreaciones. **M → Plaza de la República** te lleva al jardín frente al Obelisco.
- **M → Laburá de taxista** busca un taxi estacionado. Subí con **E**, esperá a tomar el volante y pulsá **F** para trabajar. Seguí la línea turquesa y frená junto al pasajero. Cuando suba, seguí el destino y detenete para cobrar la carrera. **F** después del cobro pide otro viaje. Para cancelar, frená y pulsá **F** dos veces. Los choques afectan la propina.
- Cada navegador empieza con **$30.000 de juego**. Las compras en los locales nuevos, las entradas, el subte y lo que ganás trabajando quedan en el saldo local. La compra de comida se cobra al recibir el producto. Los valores son ficticios.
- **M → Carlos Pellegrini** te ubica junto a Carlos Pellegrini. Bajá con **E**, elegí el molinete central para Uruguay o movete a la derecha con **D** para Florida. Apoyá la SUBE con **E** ($900). Esperá a que abran las puertas, subí con **E** o caminá por la puerta. Podés recorrer el coche y pedir bajar con **E** durante el viaje. En la estación, **E** te lleva hacia la salida cuando aparece la indicación. Hay un vendedor en el andén. La línea B jugable incluye tres estaciones, con tiempos comprimidos y accesos e interiores recreados.
- En el mapa, elegí **Comer → McDonald’s** o **Teatros → El Nacional**. Hay tres kioscos 24 h y siete teatros. Usá **E** junto al acceso y caminá hacia la caja. En el kiosco tenés alfajores a la izquierda y latas a la derecha. Comprá con **E** y consumí con clic o **Espacio**. En el teatro, comprá la platea y elegí una butaca con **E**. Las salas alternan dos funciones originales, *Milonga de medianoche* y *Swing en Corrientes*. Volvé a la puerta y salí con **E**.
- La visitante que pedía indicaciones sigue desactivada tanto en el jardín como en la agenda.

## Jugar con amigos

Para difundir el juego usá [la portada pública](https://buenos-aires-3d-dun.vercel.app/). Cada grupo crea una sala privada de hasta ocho personas. El enlace que termina en `#sala=…` invita a ese grupo en particular. Evitá publicarlo en redes.

El [informe de capacidad y seguridad](qa/informe-bagame.html) y las [mediciones](qa/mediciones-bagame.json) distinguen la prueba local con 128 clientes simulados del ensayo en producción con dos navegadores. Para repetir el ensayo local ejecutá `node qa/carga.mjs --compact --larga` con las dependencias instaladas. Para probar el cliente con cabeceras, ejecutá `npm run build:web` y después `node qa/publicacion.mjs`.

En la [versión en línea](https://buenos-aires-3d-dun.vercel.app/), apretá **N**, elegí un nombre y hacé clic en **Crear sala**. Copiá el enlace y compartilo por privado. Quien abra el enlace entra directamente. Otra opción es pegarlo en **N** y elegir **Unirme**.

- **N** muestra la lista de la sala y el botón **Ir con…** para encontrarse en la calle. Cerrá con **Esc**. Los puntos de color en el minimapa y las etiquetas identifican a los jugadores. Con **Y** podés mandar un mensaje al grupo.
- En un auto entran **cuatro jugadores**. El conductor frena y los otros tres se acercan a las puertas y pulsan **E**. El juego busca el asiento libre más cercano entre el delantero derecho y las dos plazas traseras. Si dos personas intentan entrar por la misma puerta, la sala reparte los lugares disponibles. En un taxi, dejá el asiento delantero libre para aceptar una carrera.
- Mirá alrededor con el mouse o las flechas y bajá con **E** al frenar. Si el conductor se va, volvés a pie. También podés acompañar a un amigo en colectivo.
- El primer jugador conectado controla la hora y el clima de la sala. Los invitados pueden personalizarlos con **T** y elegir **Volver al clima de la sala** para sincronizar ambos de nuevo. Cualquier integrante puede activar el festejo. Para compartir un interior, entren al mismo local, sala o estación. En el subte elijan el mismo destino y suban al mismo tren. Cada integrante paga sus propios consumos.
- Hasta ocho jugadores por sala. El acceso depende de tener el enlace. El servidor mantiene presencia temporal, sin cuentas ni historial de chat permanente. Cerrá con **Salir de la sala** para volver al juego individual. Ante un corte breve el cliente intenta reconectar.
- Se sincronizan jugadores, vehículos conducidos, acompañantes, objetos en mano, reloj, clima, festejo y tiempos de funciones y trenes compartidos. El anfitrión envía referencias de posición del tránsito y de los peatones. Cada equipo calcula las colisiones y las maniobras para esquivar obstáculos, por lo que pueden verse diferencias. Los encargos del taxi, el saldo y otros eventos de calle son individuales. No hay persistencia de la sala una vez que todos salen.

## Primer recorrido

1. Arrancá frente al jardín BA. Hacé clic en la escena y mové el mouse para mirar. Esc libera el puntero.
2. Con **M → Mirador Obelisco** llegás a la puerta oeste. Caminá con **W** por el acceso y subí hasta el interior del ascensor. Usá **E** para viajar. Tarda un minuto y podés acelerarlo con otra **E**. En la escalera mantené **W** para avanzar, **S** para volver sobre tus pasos y **A/D** para moverte hacia los lados. Soltá las teclas para detenerte. Mirá alrededor con el mouse. Con **Shift** avanzás más rápido. En el mirador recorré las ventanas con WASD. **E** vuelve al inicio del descenso y **W** te permite bajar y salir a la plaza.
3. Con **M → Pizzería Güerrín** llegás a Corrientes 1368. Mirá hacia la pizzería y buscá a Julio, de buzo azul, a unos diez metros a la derecha de la entrada, con el notero y el camarógrafo. Entrá caminando o con **E**. En el salón, otra **E** pide una porción en el mostrador. El personaje paga y recibe la muzzarella sobre una servilleta.
4. Con **M → McDonald’s** ves la esquina de McDonald’s. Con **M → Av. 9 de Julio** llegás a pie al cordón de la 9 de Julio. Mirá hacia el Cronos y presioná **E** para subir. Probá **C** para ver el tablero y **R** para ver los limpiaparabrisas.
5. Con **M → El Nacional** llegás a la zona de los teatros. Elegí Noche y Lluvia en **T**, cerrá con Esc y seguí por Corrientes hacia el Obelisco.

6. Con **M → Metrobús Obelisco Sur** aparecés al principio del andén del Metrobús Obelisco Sur. Caminá hacia el hombre de campera oscura y bigote. Los dos encuentros se activan a pie a menos de 4,3 m, con el sonido encendido. Para que vuelvan a hablar tenés que alejarte más de 7,2 m y dejar pasar al menos doce segundos desde el fin del clip.

7. Con **M → Colectivo 100** vas a la puerta delantera del 100. Subí con **E**. Arrancás de pie mirando hacia el fondo.

## Manos en primera persona

- **J** → **Café al paso** → **F** para pedir un cortado. El pago y la entrega se ven desde tu lugar en la barra o el carrito. El café y la porción de Güerrín mantienen su entrega original y no descuentan saldo.
- Caminá con la compra y hacé **un clic**, tocá el botón amarillo o presioná **Espacio** para terminarla. Arrastrar la vista no consume el pedido. Solo podés llevar una cosa por vez.
- **J** → **¿Nos das una mano?** abre la escena del auto sin batería. **F** apoya las manos en el baúl. Otra **F** permite soltar antes de que arranque.
- **M → Av. 9 de Julio**, **E**, **C** muestra las manos al volante. Con el colectivo probá **M → Colectivo 100**, **E**, **E**. Girá con **A** y **D**. Si llevabas una compra, se guarda durante la conducción y vuelve a tu mano al bajar.

## En la calle

**J** o el botón **Eventos** abre 18 visitas. Elegí una para ir al lugar y ver la escena. Si preferís caminar, los encuentros van apareciendo a medida que avanzás. El clima, la hora y el tránsito también intervienen. **F** o el aviso amarillo permite participar cuando estás cerca. **E** sigue disponible para vehículos, el ascensor y la pizzería. Volvés a la plaza con **M → Plaza de la República**.

- Para probar el empuje, elegí **¿Nos das una mano?**. Acercate al baúl y tocá **F** una vez. Volvé a tocarla para soltar. Si te quedás mirando, el grupo puede arrancarlo por su cuenta.
- En Corrientes podés encontrar al trapito, el limpiavidrios, un taxi que reacciona si te cruzás, la pareja que discute, un peatón que cruza a mitad de cuadra, el repartidor de Güerrín y el carrito de café de la mañana. Al detenerte cerca de un semáforo, probá bajar la ventanilla con **F** si te ofrecen limpiarla.
- En la plaza y los alrededores buscá al músico a la gorra, al paseador con sus cinco perros, al vendedor de medias y a la familia de la quinceañera. En el semáforo de Libertad hace malabares El Relámpago, un superhéroe original con antifaz y capa.
- En el Metrobús Norte alguien corre para alcanzar el colectivo. En la 9 de Julio circulan la ambulancia del SAME y un Fiat 147 rojo con la música fuerte. Estos dos vehículos son parte de las escenas de tránsito y no se toman con **E**.
- En **J** elegí **Julio y el móvil**, **El inspector** o **¿Me da agua?**. Para encontrar al vecino de anteojos, caminá 43 metros al norte del Obelisco por la plaza. Activá el sonido y acercate a pie para escuchar las entrevistas originales. Desde **J** también podés reiniciarlas.

Los diálogos breves de los otros encuentros son textos originales con voces sintéticas. La sirena, el tema del 147 y la guitarra se generan en el navegador y su volumen cambia con la distancia. Los instrumentos y las voces de la calle se silencian al entrar en la pizzería o en el Obelisco.

## Viajar en colectivo

![Vista desde el volante del 100 mirando hacia el fondo](qa/rev-web-fondo.jpg)

- Como pasajero, usá **WASD** para caminar. El chofer retoma el recorrido unos segundos después de que subís. Podés girar la cámara con el mouse o las flechas. Tocá **B** para pedir la parada y usá **E** al lado de una puerta después de frenar. Si estás en el pasillo, el aviso táctil también permite tocar el timbre.
- Para conducir, presioná **E** al subir, en el extremo delantero del pasillo. Usá **W** y **S** para acelerar y retroceder, **A** y **D** para girar, **Espacio** para frenar y **C** para cambiar de cámara. Con el colectivo detenido, girá el mouse a la derecha o hacia atrás para mirar el pasillo y los asientos. La vista se mantiene hasta que vuelvas a girar o arranques. Cuando pares, **E** te devuelve al salón. Caminá a la puerta central o trasera para bajar. También podés retroceder un paso hacia la delantera.
- En el resto del corredor, acercate a la puerta de adelante de cualquier unidad detenida. El salón tiene plazas ocupadas y libres. Hay de 4 a 19 pasajeros sentados por unidad, además del chofer. La distribución se conserva durante el viaje. Al tomar el control manual, el vehículo sale de la circulación automática. Si lo dejás queda estacionado. **M → Colectivo 100** prepara una unidad del corredor para probarla. Es un acceso rápido de la demo, sin relación con los horarios reales.
- El servicio automático tiene paradas en ambos sentidos. En el límite del área frena si viajás adentro. Podés tomar el volante o bajar. El timbre hace frenar al colectivo dentro del recorrido jugable. El lector SUBE es decorativo. Los pasajeros permanecen en sus asientos durante todo el recorrido.

El salón compartido se modeló a partir de las fotos de interiores de [C5N](https://www.c5n.com/sociedad/sorpresivo-cambio-del-recorrido-un-colectivo-caba-cual-es-la-nueva-terminal-n142032) y [Gaceta Sur](https://gacetasur.com/nota.php?id_noticia=7802), y referencias de la [carrocería Todo Bus sobre chasis Agrale](https://bus-america.com/galeria/displayimage.php?pid=39300). El piso bajo, los dos escalones traseros, los caños amarillos, las salidas, las butacas y la cabina son una interpretación para el juego. Las medidas interiores y la cantidad de asientos no se relevaron en el interno 4802.

[Vista del chofer](qa/rev-100-cabina.jpg) · [Desde atrás](qa/rev-100-vuelta.jpg) · [Cámara exterior](qa/rev-100-externa.jpg)

![Horno de Güerrín](qa/rev-fuego2.jpg)

[Julio junto a Güerrín](qa/rev-v7g-julio.jpg) · [El inspector del andén](qa/rev-v7g-parada.jpg) · [Línea 100](qa/rev-dota.jpg) · [La vista del mirador](qa/qa-vista.jpg)

## Probá los tres vehículos nuevos

Usá **M → Av. 9 de Julio** y caminá por el cordón hacia el sur, alejándote del Obelisco. Después del Cronos vas a encontrar, en orden, un Etios gris plata, un Corolla blanco y una Renegade verde. Mirá hacia la puerta y usá **E**. Los tres también circulan en distintos colores. El parabrisas se moja con **R** y se ve el barrido con **C** desde la cabina.

| Modelo y ficha argentina | Largo (mm) | Ancho sin espejos (mm) | Alto (mm) | Distancia entre ejes (mm) |
|---|---:|---:|---:|---:|
| [Toyota Etios 5 puertas](https://media.toyota.com.ar/ade1dabc-12bb-465b-9990-25c1af5d2efc.pdf#page=4) | 3777 | 1695 | 1510 | 2460 |
| [Toyota Corolla XEi 2.0 sedán](https://media.toyota.com.ar/f7be5c27-2676-4b91-b28c-67bbd424d3d0.pdf#page=2) | 4630 | 1780 | 1435 | 2700 |
| [Jeep Renegade Longitude](https://www.jeep.com.ar/content/dam/cross-regional/latam/jeep/es_ar/2025/renegade-willys/home-willys/ficha-tecnica/Jeep_Renegade_Ficha_Tecnica_Nafta_2025-05.pdf#page=1) | 4268 | 1805 | 1698 | 2570 |

Se usa un metro por unidad. Para el ancho de carrocería se consultó además el [manual de la Renegade](https://www.jeep.com.ar/content/dam/cross-regional/latam/jeep/es_ar/postventa/manual-de-usuario/manuales-de-usuario/MU-RENEGADE-MY2026.pdf#page=365). Las medidas de la tabla se verifican en la geometría, incluyendo las ruedas en posición recta. El ancho con espejos de los Toyota, los voladizos, la altura de cámara y los detalles del interior se aproximaron. Las patentes son simuladas. Las colisiones usan las dimensiones de la carrocería, sin los espejos.

[Comparación en la plaza, solo para la prueba](qa/rev-comparativa-noche.jpg) · [Los tres en la dársena](qa/v4-ui-retest-H1.jpg) · [Frentes y traseras](qa/v4-ui-retest-H3.jpg) · [Cabina con lluvia](qa/rev-cabina29.jpg)

## Cómo tomar un auto

Acercate a un auto o taxi de la calle, incluso si está circulando. Al acercarte a su trayectoria frena. Cuando aparezca **Subir al…**, usá **E** o tocá el aviso. Si hay varios cerca, mirá el que querés tomar. El conductor abre la puerta y se baja, tu personaje sube y la cámara pasa a seguimiento. Durante la maniobra podés pausar con **P**. Si no hay espacio para abrir la puerta, acercate desde otro lado o esperá a que se despeje.

Frená con **Espacio** y volvé a presionar **E** para bajar. El auto permanece en el lugar mientras dure la sesión. Los rectángulos celestes del minimapa indican vehículos estacionados. Av. 9 de Julio es un traslado a pie y el Cronos puede haber quedado en otro lugar si ya lo usaste. Los colectivos se abordan por la puerta delantera.

![Entrada al auto](qa/rev-door.jpg)

![Tablero y retrovisor](qa/qa-final-volante.jpg)

![Corrientes bajo la lluvia](qa/qa-final-luces.jpg)

| Acción | Control |
| --- | --- |
| Moverse, acelerar, frenar y doblar | W A S D |
| Mirar a pie | Mouse o flechas |
| Correr / freno de mano | Shift a pie / Espacio en auto |
| Subir a un auto cercano o bajar al detenerte | E o aviso táctil |
| Cámara de seguimiento o desde el volante | C o botón de cámara en la pantalla táctil |
| Bocina al manejar o timbre como pasajero | B |
| Interactuar | E |
| Mapa y traslados | M → elegí el destino |
| Hora, clima, sincronización y calidad gráfica | T |
| Saltar a la siguiente hora destacada / alternar lluvia | L / R |
| Pausa / ocultar interfaz / ayuda | P / X / H |

El ciclo inicial está acelerado. El clima variable alterna entre seco y lluvia. En el panel T, **Sincronizar con Buenos Aires** usa la hora de la ciudad y consulta temperatura, nubosidad y precipitación para las coordenadas fijas del Obelisco cada 15 minutos. Requiere internet y usa [Open-Meteo](https://open-meteo.com/en/docs). El servicio entrega estimaciones meteorológicas de modelos. La simulación puede usarse sin ese servicio.

## Alcance y fidelidad

El área jugable abarca unos 1.125 × 1.030 metros, con un anillo de edificios de fondo. Las distancias usan metros y una proyección local orientada según el eje de Corrientes. Se recortaron y simplificaron 15.906 volúmenes del relevamiento urbano. Un edificio puede tener varios volúmenes. El relieve de la calle es plano.

El Obelisco mide 67,5 m en la escena y tiene 6,8 m de lado en la base. Se reprodujeron ocho escalones, un ascensor al nivel de 55 m, la escalera caracol de 35 peldaños y las cuatro ventanas. En las escaleras se avanza manualmente sobre el trazado de los escalones. La cámara queda a 61,78 m. Se puede caminar libremente en el mirador.

La pizzería ocupa la parcela 05-038-009 en el lado sur de Corrientes. Hay un salón interactivo con barra, dos vistas del horno con fuego y brasas animados sobre la textura de fondo, mesas y fila. Los interiores son interpretaciones. McDonald’s y el Teatro Colón se representan por fuera. Los frentes generales reutilizan materiales y comercios de referencia con rótulos ubicados a partir de puntos de interés. El servicio municipal de fotos de parcelas no devolvió fotos para la muestra consultada. No se copiaron panoramas de Street View.

El objetivo es una demo en tiempo real. Muchas fachadas, el mobiliario, los anuncios, peatones y vehículos se recrearon digitalmente. Los autos están inspirados en modelos habituales. El tránsito, la fila, las luces y el sonido son simulados. Los peatones siguen trayectos acotados. Las personas de la fila esperan quietas. Ante el contacto con tu auto, el vehículo frena y, si hay velocidad suficiente, el peatón cae y vuelve a levantarse con una animación articulada. Si su camino sigue bloqueado, espera a que se libere. Las colisiones usan volúmenes simplificados. No se simulan daños mecánicos ni física de cada extremidad. Las cabinas comparten la base del tablero, con emblemas por modelo. Cada espejo usa una cámara propia. Las tres vistas se actualizan por turnos. Las líneas del Metrobús se muestran en el corredor, con colores interpretados, sin reproducir cada ramal, horario ni parada comercial. Puede haber intersecciones entre modelos y señales que no coincidan exactamente con la circulación actual. Las calles del fondo no se extienden indefinidamente.

## Encuentros y vehículos

Los personajes son recreaciones 3D inspiradas en los videos de [Julio](https://www.youtube.com/watch?v=tS2ZvD0lcN4), del [inspector de Crónica TV](https://www.youtube.com/watch?v=i5Vdl_unhHQ) y del [vecino de la plaza](https://www.youtube.com/watch?v=KUq_FoQ2Lss). Las caras y los gestos son aproximados. El juego reproduce preguntas y respuestas de las grabaciones originales. La edición se limita a recortar los extremos, ajustar los niveles y reducir el ruido de viento. La animación de la boca sigue los momentos en los que habla cada personaje.

- En Güerrín se escuchan 99,38 segundos del [móvil de C5N publicado por Alejandro Moreyra](https://x.com/amoreyra/status/1459564802771243011).
- En el Metrobús se escuchan 68,76 segundos de la [entrevista de Crónica publicada por TN](https://tn.com.ar/sociedad/2023/09/09/la-vida-del-atendedor-de-boludos-la-enfermedad-que-lo-alejo-del-colectivo-y-por-que-insulto-al-periodista/).

No se verificaron los permisos de redistribución pública de las dos grabaciones.

Se usaron referencias de [Fiat Cronos](https://autocatalogarchive.com/wp-content/uploads/2024/03/Fiat-Cronos-2024-AR.pdf#page=2), [Peugeot 208](https://www.peugeot.com.ar/content/dam/peugeot/argentina/b2c/our-range/fichas-tecnicas/208/20260113_ft_208.pdf#page=2) y [Ford Focus](https://www.ford.com.ar/content/dam/Ford/website-assets/latam/ar/home/posventa/miford/manuales/2017/manual-focus-2017-09.pdf#page=228) para las proporciones y las distancias entre ejes. Las mallas son propias. El taxi usa la base del Cronos. El perfil del capó, los laterales de las ópticas, los proyectores, las parrillas y sus marcos se construyen como geometría. Se conservaron imágenes para las insignias, las patentes y las traseras. Para comparar los frentes sin calcomanías, ver [Cronos](qa/rev-sintexturas0.jpg), [208](qa/rev-sintexturas1.jpg), [Focus](qa/rev-sintexturas2.jpg), [Etios](qa/rev-sintexturas27.jpg), [Corolla](qa/rev-sintexturas28.jpg) y [Renegade](qa/rev-sintexturas29.jpg).

El 100 se diseñó con la foto de referencia del interno 4802 aportada en el chat. Los demás coches comparten una carrocería y usan carteles y colores interpretados a partir de fotografías, algunas históricas. Referencias por línea [9](https://www.bus-planet.com/busdetails/?img_id=TDI-ARG-2011-11-075&operator_id=ARG-0013), [10](https://www.cronista.com/economia-politica/la-linea-de-colectivos-mas-usada-cambia-su-recorrido-y-agregara-mas-paradas-donde-estaran-ubicadas/), [17](https://bus-america.com/galeria/displayimage.php?pid=48806), [39](https://www.alertastransito.com/2021/03/linea-39-modifica-su-recorrido-e.html), [45](https://museocolectivoantiguo.blogspot.com/2016/08/historicas-de-la-45.html), [59](https://www.ambito.com/informacion-general/twitter/eligieron-la-linea-colectivos-mas-emblematica-la-ciudad-cual-es-y-que-n5643732), [67](https://www.lanoticia1.com/noticia/vuelven-a-aumentar-las-lineas-de-colectivo-que-van-entre-caba-y-el-conurbano-a-cuanto-se-va-el-boleto-minimo), [70](https://www.a24.com/policiales/paro-colectivos-una-importante-linea-no-circula-asalto-chofer-y-pasajeros-n1127061), [91](https://tn.com.ar/sociedad/2026/01/11/una-importante-linea-de-colectivos-que-une-la-matanza-con-caba-dejara-de-llegar-a-retiro-cual-es/), [98](https://commons.wikimedia.org/wiki/File%3ABuenos_Aires_-_Colectivo_98_-_120212_114045.jpg), [129](https://dinamicarg.com/colectivos-llinea-129-plata-divide-197/). La circulación es una selección de líneas del corredor en distintas épocas.

El [catálogo del Ford Focus de cuatro puertas](https://www.ford.com.ar/content/dam/Ford/website-assets/latam/ar/nameplate/focus-sedan/far-focus4p-catalogo-descargable-2017.pdf#page=9) orientó la forma del capó, las ópticas y la parrilla. [Vista en tres cuartos](qa/rev-v7g-focus-angulo.jpg). Para el SAME se consultó la [referencia de Palermo](https://commons.wikimedia.org/wiki/File:Ambulancia_SAME_Palermo.jpg). Las carrocerías de los dos eventos móviles, sus interiores y las suspensiones son modelos propios simplificados.

## Corrientes, fachadas y lluvia

Los patios tienen muros a nivel de vereda con zócalos, ventanas con rejas, porteros y persianas. Las plantas bajas combinan texturas existentes y elementos generados. Los detalles por parcela son aproximados. [Antes](qa/pb-base-cierre.jpg) · [Después](qa/pb-pcf-cierre.jpg).

La planta baja se divide en locales según los frentes catastrales. Se asigna a cada comercio mapeado una vidriera cercana de su rubro cuando hay espacio disponible. Hay umbrales, marcos, vidrios con reflejos, marquesinas, balcones, cornisas y equipos de aire. Se utilizaron como referencias visuales [Broadway](https://mindtrip.ai/attraction/buenos-aires-capital-federal-district/teatro-broadway/at-8a4NKy69), [El Nacional](https://www.a24.com/primiciasya/adrian-suar-reinauguro-teatro-el-nacional-n1421750), [Apolo](https://x.com/ApoloTeatro), [Los Inmortales](https://lamejorpizzeria.com/los-inmortales-un-ritual-para-sumergirse-en-la-nostalgia/) y [Banchero](https://www.rexby.com/solsalute/ttd/iconic-pizzeria-with-unique-history). La consulta de fotos por parcela no devolvió imágenes para los seis frentes ensayados. Las texturas recreadas se reutilizan, con comercios genéricos donde faltan datos. Las vidrieras simulan profundidad. Güerrín conserva el salón transitable.

La lluvia se representa con dos volúmenes de gotas, viento variable, reflejos y ondas sobre el pavimento. Las escobillas barren sus arcos en el parabrisas. El clima y el tránsito se simulan en el dispositivo. [Comparación de día y de noche](qa/v4-ui-U1.jpg).

## Fuentes y atribuciones

- [Tejido urbano de BA Data](https://data.buenosaires.gob.ar/dataset/tejido-urbano) del Gobierno de la Ciudad de Buenos Aires. Datos hasta 2021, [CC BY 2.5 Argentina](https://creativecommons.org/licenses/by/2.5/ar/). Se procesaron contornos y alturas, con recorte, simplificación, filtrado de volúmenes pequeños y triangulación.
- [© colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright) bajo ODbL. [Mapa del área](https://www.openstreetmap.org/#map=17/-34.60371/-58.38163). Red vial, parques y puntos de interés adaptados en [public/mapa.json](public/mapa.json). Los datos derivados de OSM conservan la licencia ODbL.
- [Plaza Lavalle](https://turismo.buenosaires.gob.ar/es/atractivo/plaza-lavalle) y [relación 454905 de OpenStreetMap](https://www.openstreetmap.org/relation/454905). Los contornos, 19 trazados peatonales y posiciones de árboles relevados se guardan en [lavalle.json](src/lavalle.json), bajo ODbL. Se agregaron árboles, luminarias y bancos por aproximación. El monumento es una representación simplificada.
- [Bandera argentina de Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Flag_of_Argentina.svg), dominio público. Textura convertida a PNG y aplicada a la malla de tela animada.
- [Turismo de la Ciudad](https://turismo.buenosaires.gob.ar/es/otros-establecimientos/obelisco) y [Mirador Obelisco](https://turismo.buenosaires.gob.ar/es/article/mirador-obelisco). El [informe de obra](https://buenosaires.gob.ar/gcaba_historico/noticias/mirador-obelisco) sitúa la vista aproximadamente a 62 metros.
- [Metrobús 9 de Julio](https://buenosaires.gob.ar/gcaba_historico/metrobus-9-de-julio). Líneas 9, 10, 17, 39, 45, 59, 67, 70, 91, 98, 100 y 129.
- [Güerrín](https://guerrin.com.ar/es/experiencia/), [material fotográfico del local](https://commons.wikimedia.org/wiki/Category:Guerrin), [referencia de la marquesina](https://www.clarin.com/gourmet/pizzeria-avenida-corrientes-elegida-medio-britanico-mejores-19-mundo_0_dU4Ff3V8OX.html) y [referencia de la renovación de McDonald’s](https://www.cronista.com/brand-strategy/mcdonalds-reinauguro-su-emblematico-local-frente-al-obelisco/).
- [Poly Haven](https://polyhaven.com/license) bajo CC0. Cielos Kloppenheim 06 Pure Sky y Kloofendal 48d Partly Cloudy Pure Sky. Materiales Aerial Asphalt 01, Concrete Pavers, Grey Plaster y Grass Path 2.
- [Prompts y rutas de los materiales generados](datos/texturas.md) con ImageGen integrado. Motor Three.js, tipografía Inter y herramientas de empaquetado de Vite y esbuild.

## Desarrollo y comprobaciones

Con Node 22, ejecutá `npm ci` y `npm run dev`. `npm run build` crea la distribución web en dist y vuelve a generar el archivo autónomo. `npm run offline` recompila solo el HTML. `npm run qa` usa Chrome instalado y Playwright. Los resultados y las capturas están en [qa](qa/), con [hallazgos y retest](qa/hallazgos-2026-12-12.md). Consultá también la [revisión de vehículos, colisiones y Plaza Lavalle](qa/hallazgos-2026-12-12-revision.md). La [tercera revisión](qa/hallazgos-2026-12-12-v3.md) cubre la circulación, los encuentros, el ascensor y los escenarios. Con `npm run qa:recorridos` se verifican los diálogos y el ascenso y se simulan diez minutos de tránsito más cuatro con una obstrucción en el cruce. `node qa/modelos.mjs` captura los autos y colectivos desde varios ángulos. La instrumentación de pruebas solo se habilita con el parámetro de URL ?qa.

Para regenerar el mapa desde las fuentes, guardá el [extracto OSM](https://api.openstreetmap.org/api/0.6/map?bbox=-58.3888,-34.609,-58.375,-34.598) como zona.osm y el [GeoJSON municipal](https://cdn.buenosaires.gob.ar/datosabiertos/datasets/secretaria-de-desarrollo-urbano/tejido-urbano/tejido.geojson) como tejido.geojson. Ejecutá en orden `node parse.mjs`, `node map.mjs`, `node tejido.mjs` y `node prepare.mjs`. La demo ya incluye el resultado procesado.
Los archivos públicos ya contienen los datos necesarios para jugar. Para recalcular los cierres de muros a partir de public/mapa.json usá `node paredes.mjs` después de regenerar el tejido urbano. Para regenerar las capas del parque, guardá el extracto de la [API de OpenStreetMap](https://api.openstreetmap.org/api/0.6/map?bbox=-58.3868,-34.603,-58.3832,-34.598) como datos/lavalle.osm y ejecutá `node lavalle.mjs`. Los scripts de QA de la revisión se llaman revision.mjs, fisica.mjs y rev-*. Los informes de la entrega inicial se conservan como referencia histórica.

La [cuarta revisión](qa/hallazgos-2026-12-12-v4.md) cubre vidrieras, precipitación, los tres modelos y sus medidas. Con `npm run qa:v4` se repiten las mediciones y capturas. Las fotografías de referencia y las [instrucciones de texturas](datos/texturas.md) sirven de base visual para las reconstrucciones.

La [quinta revisión](qa/hallazgos-2026-12-12-v5.md) agrega el viaje en colectivo, la conducción, nuevas trompas y cambios de retratos y audio. Para repetir los recorridos, ejecutá `npm run qa:v5` después de compilar. Para la regresión general y las mediciones de rendimiento, usá `npm run qa`. Ejecutá los dos comandos por separado para que las instancias de Chrome no compitan por la GPU.

La [sexta revisión](qa/hallazgos-2026-12-12-v6.md) cubre la vista del conductor, el audio de los dos encuentros y el enlace de Vercel. Para probar la versión local usá `npm run qa:v6`. Para comprobar la web usá `node qa/v6-web.mjs https://buenos-aires-3d-dun.vercel.app/`.

El encuentro con la turista del Jardín BA queda en pausa. Para volver a probarlo, activá `turistaActiva` en `src/calle.js` y recompilá. Su versión jugable anterior y las pruebas originales están en la copia local `backups/turista-v8.zip`.

La [octava revisión con capturas](qa/hallazgos-2026-12-12-v8.md) incorpora las manos, el pago y la entrega de comida. Después de compilar, `npm run qa:v8` recorre las interacciones en Chrome y comprueba los efectos de sonido. Para probar el sitio publicado usá `node qa/v8-web.mjs https://buenos-aires-3d-dun.vercel.app/`.

La [séptima revisión](qa/hallazgos-2026-12-12-v7.md) incorpora los 17 eventos, los dos equipos de prensa, el mirador y las correcciones de vehículos y fachadas. Después de compilar, ejecutá `npm run qa:v7` para comprobar la simulación, sonido, movimiento, ascenso al auto y las visitas. La comprobación publicada se ejecuta con `node qa/v7-web.mjs https://buenos-aires-3d-dun.vercel.app/`.

Para repetir las comprobaciones del FPS ejecutá `npm run qa:fps` con Chrome disponible. El [informe de la versión 10](qa/hallazgos-2026-12-13-v10.md) incluye escenas, condiciones y límites de las pruebas.

La [novena revisión](qa/hallazgos-2026-12-12-v9.md) documenta el festejo, los locales, el taxi, la línea B y el modo multijugador. Para probar las salas con menos memoria ejecutá `node qa/amigos-web.mjs --extras --liviano`.

## Actualizar el enlace público

Ejecutá `npm run build:web` en la raíz. Genera el cliente en `web-release/public` con nombres derivados del contenido y copia el servidor de salas en `web-release/api`. Las texturas mantienen sus dimensiones. El navegador puede guardar los recursos en caché entre visitas. La versión autónoma usa los PNG originales.

Para probar la edición multijugador localmente, instalá las dependencias con `npm ci` y `npm ci --prefix online`, compilá con `npm run build:web` y usá `npm run play` en [127.0.0.1:5277](http://127.0.0.1:5277/). El archivo HTML autónomo permite jugar en solitario y enlaza a la edición en línea. El servidor de desarrollo de Vite por sí solo no incluye la función de salas.

Con la edición web compilada, ejecutá de a una las pruebas de Chrome `node qa/lanus.mjs`, `node qa/campana-lanus.mjs` y `node qa/vehiculos-incendio.mjs`. Para el recorrido cooperativo, el ensayo automatiza los aciertos y deja correr la simulación de las cinco oleadas y el servicio de salas. Para verificar la navegación y los choques sin abrir Chrome usá `node qa/obstaculos-z.mjs`, `node qa/salto.mjs` y `node qa/destrabar.mjs`.

Las pruebas de la versión 11 están en `npm run qa:v11`. Incluyen los asientos, las cámaras, el equipo y los peatones. Consultá el [informe de pruebas con capturas](qa/hallazgos-2026-12-15-v11.md) para ver el alcance y las limitaciones.

Las pruebas de la versión 9 están en `npm run qa:v9`. Usan Chrome y la compilación previa de `build:web`. Para incluir colectivo, McDonald’s y subte con dos jugadores, ejecutá `node qa/amigos-web.mjs --extras` por separado. Las dos instancias 3D pueden exigir bastante memoria. Ejecutá los recorridos de navegador de a uno.

Con Vercel CLI y el proyecto vinculado, entrá a `web-release` y ejecutá `vercel deploy --prod` desde allí. Si trabajás desde una copia nueva, primero vinculá esa carpeta al proyecto existente `buenos-aires-3d` con `vercel link`. El enlace de producción apunta a la última publicación. Los cambios locales requieren volver a compilar y publicar.

