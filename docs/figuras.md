# Figuras 3D: el contrato

Las personas, los caballos y los animales se dibujan como modelos con esqueleto en tiempo real, para que se muevan a los cuadros que dé la pantalla. El terreno y los edificios siguen siendo imágenes renderizadas en Blender. Este documento es el acuerdo entre quien hace los modelos y quien los dibuja.

## Archivos

- Uno por figura: `juego/public/caudillos/figuras/<nombre>.glb`, glTF 2.0 binario, sin extensiones obligatorias ni compresión de malla.
- Los guiones que los generan van en `juego/art/figuras/` y se ejecutan con Blender 4.5 sin ventana. Todo tiene que poder rehacerse desde ahí.
- Personas: `lancero`, `fusilero`, `peon`, `jinete` (solo la persona montada), `lanza` (montada, los guerreros de las naciones indígenas), `coracero` (montado), `veterano`, `colorado` (montado), `litoral` y `montonero` (la tropa distinguida de cada facción), `caudillo` (montado, más vistoso), `vecino`, `paisano`, `mujer`, `cura`.
- Animales: `caballo`, `vaca`, `buey`, `oveja`, `perro`, `gallina`, `nandu`.
- Peso total de la carpeta: 7,5 MB como máximo, y las personas 4,5 MB. Cada modelo se baja recién cuando hace falta: `lanza` solo en la batalla contra un malón, y la tropa distinguida de una facción solo cuando esa facción pelea.

## Malla

- Una malla con dos niveles: `<nombre>_0`, hasta 3.500 triángulos (caballo, vaca y buey hasta 4.500), y `<nombre>_1`, hasta 900. Las dos comparten esqueleto, textura y material.
- Atributos: `POSITION`, `NORMAL`, `TEXCOORD_0`, `COLOR_0`, `JOINTS_0`, `WEIGHTS_0`. Hasta 4 huesos por vértice y hasta 48 huesos.
- `COLOR_0` no es un color: **R** es cuánto se tiñe con el color de la facción, **G** cuánto se tiñe con el pelaje o la ropa, **B** es la oclusión ambiental horneada (1 es luz plena). **A** es 1 en telas y piel, y 0 en el metal, que refleja el cielo y el sol.
- Un solo material con una textura de color base de 512 × 512 (1024 si hace falta para el caballo) en WebP o JPEG, embebida. Lo que se tiñe va en gris claro neutro, con sus arrugas, costuras y desgaste.

## Escala y ejes

- Y hacia arriba, el frente mira a **+Z**, los pies en `y = 0`, centrada en el origen.
- Una unidad del juego es una unidad del modelo. Alturas actuales, para no romper las proporciones con los edificios: persona a pie 1,55 a 1,75; jinete montado 2,25. Al dibujar se achican: al 60 % en los pueblos (`BODY` en `vida.js`) y al 92 % en batalla (`TROOPER` en `elenco.js`), donde tienen que leerse de lejos. En el pueblo nadie es más alto que una puerta.
- Las proporciones no son las reales: la cabeza, las manos, las botas y la punta de las armas son más grandes, y la luz pintada baja de la cabeza a los pies. Lo hace `art/figuras/estampa.mjs`, el último paso de cada persona y del caballo, una sola vez por modelo.
- La cámara es ortográfica y no gira. En pantalla, `arriba = 0,733·y − 0,680·z`. Una persona mide entre 60 y 130 píxeles: importan la silueta, los volúmenes y el contraste, no los detalles menores a 2 cm.

## Movimiento

