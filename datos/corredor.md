# Corredor Constitución

El mapa incorpora el trazado de las calles entre Rivadavia y la terminal de Constitución, con un ancho jugable de unas tres cuadras a cada lado de la 9 de Julio. Cada segmento de calle y cada plaza importada se proyectan con el mismo origen y rotación que el [mapa del centro](../map.mjs). Algunas veredas y detalles de calzada se ensanchan para jugar. Se omiten ramales elevados que requerirían un segundo nivel transitable. Los lotes genéricos proceden de subdividir el espacio entre las calles y las plazas con una semilla fija.

Las calles del [extracto de OpenStreetMap](https://www.openstreetmap.org/#map=15/-34.6168/-58.3822) y los lotes derivados en [corredor.json](../src/corredor.json) se distribuyen bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), © [colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright). La capa del juego muestra ese crédito en el mapa.

## Referencias de arquitectura

- El [ex Ministerio de Obras Públicas](https://www.argentina.gob.ar/ex-ministerio-de-obras-y-servicios-publicos) conserva el volumen escalonado y el mural del micrófono sobre su fachada norte. El relieve se dibujó con geometría propia guiada por la foto del usuario y el [circuito de turismo de la ciudad](https://cdn2.buenosaires.gob.ar/turismo/TurismoEnBarrios_BarrioCascoHistoricoCircuito1.pdf).
- La [UADE](https://www.uade.edu.ar/contacto/) se ubica en Lima 757. La fachada, el ingreso y la volumetría son modelos exteriores propios basados en [referencias del campus](https://oficinaurbana.com.ar/project/la-nave-uade-2/).
- [Estación Plaza Constitución](https://www.argentina.gob.ar/capital-humano/cultura/monumentos/estacion-plaza-constitucion). El modelo representa el frente sobre Brasil, su composición con mansardas, el hall con bóveda de cañón y una parte del área de andenes. La planta y la ornamentación son interpretaciones. Se consultaron los [planos y fotos de BMA](https://bmaestudio.com.ar/proyectos/estacion-constitucion-2/).

## Regeneración del trazado

El juego ya incluye el resultado, así que puede funcionar sin consultar OpenStreetMap en línea. Para regenerarlo desde la raíz, descargá el extracto, instalá la dependencia de procesamiento en `backups/geo` y ejecutá el generador. El resultado puede variar al actualizarse los datos de origen.

```powershell
Invoke-WebRequest -Uri "https://api.openstreetmap.org/api/0.6/map.json?bbox=-58.3898,-34.6341,-58.3729,-34.6079" -OutFile backups/corredor-osm.json
npm.cmd install --prefix backups/geo --no-audit --no-fund --ignore-scripts polygon-clipping@0.15.7
node datos/corredor.mjs
```
