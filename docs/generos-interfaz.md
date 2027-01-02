# Los géneros, para quien programa otra pieza

Qué es cada uno y cuánto vale está en `generos.md`. Las cuentas están en `reglas/generos.blood` y `reglas/metropolis.blood` (reglas 630 a 669); la lista, en `reglas/generos.js`, que leen el servidor y el navegador; y lo que toca un pueblo, en `servidor/src/generos.ts`.

## La clave de cada uno

| Número | Nombre en el código | Género              | En un trato del mercado |
| ------ | ------------------- | ------------------- | ----------------------- |
| 0      | `TOBACCO`           | Tabaco              | 7                       |
| 1      | `LIQUOR`            | Aguardiente y vino  | 8                       |
| 2      | `YERBA`             | Yerba               | 9                       |
| 3      | `COCA`              | Coca                | 10                      |
| 4      | `CLOTH`             | Tejidos             | 11                      |
| 5      | `JERKY`             | Tasajo              | 12                      |
| 6      | `IMPORTS`           | Efectos de ultramar | 13                      |

Para el tope de 2 a 1, lo que cuenta cada uno lo dice `dealWorth(rule, cuál)`. En un trato, 0 a 4 son los recursos de siempre, 5 el caballo, 6 la mula y desde 7 (`FIRST_WARE`) los géneros.

## Dónde se guarda

En la columna `town.wares`, un texto JSON que `mundo.ts` ya trae abierto (tipo `Wares`):

| Campo   | Qué es                                                                             |
| ------- | ---------------------------------------------------------------------------------- |
| `stock` | Siete cantidades, en el orden de la tabla. Pueden tener fracción, como `town.res`. |
| `shut`  | 1 si el oficio de la tierra está cerrado. En tierra de ganado, el saladero.        |
| `dry`   | 1 si el saladero guarda tasajo en vez de vender.                                   |

El nivel del oficio de la tierra va con los demás, en `town.levels[CRAFT_PLACE]` (lugar 34, obra 22). En tierra de ganado es el del saladero: `saltingAt` dice en qué nivel trabaja y `street` lo cuenta como lo que era, un negocio.

Lo que viaja va en `march.trip.wares`, con las mismas siete cantidades. No está cuando no lleva ninguno.

**Cómo se acreditan al llegar.** `bringHerd(town, march.trip)` pone en el pueblo los caballos, las mulas y los géneros de un viaje, y ya se llama en `receive`, en `deliver` y cuando vuelve un trato que nadie tomó. `goHome` y `depart` conservan el campo. Lo robado en el camino va aparte, en `trip.spoils`: [salir al cruce](cruce.md) lo descuenta de `trip.wares` del viaje asaltado y se acredita con `credit(town, trip.spoils)` en `receive`, o en `crossing.unload` si el viaje termina en un lugar ajeno. Nunca está en los dos campos, así que nunca entra dos veces. El estado de un viaje propio (`generos`) muestra la suma de los dos.

**El tributo no lleva géneros.** Se cobra sobre los cinco recursos: ver [pactos.md](pactos.md).

**Los fusiles recuperados en un cruce** se cuentan por caudillo, en la tabla `fusiles`. `recruits` los recibe como `rifles`: cada uno ahorra el oro de un fusilero, el recargo por la distancia al puerto y los efectos que llevaría. El tejido se paga igual.

Para dejar sin carga a la carreta asaltada hay que vaciarle `loot` y también `trip.wares`, `trip.horses` y `trip.mules`. `priceOf(trip)` dice cuánto vale todo lo que lleva además de los recursos, y `some(trip.wares)`, si lleva géneros.

No hay relojes: lo que se produce y se gasta se calcula dentro de `live`, junto con la producción, cuando alguien pone el pueblo al día. Por eso, antes de leer o cambiar algo: `this.settle(town, now)`.

## Leer, cobrar y acreditar

Todo sale de `servidor/src/generos.ts`. Los precios se escriben con `bill`:

```ts
const price = bill({ imports: 40, cloth: 20 });
```

| Función                 | Qué hace                                                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `wareOf(town, IMPORTS)` | Cuántos enteros hay de uno.                                                                                                                            |
| `holds(town, price)`    | Si alcanza.                                                                                                                                            |
| `charge(town, price)`   | Los saca y no devuelve nada. Si falta algo, no saca nada y devuelve el texto de lo que falta, igual que `lendHerd`. Después hay que guardar el pueblo. |
| `credit(town, load)`    | Los pone, aunque pase del tope del galpón: para devolver o para lo que ya se pagó.                                                                     |
| `stowWares(town, load)` | Los pone hasta el tope del galpón. Lo que no entra se pierde.                                                                                          |
| `vicesOf(town)`         | Cuántos vicios distintos no le faltan, de 0 a 3. Pura y barata: no lee la base.                                                                        |
| `larder(town)`          | La comida que tiene, contando el tasajo por lo que rinde.                                                                                              |

Cobrar desde `mundo.ts`, con el texto para el jugador y guardando:

```ts
this.settle(town, now);
this.spend(town, price); // se niega si falta algo; guarda el pueblo
```

Siempre se cobra **después** de todo lo que se pueda negar, como con `this.pay`.

## Lo que pide una unidad

`this.armoury(town, now)` dice cómo está ese pueblo hoy, y `outfitting` lo que le cuesta equipar a alguien:

```ts
const kit = outfitting(
  town,
  { cloth: n, imports: n, price },
  this.armoury(town, now),
);
// { wares, gold, bare, arms }: lo que sale del depósito y el oro de más por lo que
// falta, que se parte en la ropa (`bare`) y las armas (`arms`)
```

