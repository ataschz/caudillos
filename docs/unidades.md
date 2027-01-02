# Unidades: milicia, línea, la de cada tierra y las doctrinas

El triángulo sigue siendo el de siempre: lancero le gana a jinete, jinete a fusilero y fusilero a lancero. Encima hay tres cosas nuevas: cada familia viene en milicia y en línea, cada tierra tiene su unidad y cada facción pelea a su manera. Los cañones quedan afuera del triángulo ([artilleria.md](artilleria.md)).

Las cuentas están en `reglas/unidades.blood`, los nombres y el orden en `reglas/unidades.js`, lo del servidor en `servidor/src/unidades.ts` y lo que se ve en `juego/src/unidades.js` y `juego/src/sellos.js`. Empieza el día de la revisión, con todo lo demás, y desde ahí solo se abre por cuartel. Sin esa fecha no se recluta ninguna, los precios y los pasos son los de antes y las batallas empiezan con las reglas viejas. Lo que ya estaba en marcha termina como empezó.

**Todos los números son una propuesta a confirmar.** Salieron de cruzar miles de batallas con el motor del juego.

## El lancero va a caballo

Es lo normal desde las batallas que empiezan con esta versión. Marcha como la caballería, pelea montado y es un blanco más grande para los fusiles. No pide caballo del establo: trae el suyo, y come lo mismo que antes. El único que pelea a pie con una lanza es el **vecino** que defiende su pueblo.

Lo que cambia con eso:

- **Los caballos del establo que se prestan para una salida** ya no son para los lanceros. Los montan los fusileros de línea, que se bajan para pelear. Una salida va a paso de caballo cuando hay uno para cada fusilero.
- **La zanja lo frena como a un caballo**, no como a alguien de a pie.
- **La práctica y los duelos** siguen con el lancero a pie, como hoy.
- **Las batallas que ya habían empezado** terminan con sus reglas, también si terminan sin nadie. La batalla lleva la marca `trip.era`. Sin ella el terreno no suma 1280 y nadie usa nada de esto.

## Milicia y línea

|                             | Milicia                               | Línea                                     |
| --------------------------- | ------------------------------------- | ----------------------------------------- |
| Cuesta                      | Cerca de la mitad                     | Lo de siempre                             |
| Sueldo                      | Nada                                  | El de siempre                             |
| Herrería, mejoras y paradas | No las usa                            | Sí                                        |
| En su pueblo                | Pega un 15 % más                      | Igual                                     |
| Si cae                      | La mitad se junta de nuevo en 6 horas | No vuelve, salvo que lo salve el hospital |
| Frente a una fila cerrada   | Pega un 25 % menos                    | Igual                                     |

Los soldados que ya existen son de línea y comunes: nadie gana ni pierde fuerza de golpe.

La que se dispersa espera en la tabla `herido` con `loose = 1`. No ocupa camas ni gasta ropa, come en su pueblo y vuelve sola.

## La unidad de cada tierra

La recluta quien tenga un pueblo en esa provincia, de la facción que sea. Al tomar un pueblo en otra tierra se puede reclutar la de ahí. Las que ya se tienen no se pierden si se pierde el pueblo de origen.

| Unidad               | Familia  | Calidad | Tierra                                  | Le gana a                                                                             | Pierde con                                                                              |
| -------------------- | -------- | ------- | --------------------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Blandengues          | Jinete   | Línea   | Buenos Aires                            | Caballería ligera y malones                                                           | Lanceros, y fusileros en fila cerrada                                                   |
| Montoneros           | Jinete   | Milicia | Santa Fe y Entre Ríos                   | Infantería suelta en campo abierto                                                    | Lanceros, fila cerrada y fusileros detrás de una zanja. El monte y las lomas los frenan |
| Lanceros correntinos | Lancero  | Línea   | Corrientes                              | Jinetes, más en terreno difícil                                                       | Fusileros                                                                               |
| Infantes montados    | Fusilero | Línea   | Banda Oriental                          | Jinetes ligeros: montoneros, gauchos y milicia a caballo. Marchan casi como un jinete | Jinetes de línea. No pueden cerrar filas, y no le sacan ventaja a quien las cierra      |
| Cazadores            | Fusilero | Línea   | Córdoba, Santiago del Estero y San Luis | Aguantan a los jinetes de frente                                                      | Montoneros, granaderos y quien los ataca por la espalda                                 |
| Llaneros             | Lancero  | Milicia | La Rioja y Catamarca                    | Jinetes, milicia y vecinos                                                            | Fusileros                                                                               |
| Granaderos a caballo | Jinete   | Línea   | Mendoza y San Juan                      | Infantería que no cerró filas                                                         | Lanceros y fila cerrada. Cargan peor en el monte                                        |
| Gauchos de Güemes    | Jinete   | Milicia | Salta y Tucumán                         | Fusileros en el monte, y ahí no les ceden a los jinetes. El monte no los frena        | Lanceros y, en campo abierto, jinetes de línea                                          |

**Tierras sin unidad.** Paraguay, el Alto Perú y Chile no están en la lista aprobada. Ahí se reclutan la línea y la milicia.

## Las doctrinas

Valen para todo el ejército de esa facción y salen de quien manda el ejército.

| Facción                | Doctrina            | Qué hace                                                                                |
| ---------------------- | ------------------- | --------------------------------------------------------------------------------------- |
| Unitarios porteños     | El puerto           | Quien lleva fusil o carabina, y los cañones, un 15 % más baratos                        |
| Liga del Interior      | Las tres armas      | Con un 15 % de cada familia, todos pegan un 2 % más, y los que siguen intactos otro 2 % |
| Federales bonaerenses  | Veteranos           | La línea aguanta un 10 % más, salvo contra quien le gana, y deserta la mitad            |
| Federales del Litoral  | La montonera        | Se vuelve a juntar el 65 % de la milicia y el 16 % de la línea                          |
| Federales del Interior | Caballos de remonta | La tropa montada marcha un 10 % más rápido, y la carga descansada pega un 50 % más      |

