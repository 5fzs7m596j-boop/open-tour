# Buscadores y asistentes

Ningún cambio técnico garantiza la primera página. Esto deja la web en condiciones de competir. El resto depende del contenido, de los enlaces y del tiempo.

## Hecho en el código

- Una página por ciudad, paseo y lugar, legible sin JavaScript, con título, descripción y dirección propios.
- Datos estructurados: `TouristDestination`, `TouristAttraction`, `TouristTrip`, `Article` con citas, migas y responsable.
- Seis idiomas, cada uno con sus direcciones traducidas y `hreflang` recíproco. Quien llega con otro idioma va a inglés por defecto.
- Sitemap, dirección canónica, imagen para compartir y enlaces entre páginas.
- Respuesta directa en el primer párrafo, preguntas frecuentes visibles y fuentes al pie, que es lo que un asistente puede citar.
- Copia en Markdown de cada página, `llms.txt` y API. `robots.txt` deja pasar a todos los rastreadores.
- Compilación que impide romper direcciones publicadas.

`llms.txt` es una convención reciente. No está demostrado que mejore la posición en ningún asistente. Cuesta poco y sirve a los agentes.

## Dos tipos de página

En Pages se planifica la salida con horarios, planos y juegos. Las fichas del lector ofrecen los relatos, sus fuentes y el acceso al mapa. Cada una debe apuntar a su propia dirección canónica mientras responda a una necesidad distinta. Por ejemplo, la [guía de Segovia](https://5fzs7m596j-boop.github.io/open-tour/segovia/) ayuda a elegir el recorrido y la [ficha de El viaje del agua](https://tour.jorgemartinllorente.com/segovia/paseos/el-viaje-del-agua/) presenta sus paradas.

El lector conserva seis portadas enlazadas entre sí por idioma. Una entrada como `/en/?via=guia#/segovia/agua` identifica la procedencia al abrir el mapa y declara `/en/` como canónica. La [redirección anterior](https://freeselftour.webs-en-revision.workers.dev/) sigue atendiendo los QR impresos. No atribuirle las visitas al dominio nuevo. No utilizar la clave de IndexNow de Pages fuera de su ruta.

## Páginas públicas de Freeselftour

La [portada](https://5fzs7m596j-boop.github.io/open-tour/) en seis idiomas, las cuatro guías de ciudad en español, las de Segovia en inglés y francés, el juego del Acueducto en los tres idiomas, la visita a la Casa de los Picos y el juego familiar en español se publican desde la raíz de `main` en GitHub Pages. El [mapa del sitio](https://5fzs7m596j-boop.github.io/open-tour/sitemap.xml) incluye las direcciones canónicas. Los enlaces a cada paseo abren la beta de Cloudflare, que conserva `noindex` mientras no tenga dominio definitivo.

Al cambiar un paseo, contrasta la guía con el catálogo activo. Ejecuta `npm test` para comprobar los nombres, el orden y los minutos de visita frente a los archivos del repositorio. Revisa también los avisos temporales, en especial las [obras del funicular de Salzburgo](https://www.salzburg.info/en/travel-info/infos/festung-hohensalzburg_az_7955) en invierno de 2027.

Tras comprobar el despliegue, se puede solicitar el rastreo de las páginas nuevas o modificadas con [IndexNow](https://www.indexnow.org/documentation). El archivo de verificación es público. Indica como `keyLocation` la dirección `https://5fzs7m596j-boop.github.io/open-tour/a8798b88e49449ca946cda1d49723b87.txt`. Su ámbito se limita a `/open-tour/`. Incluye solo las URL canónicas afectadas, sin fragmentos, parámetros ni datos de visitantes. Una respuesta 200 o 202 acredita la recepción de la solicitud. Para saber si hay visitas desde buscadores hacen falta datos de tráfico.

La [guía de Ségovie](https://5fzs7m596j-boop.github.io/open-tour/fr/segovia/) da continuidad a la portada y los relatos en francés. Se priorizó por el peso de Francia entre los mercados extranjeros de pernoctación del [balance de Turismo de Segovia](https://www.turismodesegovia.com/en/node/20023). El país de procedencia no permite inferir el idioma de cada visitante ni el volumen de búsquedas. Para evaluar el resultado, comprobar las impresiones y los clics de las dos URL nuevas en Search Console y contrastar las aperturas de los paseos en francés.

## Las marcas del Acueducto

La lectura del Azoguejo en [español](https://5fzs7m596j-boop.github.io/open-tour/segovia/agujeros-acueducto/), [inglés](https://5fzs7m596j-boop.github.io/open-tour/en/segovia/aqueduct-holes/) y [francés](https://5fzs7m596j-boop.github.io/open-tour/fr/segovia/trous-aqueduc/) enlaza al principio con la primera parada de El viaje del agua y al final con la segunda. Las tres páginas tienen enlaces recíprocos. El enlace del Postigo abre el plano sin marcar el Azoguejo como visitado. El juego de las letras usa `?via=piedras` para el Azoguejo y `?via=postigo` para la parada siguiente. Son dos etiquetas fijas que permiten comparar las aperturas sin identificar a los visitantes.

El dibujo en SVG es un ejemplo de dos letras que admiten los mismos anclajes. Conservar su carácter hipotético y la explicación en texto. Al revisar la pieza, distinguir las muescas de izado de los orificios de la inscripción y contrastar la propuesta de lectura con la evidencia de las cimentaciones. Las tres fuentes municipales están enlazadas junto a cada observación.

[Turismo de Segovia](https://www.turismodesegovia.com/es/acueducto/como-se-hizo) distingue los dos huecos de las tenazas de las hendiduras de ajuste en la arista del bloque. En la calle no se puede atribuir cada muesca con certeza.

El plano del Postigo muestra unos 350 m de `scripts/segovia-agua.json` hasta la plaza de la Reina Doña Juana. Los dos círculos sin número corresponden a las plazas del [inventario de 2016, placas 1 y 3](https://www.turismodesegovia.com/sites/default/files/Media/Files/2025-02/2016%20El%20Acueducto%20soterrado-cuadriptico%20ESP_0.pdf#page=2). Falta verificar las placas a pie. El [paseo municipal](https://www.turismodesegovia.com/es/paseos/barrio-de-los-caballeros) describe las calles en sentido inverso y recoge los dos nombres de la plaza de Adolfo Suárez, antes del Seminario.

Con el extracto de OpenStreetMap del plano imprimible, ejecutar `node scripts/segovia-map.mjs plano/fst22-osm.json --postigo > segovia/postigo.svg`. Revisar el giro de las escaleras y las cuatro etiquetas a tamaño de móvil. Mantener el crédito de OpenStreetMap y el enlace a la licencia ODbL.

## Casa de los Picos

La [visita de Juan Bravo, 33](https://5fzs7m596j-boop.github.io/open-tour/segovia/casa-de-los-picos/) propone comprobar una sola hilada desde la calle. La foto de Bernard Gagnon de 2009 permite distinguir nueve puntas a la izquierda de la puerta. En `segovia/casa-de-los-picos/index.html` los círculos usan coordenadas de la fotografía de 1280 × 1217. Mantener el crédito y la licencia. Si se cambia de foto, comprobar de nuevo cada marca.

Dos recuentos se citan por separado. [José María Martín Sánchez](https://eladelantado.com/opinion/tribuna/2021/10/07/cuantos-picos-tiene-la-casa-de-los-picos/) publicó 606 y contabilizó aparte los 24 soportes. [Wikipedia](https://es.wikipedia.org/w/index.php?title=Casa_de_los_Picos&oldid=166426617) recoge 617. Ninguno se presenta como inventario oficial. Comprobar la hilada desde la calle y localizar el escudo sobre el arco antes de documentar cualquier recuento nuevo.

El [folleto municipal, página 3](https://www.turismodesegovia.com/sites/default/files/Media/Files/2022-10/POR%20LOS%20PATIOS%20DE%20LA%20CIUDAD.pdf#page=3) describe cinco balcones y el [estudio de rejería de la Real Academia de San Quirce, página 61](https://realacademiadesanquirce.es/wp-content/uploads/2023/03/SAP-15-Rejas-de-Segovia-eddig.pdf#page=61) menciona cuatro. El relato invita a encontrar el escudo, sin fijar cuántas veces aparece. La corrección afecta solo al texto largo y mantiene la revisión de los paseos para conservar las visitas de sesión.

## Por la Calle Real sin subir al Postigo

En las guías de Segovia en [español](https://5fzs7m596j-boop.github.io/open-tour/segovia/#calle-real), [inglés](https://5fzs7m596j-boop.github.io/open-tour/en/segovia/#calle-real) y [francés](https://5fzs7m596j-boop.github.io/open-tour/fr/segovia/#calle-real), el plano del Azoguejo a la Plaza Mayor sigue unos 600 m por Cervantes, Juan Bravo e Isabel la Católica. Se genera con `scripts/segovia-layers.mjs` a partir del recorrido de vuelta en sentido inverso. [Turismo de Segovia](https://www.turismodesegovia.com/es/turismo-accesible/visitas-guiadas-accesibles) documenta el itinerario por la Calle Real. Antes de afirmar que el tramo completo es accesible, comprobar la pendiente, el pavimento, los bordillos y posibles desvíos sobre el terreno.

La actividad distingue las [esfinges de la plaza](https://www.turismodesegovia.com/es/plano-de-segovia) de las sirenas de los capiteles de San Martín. El posible origen del sobrenombre es una [hipótesis de L. Miguel Yuste Burgos, páginas 1 y 2](https://www.caminosdelromanico.com/gest/public/archivos_investigacions/15/10/la-plaza-de-las-sirenas-de-segovia_2.pdf).

Los enlaces con `?via=calle` abren la tercera o la cuarta parada del paseo al Alcázar. La aplicación conserva el itinerario de ocho paradas. El visitante puede revisar las pendientes o dejarlas como omitidas al terminar. Las posiciones y las visitas no se transmiten al seguir el enlace.

## Tiempo de ida y vuelta en Segovia

El comparador de [español](https://5fzs7m596j-boop.github.io/open-tour/segovia/#elegir), [inglés](https://5fzs7m596j-boop.github.io/open-tour/en/segovia/#elegir) y [francés](https://5fzs7m596j-boop.github.io/open-tour/fr/segovia/#elegir) funciona a 3 km/h sin JavaScript. Con el módulo local `segovia/tiempo.js` se puede cambiar el ritmo a 2 o 4 km/h. El ritmo es una hipótesis de planificación. No se registra ni se envía al abrir el paseo.

| Final | Ida | Ida y vuelta al Azoguejo | Minutos en paradas | Total a 3 km/h, con vuelta |
| --- | ---: | ---: | ---: | ---: |
| Postigo del Consuelo | 120 m | 230 m | 14 | 25 min |
| Plaza Mayor | 700 m | 1,3 km | 21 | 50 min |
| Jardines del Alcázar | 1,5 km | 2,8 km | 65 | 2 h 05 min |

Distancias sobre la red peatonal de © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0, del 28 de diciembre de 2026. Para Huellas se usa el primer tramo del plano y la bajada por las mismas escaleras. Para El viaje del agua, los 54 puntos de `scripts/segovia-agua.json` recorren las calles del [paseo soterrado](https://www.turismodesegovia.com/es/paseo-del-acueducto-soterrado) desde el Postigo por Conde Gazzola, Domingo de Soto, Ildefonso Rodríguez, Colón y Cronista Lecea. La ida comparte los primeros 11 puntos con el plano y termina en la misma referencia de la Plaza Mayor. La vuelta une esa referencia con el punto de índice 55 de `scripts/segovia-return.json` por la vía 807569378, unos 9,5 m, y sigue por la Calle Real. El trayecto largo utiliza la ida y la vuelta completas de los archivos GPS. Las líneas sobre el canal histórico no se usan para medir distancias.

El cálculo usa las distancias aproximadas que se muestran. La ida suma los minutos de visita del catálogo al tiempo de marcha. El regreso suma solo la marcha adicional. Cada trayecto se redondea hacia arriba a múltiplos de cinco minutos. No hay un cronometraje de campo ni se añaden tiempos a las etapas de la aplicación. El [Alcázar](https://www.alcazardesegovia.com/) estima otros 40 a 45 minutos para la visita por libre al Palacio y al Museo, sin la torre ni esperas.

Al cambiar el recorrido, revisar las ocho referencias, las escaleras y los dos accesos a la Plaza Mayor. Ejecutar `node --test tests/segovia-tiempo.test.mjs` y comprobar los tres ritmos en móvil. Desde las instrucciones de transporte, cada destino debe abrir el Azoguejo dentro del paseo elegido, en el idioma de la guía.

## Guardar un paseo para otro día

En las guías de Segovia en [español](https://5fzs7m596j-boop.github.io/open-tour/segovia/#guardar-agua), [inglés](https://5fzs7m596j-boop.github.io/open-tour/en/segovia/#guardar-agua) y [francés](https://5fzs7m596j-boop.github.io/open-tour/fr/segovia/#guardar-agua), cada ruta se puede abrir en el teléfono con un QR o desde un enlace para guardar en favoritos. El QR reproduce el botón de inicio de esa ruta. Estos accesos funcionan con JavaScript desactivado y sin cuenta. Los lugares visitados solo se conservan en la pestaña del paseo.

El módulo local `segovia/guardar.js` permite elegir una fecha y descargar un archivo [iCalendar](https://www.rfc-editor.org/rfc/rfc5545). Es un evento de día completo que deja libre la agenda y termina al empezar el día siguiente. No hay alarmas, invitados ni peticiones de red para generar el archivo. La fecha solo se incorpora al archivo local. Si el visitante decide importarlo, su aplicación de calendario se encarga de guardarlo. [Google Calendar admite la importación desde un ordenador](https://support.google.com/calendar/answer/37118?hl=es).

Al cambiar la ruta, revisar el nombre, las paradas y el punto de inicio en los tres idiomas. Para Huellas en la piedra y Del agua a la roca se usó `qrencode -t SVG --inline --svg-path --foreground=122d42 -m 4 -l M -o archivo.svg URL` con `shape-rendering="crispEdges"` en el SVG. El viaje del agua comparte el QR de la portada en cada idioma. Leer los nueve códigos desde la guía y abrir el evento con un lector independiente. Comprobar la primera parada, el idioma, las escaleras y el enlace de transporte.

## El plano de Segovia

La [guía española](https://5fzs7m596j-boop.github.io/open-tour/segovia/#plano), la [inglesa](https://5fzs7m596j-boop.github.io/open-tour/en/segovia/#plano) y la [francesa](https://5fzs7m596j-boop.github.io/open-tour/fr/segovia/#plano) incluyen una vista previa y un PDF de una hoja. Las portadas enlazan la sección y el PDF abre el paseo largo en el mismo idioma. Mantener los nombres de archivo para que sigan funcionando los enlaces guardados.

El plano usa datos de © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) bajo ODbL, consultados por Overpass con fecha de datos 28 de diciembre de 2026. La distancia estimada suma los segmentos del trazado peatonal entre ocho referencias exteriores, unos 1.510 m. Las posiciones del plano orientan hacia la calle y pueden diferir del centro del monumento en el catálogo. Las indicaciones del [paseo municipal](https://www.turismodesegovia.com/es/paseo-del-acueducto-al-alcazar) sirven de referencia. El plano no verifica accesibilidad ni horarios de los jardines.

Cuando cambien las paradas, los accesos o la URL de la guía, revisar los tres PDF, sus enlaces y sus vistas previas. Imprimir en A4, leer los códigos QR y comparar todas las paradas con el paseo cargado. Mantener la atribución junto a la imagen y dentro del PDF.

## Descargas para aplicaciones de mapas

Cada idioma ofrece un GPX 1.1 y un KML 2.2 para la ida y otro par para la vuelta. Una línea de 116 puntos une ocho referencias de calle en el orden del PDF. Es el recorrido del Acueducto al Alcázar, con escaleras entre los puntos 1 y 2 y un final en los jardines. La línea es orientativa y sigue pendiente de comprobación a pie. El receptor decide cómo representar las pistas y los enlaces.

La geometría de `scripts/segovia-track.json` procede del mismo trazado que el PDF, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), disponible bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Se han unido los siete tramos de `fst22route.json` conservando una sola copia de cada extremo compartido. Las parejas son longitud y latitud en WGS84. Los índices de paradas empiezan en cero. Las pistas y sus fuentes corresponden a `fst22tips.json` del kit del plano. No mover las referencias al centro de los edificios.

La [vuelta a pie](https://5fzs7m596j-boop.github.io/open-tour/segovia/#volver) sigue el [itinerario de Turismo de Segovia](https://www.turismodesegovia.com/es/paseo-del-acueducto-al-alcazar) en sentido inverso. Entre la Plaza Mayor y el Azoguejo desciende por la Calle Real. Evita las escaleras del Postigo y conserva los dos extremos del paseo de ida. Hay adoquines, pendientes y tramos de uso compartido. No se ha comprobado la accesibilidad a pie.

El archivo `scripts/segovia-return.json` contiene la atribución, las veinte vías de OpenStreetMap en orden, 94 puntos y tres referencias con indicaciones en cada idioma. El extracto de vías del 28 de diciembre de 2026 corresponde al plano del centro, con la misma licencia ODbL. La distancia estimada al sumar los tramos entre las referencias de los jardines y el Azoguejo es de 1,3 km. Se han usado tramos de uso peatonal y calles de convivencia con paso a pie. El tramo 1178530447 de Daoíz figura con paso peatonal permitido por el titular. Revisar la señalización y eventuales cortes antes de orientar sobre el terreno.

Al editar, mantener la correspondencia con el plano y el catálogo, ejecutar `node scripts/segovia-tracks.mjs` y `npm test`. Validar con los esquemas de [GPX](https://www.topografix.com/GPX/1/1/gpx.xsd) y [KML](https://schemas.opengis.net/kml/2.2.0/ogckml22.xsd). Importar los archivos descargados, comprobar el orden de los marcadores y abrir el primer y último relato de la ida en cada idioma. Los tres marcadores de vuelta deben abrir las instrucciones de regreso del idioma correspondiente. Regenerar el mapa de la vuelta con `scripts/segovia-layers.mjs`, como se indica a continuación. Los valores fijos `?via=gpx` y `?via=kml` permiten distinguir aperturas de los relatos si el lector conserva el enlace. No cuentan descargas ni confirman visitas.

## El canal y las ocho paradas

En las guías de Segovia en [español](https://5fzs7m596j-boop.github.io/open-tour/segovia/#acueducto-soterrado), [inglés](https://5fzs7m596j-boop.github.io/open-tour/en/segovia/#acueducto-soterrado) y [francés](https://5fzs7m596j-boop.github.io/open-tour/fr/segovia/#acueducto-soterrado), las capas usan el mismo plano del centro. La línea continua es una aproximación cartográfica a la [Madre del Agua](https://www.openstreetmap.org/way/1357728552). La discontinua une las ocho paradas del PDF pasando por Juan Bravo. Ambas proceden de datos de © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) bajo ODbL. La guía de tres paradas acaba en la Plaza Mayor.

Para regenerar las dos capas, ejecutar `node scripts/segovia-layers.mjs plano/fst22-osm.json plano/fst22route.json` desde la raíz con los datos del plano imprimible. El primer archivo es el extracto de vías con geometría. El segundo contiene los siete tramos en metros respecto a 40,95° N y 4,13° O. Revisar la coincidencia del fondo, los rótulos y las líneas en móvil. El filtro y los enlaces funcionan sin JavaScript.

Contrastar el [inventario de placas](https://www.turismodesegovia.com/sites/default/files/Media/Files/2025-02/2016%20El%20Acueducto%20soterrado-cuadriptico%20ESP_0.pdf#page=2) con el [plano municipal de 2025](https://www.turismodesegovia.com/sites/default/files/Media/Files/2026-01/2025_Acueducto_Pentad%C3%ADptico.pdf#page=1) y las [catas de 2023](https://segovia.es/area/obras-servicios-e-infraestructuras-municipales/actualidad/noticias/comienzan-las-obras-de-2). Pendiente de comprobación en la calle. Anotar marcas visibles y desvíos sin dar por supuesto que una placa indica la posición exacta del canal.

## Plano interactivo de Segovia

El mapa de la aplicación carga `/img/segovia-centro.svg` desde el propio sitio al abrir Segovia. Es un plano esquemático del centro, con el norte arriba. Los números representan paradas, los escalones llevan trazo discontinuo y la línea ocre representa la arquería. Las capas externas se solicitan solo si el lector las activa. Al perder la conexión, el plano ya cargado y los marcadores siguen visibles.

El lector incluye la geometría de `scripts/segovia-track.json`, `scripts/segovia-agua.json` y `scripts/segovia-return.json` en los seis idiomas. La línea verde discontinua sigue el itinerario exterior. En los tres paseos originales, el mapa, el aviso de llegada y los enlaces de navegación usan los puntos exteriores del GPX. Se conservan en el catálogo las coordenadas del monumento. En el Alcázar, el punto de llegada está unos 100 m antes del centro del edificio, en los jardines. En la Catedral la diferencia es de unos 45 m y en la Plaza Mayor de 27 m. Es una referencia aproximada sin comprobar a pie. Se oculta al mostrar la posición, la ruta calculada o el mapa externo. Si se altera la lista de paradas o sus coordenadas, la guía deja de ofrecer esta referencia.

En la última parada, **Volver al Azoguejo** muestra el plano sin conexión y los pasos a pie. La bajada del Postigo sigue la ida en sentido inverso. La vuelta de la Plaza Mayor usa el tramo final del recorrido desde el Alcázar. A 3 km/h, redondeando hacia arriba, son 5, 15 o 30 minutos según el punto de partida. En las guías, el tiempo de regreso se recalcula al cambiar el ritmo.

El [Patronato](https://www.alcazardesegovia.com/) confirma el acceso libre a los jardines con horario propio. El esgrafiado de la torre de Juan II se aprecia en las [figuras 10 y 11 de su estudio](https://www.alcazardesegovia.com/wp-content/uploads/2025/06/la_fortaleza_del_alcazar.pdf#page=24). Queda por comprobar desde dónde se distingue en la plaza. Si la verja está cerrada, no entrar. La plazuela de Juan Guas permite iniciar la vuelta por Daoíz. La misma alternativa sirve si se llega con una mascota. El Patronato indica que los perros guía pueden pasar y que el Alcázar no tiene consigna. El horario habitual de los jardines es independiente del palacio. Las tres guías enlazan las [condiciones de una consigna privada](https://segoviagoodlockers.com/condiciones-generales-de-uso/) en San Francisco, 3. Revisar los horarios, la dirección y las restricciones antes de cada cambio. No se garantiza disponibilidad. Comprobado el 29 de diciembre de 2026.

Para probar la ida, abre **Calles del paseo sin GPS** en el Postigo. En Huellas verás solo la subida por las escaleras. En el paseo largo, sigue Juan Bravo y comprueba la [verja de los jardines](https://www.alcazardesegovia.com/notas-de-prensa/restauracion-de-la-plaza-de-la-reina-victoria-eugenia.html). En El viaje del agua, comprueba el cruce de Obispo Gandásegui con Conde Gazzola y busca la primera placa en la antigua plaza del Seminario, hoy de Adolfo Suárez, junto a Domingo de Soto. La posición corresponde al [inventario de 2016](https://www.turismodesegovia.com/sites/default/files/Media/Files/2025-02/2016%20El%20Acueducto%20soterrado-cuadriptico%20ESP_0.pdf#page=2). La copia sin conexión incluye el listado y el trazo. No se crean tramos verificados ni se envían coordenadas al consultarlos.

Datos del 28 de diciembre de 2026 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), disponibles bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Para reproducir el plano, guardar como `extracto.json` el resultado completo de esta consulta en [Overpass Turbo](https://overpass-turbo.eu/). Conservar las etiquetas de acceso. Una consulta nueva cambiará los datos.

```overpass
[out:json][timeout:35][bbox:40.9457,-4.1353,40.95465,-4.1158];
(way[highway];way[waterway];way[natural=water];way[leisure~"park|garden"];
 way[landuse~"grass|forest|meadow"];way[natural~"wood|scrub"];
 way[historic];way[building~"church|cathedral|castle|religious"];);
out geom;
```

Ejecutar `node scripts/segovia-map.mjs extracto.json > apps/site/img/segovia-centro.svg`. El conversor proyecta las vías en Mercator y descarta accesos restringidos al dibujar las calles. Si cambia el área, ajustar también las esquinas de la imagen en `packages/maps/geo.mjs`. Revisar allí los rótulos, la referencia a la arquería en el conversor y la atribución visible en todos los tamaños. Probar los tres paseos, ampliar el mapa, activar y quitar las calles, cortar la red y cambiar de ciudad.

## De la estación al Azoguejo

Las seis portadas sitúan la primera parada con el punto del catálogo. La [guía de Segovia](https://5fzs7m596j-boop.github.io/open-tour/segovia/#llegar), su [versión inglesa](https://5fzs7m596j-boop.github.io/open-tour/en/segovia/#llegar) y su [versión francesa](https://5fzs7m596j-boop.github.io/open-tour/fr/segovia/#llegar) enlazan las fichas del operador. Revisar de nuevo ante cambios de líneas. Avanza identifica la parada 117 como Centro y el plano de la 12 como Av. Acueducto, distinta de Acueducto 3 (017). Retirar la nota de Nochevieja y Año Nuevo de las tres guías después del 1 de enero de 2027.

Las seis portadas distinguen los 14 minutos de marcha (700 m a 3 km/h) de los 21 minutos de visita. El lector indica solo estos últimos. Para reconocer la plaza, el [Centro de Recepción de Visitantes](https://www.turismodesegovia.com/es/contacto) está en el número 1 del Azoguejo. El punto verde señala la plaza, no una puerta concreta.

El plano de llegada marca un área orientativa para la línea 11. La ubicación de [Acueducto 3 en Avanza](https://segovia.avanzagrupo.com/web/segovia/detalleparada?busStop=17) y la del [nodo 3239511096](https://www.openstreetmap.org/node/3239511096) difieren unos 52 m. Para [Centro](https://segovia.avanzagrupo.com/web/segovia/detalleparada?busStop=117) la diferencia con el [nodo 8263734004](https://www.openstreetmap.org/node/8263734004) es de unos 3 m. La franja verde resalta la avenida del Acueducto. Los cruces peatonales y los postes siguen pendientes de comprobación en la calle.

Datos del 28 de diciembre de 2026 de © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) bajo ODbL 1.0. Guardar la respuesta de esta consulta Overpass en `extract.json` y ejecutar `node scripts/segovia-map.mjs extract.json --llegada > segovia/llegada.svg`. Al cambiar el encuadre o actualizar los datos, revisar las etiquetas, los marcadores y la escala.

```overpass
[out:json][timeout:35][bbox:40.94315,-4.1225,40.9498,-4.1152];
(way[highway];way[waterway];way[natural=water];way[leisure~"park|garden"];way[landuse~"grass|forest|meadow"];way[natural~"wood|scrub"];way[historic];way[building];node[highway=bus_stop];node[tourism=information];);
out geom;
```

## Las dos estaciones de tren de Segovia

Adif distingue [Segovia Guiomar](https://www.adif.es/w/08004-segovia-guiomar) de [Segovia](https://www.adif.es/w/12100-segovia) en la calle Obispo Quesada. Para la segunda, contrastar en la primera página de los planos de las líneas [8](https://segovia.avanzagrupo.com/documents/1496625/1566434/008.pdf) y [9](https://segovia.avanzagrupo.com/documents/1496625/1566434/009.pdf) las paradas de ida desde Estación Renfe (123) y vuelta desde Acueducto (021). La 9 usa la 021 en ambas direcciones. En la vuelta, comprobar que el autobús va hacia Puente de Hierro. La parada de regreso al tren es la 121. La 017 conecta con Guiomar por la 11.

El [plano del intercambiador de Moncloa](https://www.crtm.es/media/hyhdlchd/moncloa.pdf#page=1) agrupa Segovia y Salamanca en las dársenas 8, 9 y 14. Consultar las pantallas para cada salida.

## Últimos autobuses hacia Segovia-Guiomar

En `#guiomar`, los horarios de cada día se leen en la segunda página de los PDF de Avanza para las líneas [11](https://segovia.avanzagrupo.com/documents/1496625/1566434/011.pdf#page=2) y [12](https://segovia.avanzagrupo.com/documents/1496625/1566434/012.pdf#page=2). Revisados el 29 de diciembre de 2026. Seguir las columnas «Hacia Estación Ave». Las columnas de vuelta llevan al centro. La hora de fin de servicio tampoco indica cuándo pasa la línea 10 por el Alcázar.

En cada revisión de transporte, comprobar la última salida de cada línea para los tres tipos de día y sus llegadas previstas. Si cambia un dato, actualizar las tres guías, su fecha de revisión y `tests/segovia-tiempo.test.mjs`. Si no se puede verificar el horario, dejar los enlaces oficiales y quitar las horas. El aviso de Nochevieja es independiente de la tabla.

## Separar pruebas y uso externo

En [Workers Observability](https://developers.cloudflare.com/workers/observability/query-builder/) consultar solo agregados. Contar solicitudes de documento al host de la guía con método GET, respuesta 200 y ruta de portada de uno de los seis idiomas. Comparar el total con el subconjunto cuyo agente contiene HeadlessChrome. Excluir las pruebas automatizadas y las franjas de comprobación manual. No exportar registros individuales. Los fragmentos como `#/segovia/agua` solo se conocen en el navegador. Una carga de documento no acredita el inicio de un paseo, y una valoración voluntaria tampoco demuestra una visita física.

[Segovia con niños](https://5fzs7m596j-boop.github.io/open-tour/segovia/con-ninos/) permite resolver ocho pistas, también en papel. El QR lleva a la dirección canónica. Cada enlace al lector usa `?via=reto-` seguido del identificador público de la parada. Solo permite comprobar aperturas del lector. Jugar en la página, imprimirla o completar la palabra no transmite respuestas. Para revisar el juego, comprobar la secuencia, sus fuentes y el formato A4 sin soluciones, también tras revelar el final.

Los botones principales de las seis portadas y de las tres guías de Segovia usan `?via=portada` y `?via=guia` respectivamente. Los tres enlaces al Azoguejo en las instrucciones de transporte utilizan `?via=llegada`. Quien ya está en la plaza puede ir desde el plano de llegada a la primera parada con `?via=azoguejo`. El acceso directo del README lleva `?via=repo`. El juego de las letras usa `?via=piedras`. La última parada desde la guía del Alcázar usa `?via=torre`. La foto interactiva usa `?via=picos` y la ayuda sin cobertura usa `?via=plano`. El enlace del calendario usa `?via=agenda` y solo permite observar aperturas del paseo. La descarga y la importación quedan fuera del recuento. Son constantes públicas sin identificadores. No se añade código de analítica ni se envía la página de procedencia. Los QR impresos y los PDF para imprimir conservan la dirección anterior (`freeselftour.webs-en-revision.workers.dev`), que redirige con un 301 a `tour.jorgemartinllorente.com`.

Las tres fichas de itinerario usan `?via=itinerario-huellas`, `?via=itinerario-agua` y `?via=itinerario-alcazar` en español, inglés y francés. Los dos [miradores de Segovia](https://5fzs7m596j-boop.github.io/open-tour/segovia/#miradores) usan `?via=mirador`. En las portadas alemana, italiana y portuguesa se puede empezar el recorrido largo con `?via=alcazar`. Son indicadores de entrada. Las historias y correcciones pasan por revisión y nunca se deben copiar en los informes de captación.

Para comparar esos botones, filtrar los recuentos anteriores por `$workers.event.request.url` con cada valor literal de `?via=` y excluir las pruebas. No sumar recargas como personas. Quien copie la dirección de la barra puede arrastrar la etiqueta y quien utilice «Compartir» recibirá el enlace limpio. Para contrastar la búsqueda orgánica, consultar las impresiones y los clics en Search Console por separado.

## Pendiente en la aplicación

1. Verificar el despliegue de `OT_SITE` en la cuenta que sirve `tour.jorgemartinllorente.com`. El valor del repositorio solo se aplica al desplegar el Worker. Comprobar que `/robots.txt` indica el sitemap del lector, que cada página del sitemap tiene una sola canónica sin parámetros y que las herramientas internas y la API conservan `noindex`. El acceso privado sigue dependiendo de la autenticación.
2. Comprobar el último rastreo del sitemap en Google Search Console y las impresiones por consulta. Revisar la cobertura de Bing antes de repetir solicitudes de IndexNow.
3. Comprobar los paseos en la calle, con fotos propias. Es lo que más distingue a esta web de otras mil guías.
4. Mantener enlaces entre las guías, el catálogo y el README del proyecto.
5. Mirar cada mes en Search Console qué búsquedas traen visitas y ampliar esas páginas.

## Dónde competir primero

«Qué ver en Madrid» está copado por webs enormes. Es más realista empezar por búsquedas concretas: una leyenda, una curiosidad de un monumento, un paseo temático o una ciudad con menos competencia, como Segovia. Cada relato ya tiene su propio apartado para eso.

En otros idiomas la búsqueda cambia. Antes de ampliar una traducción, mira en Search Console qué escribe la gente en ese idioma. Y que la lea un nativo: una traducción automática sin revisar puede contar como contenido de poco valor.

Publicar cientos de ciudades generadas sin revisar perjudica: los buscadores penalizan el contenido masivo de poco valor. Mejor pocas y comprobadas.