`price` es todo lo que ya cuestan, sumando los cinco recursos. `gold` es lo que se paga de más. Si al lado del puerto no hay recargo, no se gastan efectos. En la primera semana no pide nada.

**¿Es un arma de fuego?** Lo contesta una sola función, `isFirearm(rule, tropa)` de `reglas/generos.js`: lo es todo lo que lleva efectos de ultramar según la regla 636. Con esa respuesta, `cheaperWith(rule, tropa, arma)` de `reglas/metropolis.js` dice qué ayudas de una metrópoli la abaratan. `arma` es como qué pelea, si no es lo mismo que la tropa: para una unidad, `rule(670, tropa)`.

Las [unidades](unidades.md) dicen cuánta ropa (regla 682) y cuántos efectos (regla 636) lleva cada una. Para reclutar no hace falta armar nada de esto: `this.recruit(town, what, price, { count }, now)` lo hace con el precio de la regla 673, que no sabe de puertos. Es el único lugar donde se suma la distancia.

Los que gastan ropa por día se cuentan con `clothed` en `dependents().clad`, que le resta la milicia que está en casa, porque `live` cuenta ahí a todos. Las armas de un grupo, con `firearms`. Nunca sumar un ejército entero: tiene hasta 16 lugares y las unidades ya están contadas en los tres primeros.

## Para la lealtad

La causa 11 de la lealtad ya los cuenta, 5 puntos por cada uno y hasta 15, dentro de `live`: lee `SUPPLIED` (lugar 193 de `live`), que se calcula hora por hora. Así, si un vicio se acaba de noche, deja de contar a esa hora, mire quien mire. `vicesOf(town)` queda para quien quiera el dato de un pueblo ya puesto al día.

## Para el sitio

- El tasajo ya se come solo cuando se acaba el alimento. `larder(town)` dice cuánto hay en total.
- El campamento que tiene vicios se cansa la mitad: los de su pueblo (`vicesOf(town)`) o los que capturó, que van en `trip.wares`. También pasan por `vicesOf`, con el lugar del pueblo sitiado, para que la coca cuente solo donde le cuenta a un pueblo.
- El tasajo de un viaje va en `trip.dried`, medido en alimento: es la parte de `trip.food` que es tasajo, y se come al final.
- Las catorce metrópolis no se atacan ni se gobiernan: `isMetropolis(city)`.

## La distancia

Hay un solo lugar: `haulage(desde, hasta)` en `mundo.ts`. Es `travel(desde, hasta, { who: WHEELS }).cost`, el camino de las carretas. `Regions` busca los tres puertos una sola vez por lugar y los guarda en la tabla `puerto`. Un bloqueo no la cambia: solo cambia cuál de los tres se usa, y eso se mira cada vez. Si cambian los caminos, el terreno o lo que les cuesta a las carretas, hay que subir `SURVEY` en `regiones.ts` y cada lugar se mide de nuevo.

## La fecha de arranque

Hay un solo lugar: `reformed(now)` en `mundo.ts`, que devuelve `begunAt(this.env, now)` de `revision.ts`. En las pruebas se pone con `revised(días)` de `past.mjs`. Mientras devuelve `undefined`, nadie pide ropa ni efectos y las catorce ciudades son como las demás.

## Los números de cada cosa

Las constantes salen de `reglas/generos.js`, nunca escritas a mano: `TOBACCO` a `IMPORTS`, `FIRST_WARE`, `LAST_KIND`, `CRAFT_PLACE`, `CRAFT_WORK`.

| Regla | Qué da                                                                              |
| ----- | ----------------------------------------------------------------------------------- |
| 630   | Qué género es propio de una provincia, más uno, o 0                                 |
| 631   | Lo que da el oficio por hora, con su nivel y el género                              |
| 632   | Si en una provincia se masca coca                                                   |
| 633   | Cuánto vale uno, en oro                                                             |
| 634   | La parte que suben las armas, según las leguas hasta el puerto y si está bloqueado  |
| 635   | Lo mismo, sin ropa                                                                  |
| 636   | Armas de fuego que lleva una tropa, una unidad o un cañón                           |
| 637   | Efectos que pide cada nivel de una mejora de la herrería                            |
| 638   | La parte de las armas que recompone una herrería                                    |
| 639   | Números sueltos para contar: ver `told` en el archivo. El 7 es un vicio en un trato |
| 640   | Si una ciudad es una metrópoli                                                      |
| 641   | En qué época está, según el capítulo                                                |
| 642   | Qué dice esa época                                                                  |
| 643   | Cuánto ayuda a un pueblo, según las leguas y la reputación                          |
| 644   | Lo más que puede ayudar con cada cosa                                               |
| 645   | Oro que paga por un género                                                          |
| 646   | Oro que pide por un género                                                          |
| 647   | Cuánto cuenta cada cosa con que se paga                                             |
| 648   | Cuánto compra o vende por día                                                       |
| 649   | Cuánto repuso desde la última vez                                                   |
| 650   | El cambio de los recursos de siempre                                                |
| 651   | Cuántas reputaciones suma cada facción                                              |
| 652   | Hasta dónde ayuda                                                                   |
| 653   | Cuántas épocas hay                                                                  |
| 654   | Lo que suma una misión y hasta dónde                                                |
| 655   | Si una ciudad comercia en un capítulo, o está cerrada                               |
| 656   | Si ahí cambian de mano animales y puede haber feria                                 |
| 657   | Desde qué reputación cuenta alguien para el favor                                   |

De la 658 a la 669 están libres, para esta misma pieza.

En `live`, los géneros ocupan del 172 al 197: del 172 al 185 entra, del 186 al 197 sale. La lista entera tiene `LIFE` lugares, que hoy son 200.