- Animaciones horneadas a 30 cuadros por segundo, sin desplazar la raíz. Los nombres son exactos.
- Ciclos: `idle` (3 a 5 s, respira, cambia el peso, mira), `walk`, `run`, `guard` (la espera entre dos golpes, con el arma lista), `brace` (el lancero, rodilla en tierra contra un caballo que viene), `charge` (el galope de un jinete que carga, con `stride` como `run`), `work`, `pick` (el pico llega a la roca a 0,43 s), `chop` (el hacha llega al tronco al mismo tiempo), y los de la sierra, `saw`, `above` y `below`, que duran 1,6 s. El primer cuadro y el último coinciden.
- Una pista que cambia despacio guarda menos cuadros: `glb.py` saca los que sobran y al leerla se completan en línea recta.
- Una sola vez: `attack` y `attack2` (dos golpes distintos, los dos llegan a 0,35 s; `actuar.js` los alterna), `shoot` (el disparo sale a 0,1 s, incluye el retroceso), `reload`, `hurt` (0,35 s), `die` (termina quieto en el suelo), `cheer`.
- `extras.stride` en la animación `walk` y `run`: cuántas unidades avanza un ciclo entero. Hoy son 1,12 a pie y 1,9 a caballo. Los pies no pueden patinar.
- Quién tiene qué:

| Figura                               | Animaciones                                              |
| ------------------------------------ | -------------------------------------------------------- |
| lancero                              | idle walk run guard brace attack attack2 hurt die cheer  |
| fusilero                             | idle walk run guard shoot reload attack hurt die cheer   |
| peon                                 | idle walk run work pick chop saw above below hurt die    |
| lanza                                | idle walk run guard attack attack2 hurt die cheer        |
| jinete, coracero, colorado, caudillo | idle walk run guard charge attack attack2 hurt die cheer |
| vecino, paisano, mujer, cura         | idle walk                                                |
| caballo                              | idle walk run graze hurt die                             |
| vaca, oveja, gallina, nandu          | idle walk graze (vaca además lie)                        |
| buey, perro                          | idle walk                                                |

## Montar

`caballo` tiene un hueso `silla` en el lugar del asiento, con el frente en +Z. El origen de `jinete`, `lanza` y `caudillo` es ese asiento, no el suelo. Quien dibuja pone la figura en el hueso y usa la misma fase en `walk` y `run`: el instante 0 es el mismo apoyo del casco delantero izquierdo.

## Galas

Cada facción tiene una tropa en la que es mejor, con figura propia (`PRIDE` en [elenco.js](../juego/src/elenco.js)). Además, en batalla cada tropa muestra las armas y la ropa que hizo la herrería de su bando, de 0 a 3: el 1 suma detalles blancos, el 2 dorados, y el 3 capa y bandera, o una mochila cargada en los fusileros. Las reglas ya guardan esos dos números, y lo que se ve no los cambia.

- `gala-<figura>.glb` son piezas que se ponen encima de la figura y cuelgan de sus mismos huesos, en el mismo orden. No trae movimientos. Las hace [galas.mjs](../juego/art/figuras/galas.mjs).
- Cada malla dice en `extras.galas` qué tramos de sus índices se usan: `kind` (`armas` o `ropa`), de qué nivel a cuál (`min`, `max`) y para quién (`own`: 1 la tropa propia, 0 las demás, −1 todas).
- Se bajan recién cuando alguien las lleva puestas, y no suman poses: es un dibujo más con los mismos huesos.
- El recuadro de cada figura se agranda justo lo que ocupa lo que lleva puesto.
- Las tienen todas las tropas, el caudillo y el caballo. El `peon` y los guerreros de otras naciones, no. Con gráficos livianos las tropas son imágenes, y ahí no se ven.

## Cómo se dibujan

- [juego/src/glb.js](../juego/src/glb.js) lee el archivo, [esqueleto.js](../juego/src/esqueleto.js) hornea y mezcla los movimientos, [actuar.js](../juego/src/actuar.js) elige cuál toca según lo que pasa en las reglas, [elenco.js](../juego/src/elenco.js) dice qué modelos forman cada figura y [figuras.js](../juego/src/figuras.js) dibuja.
- Cada figura se dibuja en una celda de una imagen compartida, con profundidad y cuatro muestras por píxel, y esa celda entra en la misma cola que las demás imágenes. Así se ordena bien con árboles y edificios sin que ellos tengan profundidad.
- Las sombras salen de un solo mapa visto desde el sol. Cada punto del suelo se oscurece una vez, por más gente que se amontone.
- Si falta un modelo, esa figura se sigue viendo con su imagen de antes. Los modelos se piden recién cuando hacen falta.
- La vista liviana usa siempre el nivel `_1` y un mapa de sombras más chico.
- `carreta.glb` y `arado.glb` los hace [juego/tools/carreta.mjs](../juego/tools/carreta.mjs). Son un esqueleto más: el eje de las ruedas gira con `walk`, y los bueyes caminan aparte.
- Para probar sin los modelos de verdad: `node tools/figuras-prueba.mjs <carpeta vacía>` desde `juego/` arma muñecos que cumplen este contrato.

