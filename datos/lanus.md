# Estación Lanús

La zona inicial de la estación abarcaba 470 por 460 metros. La ampliación mantiene sus cruces peatonales y extiende el área de juego por 25 de Mayo hasta Gobernador Carlos Casares y por Hipólito Yrigoyen hasta Intendente Manuel Quindimil. Los límites jugables cubren aproximadamente 1,65 por 1,63 km. La calle Quindimil también figura como ex Máximo Paz en [documentos del Municipio de Lanús](https://turnoscav.lanus.gob.ar/contenido/normas/documentos/decreto-0810-21-20230410111248.pdf#page=1).

El punto de referencia está en 34,70739° S y 58,39060° O. La geometría de las calles y la orientación del ferrocarril se basan en [OpenStreetMap](https://www.openstreetmap.org/#map=15/-34.7023/-58.3976). Las bases derivadas [src/lanus.json](../src/lanus.json) y [src/lanusOeste.json](../src/lanusOeste.json) se ofrecen bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), © [colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright).

El [municipio de Lanús](https://www.lanus.gob.ar/noticias/3625-primera-etapa-de-apertura-de-la-nueva-estacion-lanus-darsenas-i-y-ii) documenta las dársenas y sus líneas. [El Diario Sur](https://www.eldiariosur.com/lanus/2021/11/12/lanus-reabren-las-rampas-para-discapacitados-en-la-estacion-50522.html) documenta las rampas peatonales. Para la silueta y los colores del tren se consultaron imágenes de la [estación](https://es.wikipedia.org/wiki/Estaci%C3%B3n_Lan%C3%BAs) y el [material rodante del Roca](https://leivag1991vehicles.blogspot.com/2025/01/1564-trenes-csr-zhuzhou-del-roca.html).

La estación, las escaleras y el paso peatonal son modelos propios con medidas adaptadas al juego. Se ensanchó la vereda del este para alojar los dos cruces. El tren anima llegada, detención, puertas y salida. Las fachadas comerciales, las paradas, los recorridos vehiculares y el mobiliario son interpretaciones. El Bingo se ubicó sobre Hipólito Yrigoyen al 4400. Las Pampas es un local interpretado en la vereda de enfrente cuya identidad y dirección no se pudieron verificar. Los lotes de relleno surgen de dividir manzanas con una semilla fija. La ampliación conserva las distancias de las calles y simplifica el trazado del viaducto a nivel de calzada.

## Regeneración opcional

El juego ya incluye el resultado. Para actualizarlo desde la raíz del repositorio con PowerShell, ejecutá estas instrucciones. La descarga de OSM puede diferir del extracto original si se editó el mapa.

```powershell
New-Item -ItemType Directory -Force -Path backups/geo
Invoke-WebRequest -Uri "https://api.openstreetmap.org/api/0.6/map.json?bbox=-58.39485,-34.71145,-58.38665,-34.70355" -OutFile backups/lanus-osm.json
Invoke-WebRequest -Uri "https://api.openstreetmap.org/api/0.6/map.json?bbox=-58.4155,-34.7190,-58.3940,-34.7045" -OutFile backups/lanus-oeste-osm.json
Invoke-WebRequest -Uri "https://api.openstreetmap.org/api/0.6/map.json?bbox=-58.4110,-34.7050,-58.3885,-34.6916" -OutFile backups/lanus-norte-osm.json
npm.cmd install --prefix backups/geo --no-audit --no-fund --ignore-scripts polygon-clipping@0.15.7
node datos/lanus.mjs
node datos/lanus-oeste.mjs
```

Las coordenadas de ambos archivos están en metros, con X al este y Z hacia el sur. El juego suma 4600 a Z para separar ambos mapas en una misma sala. Las superficies transitables, los destinos y las alturas de los pasos están en [lanusPlano.js](../src/lanusPlano.js).
