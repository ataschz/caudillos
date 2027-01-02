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

En un trato, 0 a 4 son los recursos de siempre, 5 el caballo, 6 la mula y desde 7 (`FIRST_WARE`) los géneros.

## Dónde se guarda

En la columna `town.wares`, un texto JSON que `mundo.ts` ya trae abierto (tipo `Wares`):

| Campo   | Qué es                                                                             |
| ------- | ---------------------------------------------------------------------------------- |
| `stock` | Siete cantidades, en el orden de la tabla. Pueden tener fracción, como `town.res`. |
| `free`  | Hasta cuándo no le piden ropa ni efectos: la primera semana. 0 si no corre.        |
| `shut`  | 1 si el oficio de la tierra está cerrado.                                          |
| `dry`   | 1 si el saladero guarda tasajo en vez de vender.                                   |

El nivel del oficio de la tierra va con los demás, en `town.levels[CRAFT_PLACE]` (lugar 34, obra 22).

Lo que viaja va en `march.trip.wares`, con las mismas siete cantidades. No está cuando no lleva ninguno.

**Cómo se acreditan al llegar.** `bringHerd(town, march.trip)` pone en el pueblo los caballos, las mulas y los géneros de un viaje, y ya se llama en `receive`, en `deliver` y cuando vuelve un trato que nadie tomó. `goHome` y `depart` conservan el campo. Quien asalta una carreta (salir al cruce) puede:

- poner lo robado en `trip.wares` de su vuelta, y no hace falta nada más; o
- guardarlo en un campo propio, como `trip.spoils`, y acreditarlo él en `receive` con `credit(town, spoils.wares)`. Nunca en los dos. Es lo que hace salir al cruce (`revision/cruce`): descuenta de `trip.wares` del viaje asaltado y acredita `trip.spoils` él mismo al regreso. Acá nadie toca `trip.spoils`.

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
  { cloth: n, gold, imports: n },
  this.armoury(town, now),
);
// { wares, gold }: lo que sale del depósito y el oro de más por lo que falta
```

`gold` es el oro que ya cuestan sin recargo. Si al lado del puerto no hay recargo, no se gastan efectos. En la primera semana no pide nada.

La pieza de unidades dice cuánta ropa y cuántos efectos lleva cada una. La milicia, que casi no se viste, pasa `cloth: 0`. Los que gastan ropa por día se cuentan en `dependents().clad`.

## Para la lealtad

La causa 11 de la lealtad ya los cuenta, 5 puntos por cada uno y hasta 15, dentro de `live`: lee `SUPPLIED`, que se calcula hora por hora. Así, si un vicio se acaba de noche, deja de contar a esa hora, mire quien mire. `vicesOf(town)` queda para quien quiera el dato de un pueblo ya puesto al día.

## Para el sitio

- El tasajo ya se come solo cuando se acaba el alimento. `larder(town)` dice cuánto hay en total.
- El campamento que tiene vicios se cansa la mitad: lo que llevó va en `trip.wares`, y `vicesIn(wares)` dice cuántos vicios distintos hay.
- Las catorce metrópolis no se atacan ni se gobiernan: `isMetropolis(city)`.

## La fecha de arranque

Hay un solo lugar: `reformed()` en `mundo.ts`. Hoy devuelve el comienzo del mundo. Al unir pactos tiene que devolver la fecha de la revisión.
