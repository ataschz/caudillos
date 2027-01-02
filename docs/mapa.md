# El mapa

El relieve se pinta una sola vez, fuera del juego, a partir de datos abiertos. El resultado va en el repositorio y lo sirve nuestro sitio: nadie le pide nada a un proveedor de mapas mientras juega.

La tabla de casillas (provincias, tipo de tierra y ciudades) sigue siendo [reglas/country.blood](../reglas/country.blood), de 228 × 248. Cada casilla mide 0,125° por 0,11°, unos 12 km de lado, y la esquina de arriba a la izquierda está en 74,6° O y 14,2° S. El relieve se dibuja debajo de ella y no cambia ninguna regla.

## Fuentes y licencias

| Dato                               | Fuente                            | Licencia                                   | Qué pide                                                      |
| ---------------------------------- | --------------------------------- | ------------------------------------------ | ------------------------------------------------------------- |
| Alturas                            | Copernicus DEM GLO-90             | Licencia de Copernicus, libre y sin cargo  | El aviso de DLR, Airbus, la Unión Europea y ESA               |
| Pastos, montes, bañados y agua     | ESA WorldCover 2021 v200          | CC BY 4.0                                  | Crédito, enlace a la licencia y decir que hay cambios         |
| Regiones naturales                 | Ecoregions2017, de RESOLVE        | CC BY 4.0                                  | Lo mismo                                                      |
| Ríos                               | HydroRIVERS 1.0                   | Licencia de HydroSHEDS 1, uso comercial sí | El párrafo de WWF en la documentación y no repartir los datos |
| Represas que se sacan              | HydroLAKES 1.0                    | CC BY 4.0                                  | Crédito, enlace a la licencia y decir que hay cambios         |
| Límites, costas y salares de apoyo | Natural Earth, a escala 1:10 mill | Dominio público                            | Nada                                                          |

Los avisos, palabra por palabra, están en [juego/public/mapa.html](../juego/public/mapa.html), que se publica en `/mapa` y se abre desde **Fuentes del mapa**, en el mapa del juego. Si se cambia una fuente, hay que cambiar esa página.

Los datos originales no están en el repositorio. La licencia de HydroSHEDS no deja repartirlos sueltos. Lo que se publica son ríos simplificados, unidos y recortados, dentro del juego. Quien reciba el juego queda alcanzado por la misma condición: no puede sacar esa parte del mapa para repartirla aparte ni para reconstruir los datos originales. Está dicho también en [LICENSE-ARTE.md](../LICENSE-ARTE.md) y en la página de fuentes.

## Qué se corrigió para 1829

- Los cultivos y las ciudades de hoy se cambian por lo que crecía en esa región: pasto en las Pampas, monte en el espinal, quebracho en el Chaco, selva en el Paranaense.
- Los 128 embalses de la zona se borran y el río vuelve a su cauce.
- Las provincias siguen la tabla del juego. La frontera con la tierra adentro ondula a mano: nadie la había medido.
- Buenos Aires llega por la costa hasta Bahía Blanca, donde hubo un fuerte desde 1828, y no más al sur ni a las Salinas Grandes. Hasta el 2026-12-28 terminaba cerca de Tandil. Buena parte de esa franja es tierra de los pampas, y la ficha de cada casilla lo sigue diciendo ([pueblos.md](pueblos.md)).

Los ríos y las lagunas son los de hoy. No se corrigieron cauces que se movieron en dos siglos, como los del Pilcomayo o el Bermejo.

## Cómo se vuelve a pintar

Los pasos están en [juego/tools/relieve](../juego/tools/relieve). Necesitan Python 3.12 con `numpy scipy rasterio shapely pyshp contourpy pillow numba`, unos 6 GB de disco y 16 GB de memoria.

```sh
python datos.py  <carpeta>                          # baja las fuentes
python capas.py  <carpeta>                          # las lleva a nuestra grilla
python lineas.py <carpeta> <Natural Earth> <salida>  # agua, ríos y fronteras
python pintar.py <carpeta> <salida>                 # pinta y corta los cuadros
python celdas.py <carpeta>                          # la tabla de cada casilla
```

`prueba.py` pinta muestras de seis lugares para probar un cambio de color sin esperar todo el mapa. `pintar.py … cortar` vuelve a cortar sin pintar.

La salida va a `juego/public/caudillos/mapa/<número>/`. El navegador la guarda para siempre, así que una pintura nueva lleva un número nuevo: se cambia también en `AT`, al principio de [juego/src/terreno.js](../juego/src/terreno.js). Las líneas van aparte, en `lineas-<número>/`, y su número está en `LINES`: así un cambio de frontera no obliga a bajar de nuevo la pintura.

## Cómo se dibuja

- **Cuadros** de 512 píxeles a 8, 16, 32 y 64 píxeles por casilla. Se elige el que alcanza para la nitidez de la pantalla. Lo más cerca que se llega es a 64 píxeles por casilla (`NEAREST` en `mapa.js`); de 40 en adelante también crecen los íconos, los ríos y los caminos. Los que son puro mar no existen y están anotados en `juego/art/mapa-faltan.json`.
- **Líneas**: orillas, ríos y fronteras son curvas, no imagen, y se trazan a la resolución de cada pantalla. Hay tres juegos, de menos a más detalle.
- **Bloques**: el fondo se arma una vez en bloques de 256 píxeles de pantalla. Mover el mapa sólo los copia, y quieto no se dibuja nada.

Los caminos entran con `chart.ground.lay(caminos)`, una lista de listas de casillas `[x, y]`. Quedan dibujados como curvas sobre el relieve, debajo de los pueblos.

## La tabla de cada casilla

[docs/celdas.json](celdas.json) dice cómo es de verdad el terreno de cada casilla, para ponerle precio a los caminos. Las listas van fila por fila, desde el noroeste: la casilla `x, y` es la número `x + y * 228`.

| Campo    | Qué es                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------ |
| `alto`   | Altura media, en decenas de metros                                                                     |
| `cuesta` | Pendiente media, en porcentaje. La mitad del país está abajo de 2,5 y la cordillera pasa los 20        |
| `agua`   | Parte cubierta por agua abierta, en porcentaje                                                         |
| `rio`    | 0 nada, 1 arroyo, 2 río con vado, 3 río grande, 4 río ancho que se cruza en bote. Según el caudal      |
| `pasos`  | `[x, y, metros]` de los 31 lugares más bajos por donde se cruzan los Andes, calculados con las alturas |

Con esta tabla se ponen los pasos de los ríos, una sola vez y fuera del juego: ver [caminos.md](caminos.md).