**El puerto** rebaja madera, oro, piedra y cueros de quien lleva un arma de fuego: fusileros, infantes montados, cazadores, blandengues, granaderos y cañones. Es la misma lista que usan los [géneros](generos.md) (regla 636). El alimento no cambia, y la milicia con fusil trae armas viejas.

**Los que se van** por hambre o por sueldo salen en este orden: los comunes, las unidades que pelean con caballo del Estado, la línea que trajo el suyo y, al final, la tropa suelta. Con los veteranos se va la mitad solo de la línea: a la milicia no le toca la ventaja. El caballo vuelve al establo cuando se va alguien que lo tenía prestado, y no cuando era suyo.

**Los veteranos** no dan vuelta el triángulo: el aguante de más no cuenta contra la familia que le gana a cada uno, igual que la ropa de la herrería. Tampoco les toca a la tropa suelta ni a los jinetes de un aliado.

**La remonta** vale para todos los que van montados, también los infantes montados. La carga descansada pide 3 segundos sin pegar, así que retirarse y volver a cargar no la repite. Llaneros y granaderos ya cargan más fuerte por su cuenta: no se suma, vale la mayor.

**Lo que ya había y desparejaba.** Los jinetes porteños y los fusileros de la Liga pegaban un 35 % más desde antes de las doctrinas. Era lo que más separaba a las facciones. Con la revisión queda en un 2 % para los porteños y en un 12 % para la Liga, que vive lejos de los puertos y paga más cada fusil. En la batalla la tropa del Litoral va un 6 % más rápido y no un 15 %. En el mapa sigue marchando un 15 % más rápido.

**Los lanceros del Interior** costaban 70 de alimento y los demás pagan 110. A pie era una ventaja chica. A caballo no había con qué pararlos: con ese precio, el Interior ganaba 80 de cada 100 campañas si nadie dirigía la batalla. Con la revisión cuestan 95. El resto del precio no cambia (regla 673).

**Cerrar filas** es solo para la infantería formada. No la cierran los montados, la tropa suelta ni los infantes montados.

## En el camino

Fuera del camino todas las unidades tardan el doble, como cualquier tropa. Las carretas y los cañones, el triple. De cada unidad se rezaga su parte, y los que se rezagan o se enferman siguen siendo de ella. La partida del caudillo no pierde a nadie.

Una guardia en un [paso](pasos.md) lleva unidades como cualquier puesto, y caben de 4 a 45 soldados contando todas. Quien fuerza un paso de río empieza con la mitad de **cada** unidad en la otra orilla. Con barro, todos los de lanza y el infante montado cuentan como gente de a caballo.

## Los precios según el lugar

Hay **una sola lista de precios**: `outfit(k, r, civ, x, y)`, la regla 673. El servidor la lee desde `recruitPrice` y el navegador desde `priceOf`. Dice lo que cuesta cada uno al lado de un puerto abierto y con tejidos en el galpón.

