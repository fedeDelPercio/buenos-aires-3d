# Estación Lanús

La zona jugable tiene 470 por 460 metros, con un margen escénico alrededor. El punto de referencia está en 34,70739° S y 58,39060° O. La geometría de las calles y la orientación del ferrocarril se basan en [OpenStreetMap](https://www.openstreetmap.org/#map=17/-34.70739/-58.39060). La base derivada en [src/lanus.json](../src/lanus.json) se ofrece bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), © [colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright).

El [municipio de Lanús](https://www.lanus.gob.ar/noticias/3625-primera-etapa-de-apertura-de-la-nueva-estacion-lanus-darsenas-i-y-ii) documenta las dársenas y sus líneas. [El Diario Sur](https://www.eldiariosur.com/lanus/2021/11/12/lanus-reabren-las-rampas-para-discapacitados-en-la-estacion-50522.html) documenta las rampas peatonales. Para la silueta y los colores del tren se consultaron imágenes de la [estación](https://es.wikipedia.org/wiki/Estaci%C3%B3n_Lan%C3%BAs) y el [material rodante del Roca](https://leivag1991vehicles.blogspot.com/2025/01/1564-trenes-csr-zhuzhou-del-roca.html).

La estación, las escaleras y el paso peatonal son modelos propios con medidas adaptadas al juego. Se ensanchó la vereda del este para alojar los dos cruces. El tren anima llegada, detención, puertas y salida. La zona de vías queda fuera del recorrido peatonal. Las fachadas comerciales, las paradas, los recorridos vehiculares y el mobiliario son interpretaciones. El Bingo se ubicó sobre Hipólito Yrigoyen al 4400. Las Pampas es un local interpretado en la vereda de enfrente cuya identidad y dirección no se pudieron verificar. Los lotes de relleno surgen de dividir manzanas con una semilla fija.

## Regeneración opcional

El juego ya incluye el resultado. Para actualizarlo desde la raíz del repositorio con PowerShell, ejecutá estas instrucciones. La descarga de OSM puede diferir del extracto original si se editó el mapa.

```powershell
New-Item -ItemType Directory -Force -Path backups/geo
Invoke-WebRequest -Uri "https://api.openstreetmap.org/api/0.6/map.json?bbox=-58.39485,-34.71145,-58.38665,-34.70355" -OutFile backups/lanus-osm.json
npm.cmd install --prefix backups/geo --no-audit --no-fund --ignore-scripts polygon-clipping@0.15.7
node datos/lanus.mjs
```

Las coordenadas del archivo están en metros, con X al este y Z hacia el sur. El juego suma 3600 a Z para separar ambos mapas en una misma sala. Las superficies transitables, los destinos y las alturas de los pasos están en [lanusPlano.js](../src/lanusPlano.js).