## Quién trabaja en el campo

`vida.js` reparte a la gente por lugar y por tipo de obra: `workOf(lugar, tierra)` de [plano.js](../juego/src/plano.js) dice qué se trabaja en cada uno de los diez lugares. Con más de seis lugares trabajados, cada uno muestra menos manos, para que el campo lleno cueste casi lo mismo que antes. Los arrieros de la vaquería son la figura `jinete` con ropa de vecino (`go: "herd"`), no hay un modelo aparte.

El peón lleva un zapapico: carpe con la azada (`work`) y, frente a la roca de la mina o la cantera, pega con la punta (`pick`). El hachero usa el mismo mango con otra cabeza (`chop`): el zapapico y el hacha tienen un hueso cada uno, y cada ciclo achica a cero el que no usa. A `crew` se le pasa el color de la roca, y [aire.js](../juego/src/aire.js) suelta polvo y esquirlas de ese color en cada golpe. Trabajan de costado, para que el golpe no lo tape la espalda.

Para aserrar deja el zapapico: esos ciclos achican su hueso a cero. `saw` es de dos frente a frente, `above` va parado sobre el tronco alto y `below` debajo. Las manos hacen un vaivén de 23 cm para cada lado y la hoja es una imagen aparte que mueve `show`, en [vida.js](../juego/src/vida.js), con el mismo reloj (`beat`). Sin figuras se dibuja la sierra de antes, con su gente en la imagen.

## El barrio

El pueblo crece solo con su población. No hay reglas de por medio: ni el motor ni el servidor saben que existe.

- [barrio.js](../juego/src/barrio.js) traza una sola vez, por mapa y por pueblo, todo lo que ese lugar podría llegar a ser: calles en damero, lotes y el orden en que se ocupan, de la plaza hacia afuera. Mostrar un pueblo es mostrar los primeros lotes de esa lista, así que una casa nueva nunca mueve a las demás. Cambiar el trazado mueve las casas de todos los pueblos que ya existen.
- `census` pasa de números a lo que se ve. Hay un techo cada 6,5 personas, contando la tropa, hasta 121. Quedan en pie las casas de la población actual o las del 60 % del lugar que hay, lo que sea mayor; las que sobran se dibujan sin humo, sin gallinas y con yuyos en la puerta. En el río, la sierra y las lagunas entran menos casas (entre 83 y 88, contra 116 en el llano) y las últimas tienen más gente.
- En la calle se ven hasta 116 vecinos con gráficos completos, 60 con livianos y 38 con mínimos. Cuántos son chicos, mayores, mujeres y hombres sale de las edades reales de ese pueblo. Cada uno tiene su casa, entra un rato y vuelve a salir. Los chicos juegan en grupos de cuatro.
- Una casa que aparece mientras alguien mira se levanta en cinco segundos y medio. Con movimiento reducido aparece hecha.
- `Life.plan` dice cómo se pinta el suelo. Su clave solo cambia cuando se abre un lote, porque pintarlo es lo más caro de armar un pueblo.
- Las casas no son obstáculos en ninguna batalla: las batallas no usan `Life`. La gente del pueblo sí las rodea.
- La cámara del pueblo se aleja hasta 0,46 (`FARTHEST` en `mundo.js`) y la de las batallas sigue en 0,62 (`LEAST` en `camara.js`). Alrededor hay campo dibujado hasta `WILDS`, en `terrain.js`, y de ahí sale hasta dónde se puede arrastrar.