- **Jinetes:** un 10 % menos **en madera, oro y cueros** en Buenos Aires, Santa Fe, Entre Ríos, Corrientes y la Banda Oriental. Un 15 % más en lo mismo de Tucumán a Mendoza. El alimento no cambia, así que el total se mueve menos: un jinete de línea pide 290 recursos en Córdoba, 278 en la pampa (un 4 % menos) y 308 en Cuyo (un 6 % más). Es la regla 678. Antes era 20 % menos y 50 % más, y esa diferencia sola decidía las campañas: ver [cómo se niveló](#cómo-se-niveló).
- **Lo demás:** igual en todos lados.

La distancia al puerto **no está en la lista**. La suman los [géneros](generos.md) al cobrar, una sola vez: nada hasta 25 leguas, el doble desde 95, y 50 puntos más con el puerto bloqueado. El cobro entero sale de `recruits`, en `servidor/src/regiones.ts`, y el navegador hace la misma cuenta con `kit`, en `juego/src/generos.js`. La regla 677, que sumaba la distancia por su cuenta, se sacó.

El precio se paga al encargar la tropa. Los entrenamientos en marcha no cambian.

## La ropa y las armas de cada una

| Regla          | Qué da                                      | Línea común               | Milicia | Montoneros, llaneros y gauchos | Blandengues | Correntinos | Infantes y cazadores | Granaderos |
| -------------- | ------------------------------------------- | ------------------------- | ------- | ------------------------------ | ----------- | ----------- | -------------------- | ---------- |
| `rule(682, k)` | Tejidos (`CLOTH`) por recluta               | 1                         | 0       | 0                              | 1           | 1           | 1                    | 2          |
| `rule(636, k)` | Efectos de ultramar (`IMPORTS`) por recluta | 1 el fusilero, 0 el resto | 0       | 0                              | 1           | 0           | 1                    | 1          |

Lo que sigue vale para la línea común y las unidades que llevan. Montoneros, llaneros y gauchos son gente suelta: en todo esto cuentan como la milicia.

- **Recargo por el puerto:** lo paga quien lleva efectos, y se calcula sobre el precio entero. Con efectos en el galpón se gastan esos en vez del oro. La milicia con fusil trae armas viejas y no lo paga.
- **Recluta sin tejidos:** cuesta la mitad más, y el doble con el puerto bloqueado. A un granadero vestido a medias se le cobra la mitad de eso.
- **Ropa de todos los días:** un tejido por soldado cada 5 días, también el granadero. La milicia trae la suya: no gasta ni pide más sueldo. Lo cuenta `clothed`, en casa y afuera.
- **Armas de los caídos:** la herrería recompone las de los muertos propios y quien gana se lleva el 30 % de las del otro, contadas con `firearms`. Entran las de blandengues, infantes, cazadores y granaderos. Las de la milicia no le sirven a nadie. Los heridos y los que se vuelven a juntar conservan la suya.
- **Ayuda de una metrópoli:** la rebaja de armas vale para quien lleva una de fuego, también blandengues y granaderos, y no para la milicia con fusil. La de jinetes, para todos los de a caballo que no son lanceros. Si valen las dos, cuenta la mayor.

## Con las obras mayores

Las [obras mayores](obras-mayores.md) alcanzan a las unidades así:

| Edificio    | A quién le sirve                                                                                                        |
| ----------- | ----------------------------------------------------------------------------------------------------------------------- |
| Cuartel     | A todas: otra tanda a la vez y de 6 a 30 % menos de tiempo, sea de línea, de milicia o de la tierra                     |
| Herrería    | El cuarto nivel de una mejora, como los otros tres, sirve a la línea y a las unidades que no son tropa suelta           |
| Parque      | A los cañones, vayan con quien vayan: el ejército sigue yendo al paso del más lento                                     |
| Establo     | A todos los que van a caballo: lanceros, jinetes, milicia a caballo, infantes montados y fusileros con caballo prestado |
| Comandancia | Suma de 4 a 20 lugares en la partida. Son soldados comunes y ninguna unidad ocupa su lugar                              |

Tropa suelta es la milicia, los montoneros, los llaneros y los gauchos: no usan lo que hace la herrería.

**La partida y las unidades.** Los de la partida se cuentan entre los comunes de su familia. Una salida sin el caudillo no se los lleva, aunque sobre milicia con lanza para tapar el hueco. Después de una batalla quedan a lo sumo tantos como comunes haya.

## Lo que queda listo para otras piezas

### Hostigar

Lo hace [salir al cruce](cruce.md), con sus propios números. Ahí va montado el que pelea a caballo: jinetes, lanceros, infantes montados y fusileros de línea con caballo del pueblo. Todas las unidades rinden igual. Queda un enganche sin usar: la regla 687 dice cuánto rendiría cada una al lado de un jinete común, y `harriers(troops)` en `servidor/src/unidades.ts` lo suma para un ejército.

| Quién                            | Rinde |
| -------------------------------- | ----- |
| Gauchos de Güemes                | 2     |
| Montoneros                       | 1,5   |
| Milicia a caballo y llaneros     | 1,25  |
| Jinetes, blandengues, granaderos | 1     |
| Lanceros                         | 0,5   |
| Fusileros y cañones              | 0     |

## Cómo se guarda un ejército

Un ejército es una lista. Hasta ahora tenía tres o cinco lugares: lanceros, fusileros, jinetes, carretas y cañones. Cuando lleva unidades tiene 16: los once últimos dicen **cuántos de los de arriba** son de cada una, en el orden de `reglas/unidades.js`.

- Quien no mira esos lugares ve la misma cantidad de gente de siempre. Por eso no hizo falta migrar nada: una lista corta es toda de línea común.
- **No sumar la lista entera.** Está `count` en `unidades.ts`, que ya lo sabe. `sum` es para cualquier otra lista de números, mida lo que mida. Para restar y sumar ejércitos, `less` y `add`. Para guardarlos, `written`. Una prueba falla si alguien los suma a mano.
- En el navegador llega distinto: `unpack` la deja de tres o cinco lugares con las unidades en `.units`.
- Las órdenes que mandan gente aceptan `unidades`, una lista de once. Sin ella van primero los comunes.

En la batalla, la unidad `v` (de 1 a 11) lleva `-10 - v` en el lugar 11 del soldado. En el armado van la doctrina (53 y 54) y cuántos de cada una (55 a 76); a la vuelta, cuántos quedaron (77 a 98).

Para quien sume ejércitos desde otra pieza, la lista de funciones está en [unidades-interfaz.md](unidades-interfaz.md).

## Volver atrás

El código anterior a esta pieza suma la lista entera: con un ejército que lleva unidades contaría a esa gente dos veces. Por eso no alcanza con publicar la versión vieja. El orden es:

1. Copiar el mundo.
2. Sacar la fecha (`DOMINIOS_REVISION`) y publicar **esta misma versión** con `DOMINIOS_VOLVER=unidades`. Con las dos variables puestas no hace nada.
3. Entrar a cada mundo, para que despierte. Ahí cada soldado de una unidad pasa a ser un soldado común de su familia. No se pierde nadie. Cada lista queda del largo que escribe la versión anterior, tres o cinco lugares según la tabla, porque en una batalla abierta un lugar de más la rompe. El registro dice cuántas filas cambió.
4. Comprobar que no quede ninguno, con las consultas de abajo.
5. Recién ahí publicar la versión anterior.

Lo que se pierde es la unidad de cada uno, y no se recupera si después se vuelve a avanzar. Los dispersos pasan a ser heridos comunes. Las batallas en curso siguen con las reglas viejas.

Cómo saber si en un mundo hay algo nuevo. Cada consulta tiene que dar cero:

| Dónde                                                                           | Qué buscar                                                             |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `town`, `march`, `post`, `auxilio`, `battle`, `herido`, `escolta`, `campamento` | Filas con `json_array_length(troops) > 5`, y en `battle` también `foe` |
| `job`                                                                           | Filas con `kind = 'tropa'` y `what >= 20`                              |
| `march` y `battle`                                                              | `json_extract(trip, '$.era')` que no sea nulo                          |
| `herido`                                                                        | Filas con `loose = 1`                                                  |

Está en `servidor/src/unidades-atras.ts` y probado en `servidor/tests/unidades-fecha.test.mjs`. Con `ANTES=<carpeta>/servidor/dist`, la misma prueba abre después el mundo con el servidor anterior de verdad y sigue jugando.

## Cómo se ven

Sin dibujos nuevos:

- El lancero usa la figura del jinete y lleva una **lanza con banderola**, que baja cuando tiene a alguien enfrente.
- Cada unidad lleva encima **dos letras y cuántos quedan**. Cuadrado el propio, rombo el ajeno, así se entiende sin colores. En el teléfono también están, y tocar el propio elige a toda la unidad.
- En el cuartel, el retrato es el de su familia con las mismas dos letras, y la ficha dice a quién le gana y con quién pierde.

Para verlo: `node juego/tools/unidades/fotos.mjs` (pide `PUPPETEER` y `CHROME`, como está explicado en el archivo).

## Cómo se niveló

`node juego/tools/unidades/nivelar.mjs [cuadro]` cruza ejércitos que gastaron lo mismo, atacando la mitad de las veces, en los cuatro campos con y sin monte. Con `MOTOR=otro.wasm` mide otro motor. Los cuadros son `triangulo`, `giros`, `region`, `contras`, `milicia`, `zanja`, `mezclas`, `doctrinas` y `facciones`. En el gasto se cuentan todos los recursos y 60 de oro por el caballo del establo. Los precios salen de la regla 673 para cada facción, con su descuento, y lo que se recupera entre una batalla y otra, de la 689, que es la que usa el servidor para juntar a los dispersos. `servidor/tests/unidades-medidor.test.mjs` falla si el medidor y el servidor cobran o devuelven distinto.

Cuánto gana cada 100 batallas el de la fila contra el de la columna, gastando lo mismo. Las de siempre:

| triángulo | lanceros | fusileros | jinetes | mezcla |
| --------- | -------- | --------- | ------- | ------ |
| lanceros  | 50       | 0         | 100     | 63     |
| fusileros | 100      | 50        | 6       | 90     |
| jinetes   | 0        | 94        | 50      | 0      |
| mezcla    | 38       | 10        | 100     | 50     |

**El triángulo contra cada doctrina.** Cuánto gana cada 100 quien tiene que ganar, cuando el que pierde es de esa facción:

| pierde quien tiene | lancero a jinete | jinete a fusilero | fusilero a lancero |
| ------------------ | ---------------- | ----------------- | ------------------ |
| ninguna            | 100              | 94                | 100                |
| el puerto          | 100              | 67                | 100                |
| las tres armas     | 100              | 69                | 100                |
| veteranos          | 100              | 94                | 100                |
| montonera          | 100              | 92                | 94                 |
| remonta            | 100              | 94                | 90                 |

**Cada unidad contra la común de su familia**, las dos solas y gastando lo mismo. Una sola contra otra sola da números extremos: un infante montado o un cazador cuesta más que un fusilero y su ventaja es contra otros. Por eso lo que manda es la tabla que sigue:

| Unidad               | Contra la común de su familia | Llano | Monte | Promedio |
| -------------------- | ----------------------------- | ----- | ----- | -------- |
| blandengues          | jinetes                       | 96    | 100   | 98       |
| montoneros           | jinetes                       | 50    | 46    | 48       |
| lanceros correntinos | lanceros                      | 96    | 96    | 96       |
| infantes montados    | fusileros                     | 0     | 0     | 0        |
| cazadores            | fusileros                     | 0     | 0     | 0        |
| llaneros             | lanceros                      | 33    | 38    | 36       |
| granaderos a caballo | jinetes                       | 63    | 71    | 67       |
| gauchos              | jinetes                       | 17    | 54    | 36       |

**En un ejército completo**, la unidad en lugar de la común de su familia, contra el mismo ejército sin ella. Es lo que más se parece a jugar:

| en un ejército, en vez de la común | gana % |
| ---------------------------------- | ------ |
| blandengues                        | 63     |
| montoneros                         | 63     |
| lanceros correntinos               | 50     |
| infantes montados                  | 69     |
| cazadores                          | 65     |
| llaneros                           | 33     |
| granaderos a caballo               | 65     |
| gauchos                            | 65     |

**Lo que dice cada ficha.** Cada promesa se pelea con el mismo gasto, en el llano o en el monte según lo que diga, desde una escaramuza hasta un ejército de cien, y con la lista de precios de la tierra donde se recluta esa unidad. «Le gana» es 60 o más de cada 100, «pierde con» es 40 o menos y «aguanta» es 40 o más. Lo mira `servidor/tests/unidades-cruces.test.mjs`, y lo medido queda en `juego/tools/unidades/fichas.json`. La última columna es cuánto gana ahí la tropa común de la misma familia. «Fila cerrada» es la orden dada a mano:

| Unidad               | Qué dice la ficha | Contra                        | Gana % | La común de su familia |
| -------------------- | ----------------- | ----------------------------- | ------ | ---------------------- |
| milicia con lanza    | le gana           | jinetes                       | 100    | 100                    |
| milicia con lanza    | pierde con        | lanceros                      | 0      | 50                     |
| milicia con lanza    | pierde con        | fusileros                     | 4      | 0                      |
| milicia con fusil    | pierde con        | lanceros                      | 38     | 100                    |
| milicia con fusil    | pierde con        | fusileros                     | 0      | 50                     |
| milicia con fusil    | pierde con        | jinetes                       | 0      | 21                     |
| milicia a caballo    | le gana           | fusileros sueltos             | 67     | 79                     |
| milicia a caballo    | pierde con        | lanceros                      | 0      | 0                      |
| milicia a caballo    | pierde con        | jinetes                       | 13     | 50                     |
| blandengues          | le gana           | malón                         | 100    | 50                     |
| blandengues          | le gana           | montoneros                    | 100    | 17                     |
| blandengues          | le gana           | gauchos                       | 100    | 58                     |
| blandengues          | le gana           | milicia a caballo             | 100    | 88                     |
| blandengues          | pierde con        | lanceros                      | 0      | 0                      |
| blandengues          | pierde con        | fusileros en fila cerrada     | 4      | 54                     |
| montoneros           | le gana           | fusileros sueltos             | 100    | 79                     |
| montoneros           | pierde con        | lanceros                      | 0      | 0                      |
| montoneros           | pierde con        | fusileros en fila cerrada     | 4      | 54                     |
| montoneros           | pierde con        | fusileros detrás de una zanja | 8      | 17                     |
| lanceros correntinos | le gana           | jinetes en el monte           | 100    | 100                    |
| lanceros correntinos | pierde con        | fusileros                     | 0      | 0                      |
| infantes montados    | le gana           | montoneros                    | 75     | 0                      |
| infantes montados    | le gana           | gauchos                       | 100    | 4                      |
| infantes montados    | le gana           | milicia a caballo             | 100    | 33                     |
| infantes montados    | pierde con        | jinetes                       | 0      | 21                     |
| infantes montados    | pierde con        | fusileros en fila cerrada     | 0      | 100                    |
| cazadores            | aguanta           | jinetes                       | 67     | 25                     |
| cazadores            | pierde con        | montoneros                    | 0      | 8                      |
| cazadores            | pierde con        | granaderos a caballo          | 0      | 0                      |
| llaneros             | le gana           | jinetes                       | 100    | 100                    |
| llaneros             | le gana           | milicia con lanza             | 100    | 100                    |
| llaneros             | le gana           | milicia con fusil             | 96     | 63                     |
| llaneros             | pierde con        | fusileros                     | 0      | 0                      |
| granaderos a caballo | le gana           | fusileros sueltos             | 96     | 54                     |
| granaderos a caballo | pierde con        | lanceros                      | 0      | 0                      |
| granaderos a caballo | pierde con        | fusileros en fila cerrada     | 0      | 13                     |
| gauchos              | le gana           | fusileros en el monte         | 83     | 29                     |
| gauchos              | aguanta           | jinetes en el monte           | 63     | 50                     |
| gauchos              | pierde con        | lanceros                      | 0      | 0                      |
| gauchos              | pierde con        | jinetes a campo abierto       | 25     | 50                     |

**Atacar una zanja y defenderla** son dos cosas distintas, y antes se contaban juntas. Contra los mismos fusileros, con el mismo gasto y una zanja de nivel 4:

| contra fusileros, zanja 4 | ataca la zanja | la defiende |
| ------------------------- | -------------- | ----------- |
| lanceros                  | 0              | 0           |
| jinetes                   | 17             | 100         |
| montoneros                | 8              | 100         |
| granaderos                | 75             | 100         |
| gauchos                   | 42             | 100         |

**Las unidades contra las tres de línea**, en el llano y en el monte:

| llano / monte        | cuesta | lanceros | fusileros | jinetes |
| -------------------- | ------ | -------- | --------- | ------- |
| milicia con lanza    | 75     | 0/4      | 4/8       | 100/100 |
| milicia con fusil    | 80     | 25/33    | 0/0       | 0/0     |
| milicia a caballo    | 170    | 0/0      | 71/46     | 0/0     |
| blandengues          | 360    | 0/0      | 92/79     | 96/100  |
| montoneros           | 250    | 0/0      | 100/83    | 50/46   |
| lanceros correntinos | 160    | 96/96    | 17/13     | 100/100 |
| infantes montados    | 200    | 71/67    | 0/0       | 0/0     |
| cazadores            | 185    | 100/100  | 0/0       | 58/75   |
| llaneros             | 120    | 33/38    | 0/0       | 100/100 |
| granaderos a caballo | 450    | 0/0      | 100/100   | 63/71   |
| gauchos              | 200    | 0/0      | 100/100   | 17/54   |

**La milicia.** Gastando lo mismo pierde la batalla formal y se defiende bien en su casa:

| milicia   | ataca a la línea | la espera en el campo | defiende su pueblo | lo mismo con línea |
| --------- | ---------------- | --------------------- | ------------------ | ------------------ |
| lanza     | 0                | 4                     | 50                 | 79                 |
| fusil     | 0                | 0                     | 29                 | 79                 |
| a caballo | 0                | 0                     | 79                 | 96                 |
| mezcla    | 4                | 46                    | 88                 | 96                 |

**La zanja.** Ataca un pueblo defendido por las tres armas, con un 20 % más de gasto:

| ataca con un 20 % más | sin zanja | zanja 3 | palo a pique 7 |
| --------------------- | --------- | ------- | -------------- |
| lanceros              | 100       | 81      | 81             |
| fusileros             | 94        | 94      | 88             |
| jinetes               | 0         | 0       | 0              |
| las tres armas        | 81        | 94      | 81             |
| montoneros            | 0         | 0       | 0              |
| gauchos               | 13        | 0       | 0              |

**Las mezclas.** Ninguna les gana a todas: cada una pierde con alguna. L, F y J son lanceros, fusileros y jinetes de línea:

| Mezcla     | Promedio | Pierde con                                                                      |
| ---------- | -------- | ------------------------------------------------------------------------------- |
| L          | 55       | F LF F+mil corr caz corr+caz                                                    |
| F          | 66       | J gran mont caz+gran inf+mont                                                   |
| J          | 29       | L LF LJ LFJ mil F+mil corr gran corr+caz caz+gran caz+blan llan+gau+F           |
| LF         | 61       | F F+mil caz corr+caz caz+gran caz+blan                                          |
| FJ         | 40       | L F J LJ LFJ corr gran mont caz+gran caz+blan llan+gau+F                        |
| LJ         | 37       | L F LF LFJ F+mil corr caz corr+caz caz+gran caz+blan llan+gau+F                 |
| LFJ        | 54       | F corr caz corr+caz caz+gran caz+blan                                           |
| mil        | 23       | L F LF FJ LFJ F+mil corr inf caz corr+caz caz+gran caz+blan inf+mont llan+gau+F |
| F+mil      | 66       | F FJ caz caz+gran caz+blan                                                      |
| corr       | 70       | F LF F+mil caz corr+caz                                                         |
| inf        | 42       | F J FJ LJ LFJ F+mil corr gran caz+gran caz+blan                                 |
| caz        | 56       | F J FJ inf gran mont caz+gran caz+blan inf+mont                                 |
| gran       | 48       | L LF LJ LFJ mil F+mil corr corr+caz llan+gau+F                                  |
| mont       | 25       | L LF LJ LFJ mil F+mil corr inf gran corr+caz caz+blan inf+mont llan+gau+F       |
| corr+caz   | 60       | F FJ F+mil inf caz caz+gran caz+blan                                            |
| caz+gran   | 70       | L corr gran                                                                     |
| caz+blan   | 64       | L F corr gran caz+gran                                                          |
| inf+mont   | 37       | L J LF FJ LJ LFJ F+mil corr inf gran corr+caz caz+gran caz+blan                 |
| llan+gau+F | 46       | F LF LFJ F+mil corr inf caz corr+caz caz+gran caz+blan inf+mont                 |

**Las doctrinas en una batalla sola:**

| una batalla    | ninguna | el puerto | las tres armas | veteranos | montonera | remonta | promedio sin «ninguna» |
| -------------- | ------- | --------- | -------------- | --------- | --------- | ------- | ---------------------- |
| ninguna        | -       | 38        | 47             | 38        | 50        | 38      | 42                     |
| el puerto      | 62      | -         | 56             | 44        | 63        | 47      | 53                     |
| las tres armas | 53      | 44        | -              | 47        | 53        | 47      | 48                     |
| veteranos      | 62      | 56        | 53             | -         | 63        | 50      | 56                     |
| montonera      | 50      | 37        | 47             | 37        | -         | 38      | 40                     |
| remonta        | 62      | 53        | 53             | 50        | 62        | -       | 55                     |

**Y en una campaña de cuatro batallas**, con refuerzos iguales entre una y otra, que es donde cuentan juntarse de nuevo y pagar menos:

| campaña de cuatro | ninguna | el puerto | las tres armas | veteranos | montonera | remonta | promedio sin «ninguna» |
| ----------------- | ------- | --------- | -------------- | --------- | --------- | ------- | ---------------------- |
| ninguna           | -       | 35        | 38             | 40        | 41        | 41      | 39                     |
| el puerto         | 65      | -         | 56             | 50        | 59        | 54      | 55                     |
| las tres armas    | 62      | 44        | -              | 47        | 52        | 49      | 48                     |
| veteranos         | 60      | 50        | 53             | -         | 54        | 54      | 53                     |
| montonera         | 59      | 41        | 48             | 46        | -         | 51      | 47                     |
| remonta           | 59      | 46        | 51             | 46        | 49        | -       | 48                     |

La marcha más rápida de la remonta no entra en la cuenta, ni que el puerto paga menos los cañones.

**Las facciones enteras, cada una en su tierra**, en campañas de cuatro batallas, la mitad de las veces atacando y en los ocho campos. Primero sin doctrina, después con ella y por último con la unidad de cada provincia en lugar de la común de su familia.

- **Cada una paga lo que el juego cobra ahí.** La cuenta es la de `recruits`, en `servidor/src/regiones.ts`: la lista de precios del lugar, el tejido que se lleva cada uno, y por las armas lo más barato entre el recargo por la distancia al puerto y los efectos de ultramar. Los géneros cuentan por lo que valen (regla 633). Sale de 24 lugares de cada provincia, que están en `juego/tools/unidades/provincias.json` con su camino al puerto.
- **Pelean todas las provincias de una contra todas las de la otra**, y el cruce es el promedio.
- **Todas gastan lo mismo.** La plata de cada refuerzo se gasta entera: lo que no alcanza para un soldado más pasa al siguiente.
- **Son unas mil batallas por cruce**, y 512 en los que tienen pocas provincias. El azar mueve un cruce unos 3 puntos. `PARTE=4` pelea una de cada cuatro, para tener una idea rápido, y `COLUMNA=tierra` mide una sola tabla.
- **Ningún cruce se sale de 40 a 60.** Lo mira la misma prueba. Medir todo tarda unos diez minutos, así que queda guardado en `juego/tools/unidades/cruces.json` con la huella del motor y del medidor. Si cualquiera de los dos cambia, la prueba falla hasta que se mida de nuevo: `node juego/tools/unidades/nivelar.mjs facciones contras guardar`.

| sin doctrina       | Unitarios porteños | Liga | Bonaerenses | Litoral | Interior | promedio |
| ------------------ | ------------------ | ---- | ----------- | ------- | -------- | -------- |
| Unitarios porteños | -                  | 55   | 54          | 47      | 54       | 53       |
| Liga               | 45                 | -    | 51          | 42      | 45       | 46       |
| Bonaerenses        | 46                 | 49   | -           | 47      | 53       | 49       |
| Litoral            | 53                 | 58   | 53          | -       | 50       | 54       |
| Interior           | 46                 | 55   | 47          | 50      | -        | 50       |

| con doctrina       | Unitarios porteños | Liga | Bonaerenses | Litoral | Interior | promedio |
| ------------------ | ------------------ | ---- | ----------- | ------- | -------- | -------- |
| Unitarios porteños | -                  | 55   | 47          | 51      | 49       | 51       |
| Liga               | 45                 | -    | 47          | 43      | 46       | 45       |
| Bonaerenses        | 53                 | 53   | -           | 49      | 56       | 53       |
| Litoral            | 49                 | 57   | 51          | -       | 49       | 52       |
| Interior           | 51                 | 54   | 44          | 51      | -        | 50       |

| con lo de su tierra | Unitarios porteños | Liga | Bonaerenses | Litoral | Interior | promedio |
| ------------------- | ------------------ | ---- | ----------- | ------- | -------- | -------- |
| Unitarios porteños  | -                  | 52   | 45          | 49      | 52       | 50       |
| Liga                | 48                 | -    | 48          | 43      | 56       | 49       |
| Bonaerenses         | 55                 | 52   | -           | 45      | 54       | 52       |
| Litoral             | 51                 | 57   | 55          | -       | 56       | 55       |
| Interior            | 48                 | 44   | 46          | 44      | -        | 46       |

**Cada provincia contra las demás facciones.** Es cuánto se abre adentro de cada una, con la unidad de la provincia:

| Facción            | Provincia           | Sin doctrina | Con doctrina | Con lo de su tierra |
| ------------------ | ------------------- | ------------ | ------------ | ------------------- |
| Unitarios porteños | Banda Oriental      | 55           | 56           | 45                  |
| Unitarios porteños | Buenos Aires        | 50           | 45           | 54                  |
| Liga               | Córdoba             | 51           | 49           | 55                  |
| Liga               | Santiago del Estero | 52           | 50           | 47                  |
| Liga               | Tucumán             | 40           | 41           | 46                  |
| Liga               | Salta               | 40           | 41           | 46                  |
| Bonaerenses        | Buenos Aires        | 49           | 53           | 51                  |
| Litoral            | Santa Fe            | 54           | 54           | 57                  |
| Litoral            | Entre Ríos          | 58           | 58           | 57                  |
| Litoral            | Corrientes          | 48           | 43           | 50                  |
| Interior           | La Rioja            | 44           | 44           | 53                  |
| Interior           | Catamarca           | 44           | 44           | 53                  |
| Interior           | San Juan            | 51           | 49           | 29                  |
| Interior           | Mendoza             | 59           | 58           | 36                  |
| Interior           | San Luis            | 51           | 55           | 58                  |

Donde la unidad propia es cara, rinde menos: San Juan y Mendoza arman granaderos, que cuestan casi una vez y media lo que un jinete de línea, y les va mejor con la línea común. Tucumán, Salta, La Rioja y Catamarca pagan más que las otras: quedan lejos del puerto y ahí los caballos son más caros.

**Qué decidía.** Lo que cuesta ese ejército en cada provincia, al lado de un puerto abierto y con tejidos en el galpón:

| provincia                          | ejército | lancero | fusilero | jinete | su unidad                |
| ---------------------------------- | -------- | ------- | -------- | ------ | ------------------------ |
| Unitarios porteños, Banda Oriental | 108 %    | 160     | 174      | 358    | infantes montados 220    |
| Unitarios porteños, Buenos Aires   | 109 %    | 160     | 182      | 358    | blandengues 376          |
| Liga, Córdoba                      | 114 %    | 160     | 203      | 370    | cazadores 239            |
| Liga, Santiago del Estero          | 115 %    | 160     | 210      | 370    | cazadores 245            |
| Liga, Tucumán                      | 116 %    | 160     | 210      | 388    | gauchos 209              |
| Liga, Salta                        | 116 %    | 160     | 210      | 388    | gauchos 209              |
| Bonaerenses, Buenos Aires          | 111 %    | 160     | 193      | 358    | blandengues 395          |
| Litoral, Santa Fe                  | 111 %    | 160     | 196      | 358    | montoneros 242           |
| Litoral, Entre Ríos                | 111 %    | 160     | 192      | 358    | montoneros 242           |
| Litoral, Corrientes                | 114 %    | 160     | 210      | 358    | lanceros correntinos 180 |
| Interior, La Rioja                 | 114 %    | 145     | 210      | 388    | llaneros 120             |
| Interior, Catamarca                | 114 %    | 145     | 210      | 388    | llaneros 120             |
| Interior, San Juan                 | 112 %    | 145     | 201      | 388    | granaderos a caballo 557 |
| Interior, Mendoza                  | 111 %    | 145     | 192      | 388    | granaderos a caballo 546 |
| Interior, San Luis                 | 112 %    | 145     | 207      | 370    | cazadores 244            |

Una diferencia de un décimo en el precio da vuelta una campaña, porque quien pierde menos en la primera batalla llega con más a la segunda. Con los caballos un 20 % más baratos en la pampa y un 50 % más caros en la cordillera, las facciones de la pampa les ganaban al Interior y a la Liga entre 72 y 90 de cada 100. Sin esa diferencia casi todos los cruces quedaban entre 42 y 58. Sacar, en cambio, el recargo por la distancia al puerto no lo arreglaba. Por eso se achicó la diferencia de los caballos y no se torcieron las unidades.

**Si a nadie le quedan tejidos ni efectos de ultramar**, el fusilero y el cazador pagan el recargo entero por la distancia, y los géneros salen en oro. Con `GENERO=sin` los promedios de las facciones se abren: sin doctrina van de 42 a 57 y con la unidad de su tierra de 30 a 69. Las provincias que tejen (Córdoba, Santiago del Estero y San Luis) ganan más de 85 de cada 100, y Salta y Tucumán, sin doctrina, 6 y 28. Es lo que pesa el comercio en la guerra, no una cuenta de las unidades: no está corregido acá.

**Lo mismo si nadie dirige la batalla:**

| Facción            | Sin doctrina | Con doctrina | Con lo de su tierra |
| ------------------ | ------------ | ------------ | ------------------- |
| Unitarios porteños | 54           | 53           | 51                  |
| Liga               | 48           | 47           | 49                  |
| Bonaerenses        | 51           | 53           | 51                  |
| Litoral            | 47           | 42           | 44                  |
| Interior           | 50           | 55           | 56                  |

## El papel y el campo

Una batalla que nadie dirige no se pelea: se cuenta. Ahí cada soldado vale distinto según a quién tiene enfrente, y eso sale de una tabla de 14 por 14 (las tres de línea y las once unidades) en `reglas/papel.blood`. No está puesta a ojo. `node juego/tools/unidades/papel.mjs medir` busca, para cada par, con cuántos de uno se empareja a uno del otro en el campo, en los ocho terrenos, y escribe la tabla.

- Con la tabla, `node juego/tools/unidades/papel.mjs` compara 210 cruces, 91 de una unidad contra otra y el resto con mezclas: 9 dan otro ganador, casi todos entre mezclas que en el campo ya eran parejas. La diferencia promedio es de 11 puntos de cada 100.
- `juego/tests/unidades-batalla.test.js` falla si un par que en el campo es claro (88 de 100 o más) se da vuelta en el papel.
- **Lo que el papel no ve:** el terreno, el orden en que llegan, la fila cerrada a mano y quién carga primero. Donde más se aparta es en ejércitos de dos o tres familias: fusileros contra fusileros y jinetes juntos da 88 en el campo y 33 en el papel.
- **Contra un pueblo sin nadie adentro** cada soldado vale como contra un lancero, así que se toma aunque nadie dirija la batalla.
- **Las batallas de antes de la fecha** se cuentan con la cuenta vieja, idéntica.

## Números a confirmar

Al lado de la tropa común de su familia, que es 1. «Lo suyo» es por cuánto multiplica el golpe contra lo que le gana. «Su contra» es por cuánto multiplica el golpe que da (si es menos de 1) o el que recibe (si es más de 1) contra lo que le gana a ella. Los precios son cerca del puerto.

| Unidad               | Aguanta | Pega | Paso | Lo suyo | Su contra | Primera carga | Alimento | Madera | Oro | Cueros | Cuartel | Segundos |
| -------------------- | ------- | ---- | ---- | ------- | --------- | ------------- | -------- | ------ | --- | ------ | ------- | -------- |
| Milicia con lanza    | 0,57    | 0,48 | 1    | 1       | 1         | 1             | 65       | 0      | 10  | 0      | 1       | 45       |
| Milicia con fusil    | 0,5     | 0,43 | 1    | 1       | 1         | 1             | 50       | 30     | 0   | 0      | 1       | 55       |
| Milicia a caballo    | 0,54    | 0,47 | 1    | 1       | 1         | 1             | 120      | 0      | 20  | 30     | 3       | 110      |
| Blandengues          | 1,17    | 1,17 | 1    | 1,4     | 1,4       | 1             | 170      | 15     | 60  | 55     | 5       | 220      |
| Montoneros           | 0,82    | 0,72 | 1,05 | 1,3     | 0,7       | 1             | 170      | 0      | 30  | 50     | 4       | 150      |
| Lanceros correntinos | 1,16    | 1,16 | 1,08 | 1,5     | 1,25      | 1             | 120      | 0      | 40  | 0      | 3       | 95       |
| Infantes montados    | 1,17    | 1,17 | 1,25 | 2,3     | 0,7       | 1             | 95       | 80     | 25  | 0      | 4       | 140      |
| Cazadores            | 1,08    | 1,08 | 1    | 1,55    | 1,7       | 1             | 95       | 90     | 0   | 0      | 4       | 120      |
| Llaneros             | 0,89    | 0,78 | 1,08 | 1,2     | 1,25      | 1,35          | 95       | 0      | 25  | 0      | 3       | 75       |
| Granaderos a caballo | 1,32    | 1,32 | 1    | 2       | 1,35      | 1,5           | 200      | 0      | 110 | 80     | 6       | 260      |
| Gauchos de Güemes    | 0,7     | 0,65 | 1    | 2,1     | 0,8       | 1             | 140      | 0      | 20  | 40     | 4       | 130      |

| Qué                                                      | Cuánto                                                                                                             |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Milicia: cuánto aguanta y pega al lado de la línea       | lanza 57 y 48 %, fusil 50 y 43 %, a caballo 54 y 47 %                                                              |
| Milicia que se junta de nuevo                            | 50 %, en 6 horas                                                                                                   |
| Lo mismo, con la montonera                               | 65 % de la milicia y 16 % de la línea                                                                              |
| Milicia en su pueblo                                     | pega 15 % más                                                                                                      |
| Milicia frente a una fila cerrada                        | pega 25 % menos                                                                                                    |
| Blanco que ofrece el lancero montado a los fusiles       | 30 % más                                                                                                           |
| Lancero montado en el monte                              | va al 55 % de su paso                                                                                              |
| Puerto                                                   | armas de fuego y cañones 15 % más baratos                                                                          |
| Las tres armas                                           | 2 % más con un 15 % de cada familia, y otro 2 % los que siguen intactos                                            |
| Veteranos                                                | la línea aguanta 10 % más, salvo contra quien le gana, y deserta la mitad                                          |
| Remonta                                                  | marcha 10 % más rápida y carga descansada 50 % más fuerte. No se suma a la de llaneros y granaderos: vale la mayor |
| Ventaja vieja de jinetes porteños y fusileros de la Liga | pegan 2 y 12 % más. Hasta la fecha, 35 %                                                                           |
| Litoral en la batalla                                    | 6 % más rápido. Hasta la fecha, 15 %                                                                               |
| Alimento del lancero del Interior                        | 95; las otras facciones, 110. Hasta la fecha, 70                                                                   |
| Armas de fuego y cañones según la distancia              | el recargo de [géneros](generos.md), una sola vez                                                                  |
| Efectos y tejidos por recluta                            | los de la tabla de arriba                                                                                          |
| Caballería según la tierra                               | 10 % menos en la pampa, el Litoral y la Banda Oriental; 15 % más del norte a Cuyo                                  |
| Marcha del infante montado                               | 110 segundos por casilla; un fusilero, 150, y un jinete, 95                                                        |
| Hostigar (solo el enganche)                              | gauchos 2, montoneros 1,5, milicia a caballo y llaneros 1,25, jinetes 1, lanceros 0,5                              |

## De dónde sale

La historia y sus fuentes están en [tropas.md](tropas.md). Lo firme: la diferencia entre milicia y línea, el lancero montado, que la lanza larga le ganaba al sable y que las armas de fuego eran más caras lejos del puerto. Cuánto vale cada cosa es decisión del juego.
