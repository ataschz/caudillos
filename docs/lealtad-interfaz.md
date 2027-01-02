# La lealtad, para quien programa otra pieza

Qué es y cuánto vale cada cosa está en [lealtad.md](lealtad.md). Las cuentas están en `reglas/lealtad.blood` (reglas 500 a 511) y lo que recuerda el servidor, en `servidor/src/lealtad.ts`.

## Dónde se guarda

En la columna `town.mood`, un texto JSON que `mundo.ts` ya trae abierto en `town.mood` (tipo `Mood`):

| Campo                   | Qué es                                                                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `value`                 | La lealtad, de 0 a 100, en el momento `town.at`. Sin este campo, el pueblo arranca en el valor que le toca.                              |
| `tended`                | Cuándo le dieron la última orden.                                                                                                        |
| `won`, `sacked`, `levy` | Hasta cuándo se habla de la defensa ganada, del saqueo y de la leva de muchachos.                                                        |
| `unrest`, `warned`      | En un pueblo que no es la capital: desde cuándo está por debajo de 30 y sin guarnición, y de cuál de esas veces ya se le avisó al dueño. |
| `seized`                | Si fue tomado: con menos de un soldado cada 6 vecinos, pierde 20.                                                                        |
| `siege`                 | El sitio: `{began, from, grip, bottom}`.                                                                                                 |

Antes de la fecha de `DOMINIOS_REVISION` la columna queda en `{}` y nada se escribe ahí: quien cambie `mood` desde otra pieza tiene que preguntar antes por `this.loyalSince(town, now)`, que dice desde cuándo cuenta la lealtad de ese pueblo o ciudad, o `undefined` si todavía no.

No hay relojes ni alarmas: la lealtad se calcula hora por hora dentro de `live`, junto con la producción, cuando alguien pone el pueblo al día.

## Leerla al día

```ts
this.settle(town, now); // pone el pueblo al día y lo guarda
const { value } = town.mood; // undefined mientras su lealtad no cuenta: ver loyalSince
```

Sin guardar: `this.grow({ ...town }, now).loyalty`, que da `{ value, aim, causes, slots }`. `aim` es a dónde va y `causes` son pares `[causa, puntos]`. El navegador recibe lo mismo en `town.loyalty`, solo del pueblo propio.

Para quien mira de afuera: `rule(505, value)` da 0 baja, 1 media o 2 alta.

## Cambiarla

Siempre en este orden: `this.settle(town, now)`, cambiar `town.mood`, `this.store(town)`. Las funciones devuelven el `Mood` nuevo:

| Función                                        | Qué hace                                                                                                                                                                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `attacked(mood, isLost, now, this.tempo)`      | 24 horas con la causa «defensa ganada» (`CAUSE.won`) o «saqueo» (`CAUSE.sacked`).                                                                                                                |
| `shaken(mood, points, now, this.tempo)`        | Baja esos puntos de golpe. En un sitio, nunca más de lo que permite el sitio mínimo.                                                                                                             |
| `cheered(mood, points)`                        | Sube esos puntos de golpe.                                                                                                                                                                       |
| `besiege(mood, { grip, bottom?, from? }, now)` | Empieza un sitio o cambia su fuerza. `grip` son los puntos que baja por hora real y `bottom`, hasta dónde (30 con el cerco abierto). Llamarla de nuevo cambia la fuerza sin reiniciar la cuenta. |
| `freed(mood)`                                  | Termina el sitio. El próximo empieza la cuenta de nuevo.                                                                                                                                         |

El sitio mínimo ya está adentro: 1,25 puntos por hora real desde que empezó, con cualquier `grip` y cualquier golpe. Con 60 son 48 horas. Un pueblo recién tomado, que arranca en 30, aguanta 48 horas si se pasa `from: 60`.

Durante un sitio la lealtad no sube, tampoco por las causas buenas. Lo que la frena (tropa prestada, vicios) o la apura (el hambre) va en el `grip`, y lo calcula la pieza del sitio cada vez que cambia algo.

Un pueblo tomado: `town.mood = { value: 30, seized: true, tended: now }`, cuando ya tiene el dueño nuevo.

Que la lealtad llegue a 0 no avisa a nadie: la hora se saca de `value` y `grip`, y la pone en su alarma la pieza del sitio.

## Agregar una causa

1. En `reglas/lealtad.blood`: un número nuevo en `cause(k, v, w)` y `CAUSES` con uno más. Las causas que dependen de la hora (las que cambian solas) van además en `ponder`. Con más de 15 causas hay que correr las salidas: `REASONS` empieza en 157, los géneros en 172 y lo que es solo de un pueblo que no es la capital ocupa los lugares 198 y 199, los últimos de `LIFE`, también en `motor.ts` y en `juego/src/poblacion.js`.
2. En `servidor/src/lealtad.ts`: su nombre en `CAUSE` y, si dura hasta que alguien haga algo, una fila en `lasting` y su dato en `Lasting`.
3. En `mundo.ts`, `causes()`: de dónde sale ese dato. Antes de que cambie, `this.catchUp(id, now)` pone al día el pueblo; si no, el cambio se aplica también a las horas que ya pasaron. Si cambia solo, a una hora que nadie vigila, va además en `unchanged()`.
4. En `juego/src/lealtad.js`: cómo se llama y qué puede hacer el jugador.

**Una causa que solo cambia con una orden** no necesita lugar en `live`: va en `lasting` y alcanza con su número en `cause()`. Así está la iglesia, la 15, sin tocar `CAUSES` ni correr las salidas. La próxima libre es la 16.

**Vicios:** la causa 11 vale 5 por cada uno, hasta 3. No pasa por `causes()`: un vicio se puede acabar a cualquier hora, así que la cuenta `ponder` con lo que `live` sabe en ese momento (`SUPPLIED`, en `reglas/generos.blood`). Si fuera un dato fijo, mirar el pueblo seguido daría otra lealtad que no mirarlo. No se pisa con `unchanged()`: ese corte parte el tramo por la capilla y el respeto, y cada pedazo sigue con lo que quedó en el galpón.

## Enganches en `mundo.ts`

| Dónde                              | Qué                                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `SCHEMA`, `modernize`, `takeHeart` | La columna, y el arranque de los pueblos que ya estaban.                                                |
| `tempo`                            | El ritmo del mundo, que piden las funciones de arriba.                                                  |
| `causes`, `place`, `heart`         | Lo que mueve la lealtad de un pueblo y no cambia solo; qué número de pueblo es; lo que leen las reglas. |
| `grow`                             | La calcula y la deja en `town.mood.value`.                                                              |
| `unchanged`, llamada en `grow`     | Parte la cuenta cuando se termina la capilla o baja el respeto.                                         |
| `storeHero`, `famed`               | Ponen al día el pueblo donde vive el caudillo antes de que se mude o cambie su respeto.                 |
| `lookAfter`, llamada en `obey`     | Atiende el pueblo que pasó por `mine()`, si la orden cambió algo.                                       |
| `train`                            | La leva de muchachos.                                                                                   |
| `summon`                           | Cuántos vecinos salen con las lanzas (regla 502).                                                       |
| `feel`                             | Defensa ganada, si el ataque fue serio (regla 510), o saqueo.                                           |
| `abandon`                          | Pone al día los otros pueblos, que dejan de contar uno.                                                 |

**Una orden nueva de un pueblo** lo atiende sola si usa `mine()` en `obey`. Si puede salir bien y dejar todo igual, que devuelva si cambió algo y va en `isDone`. Las que nunca cuentan están en `cares`.

Quien le cambie el dueño a un pueblo tiene que poner al día **antes** todos los pueblos de los dos caudillos (`this.renamed(id, now)`), porque cambia cuántos tiene cada uno.

Y después del cambio, `this.holdings.clear()`: el servidor recuerda qué pueblos tiene cada uno para no preguntarlo en cada mirada.

## Los pueblos que no son la capital

`spareOf(town, at)` en `mundo.ts` dice si un pueblo lo es (`place(town) > 1`) y cuántas horas lleva sin nadie que lo cuide. En las reglas, `effort` es lo que rinde todo menos el alimento, la carne y los negocios, que siguen con `zeal`, y `seethe` cuenta las horas. El aviso y la sublevación están en `servidor/src/descontento.ts`, que mira una vez por hora del mundo. El navegador recibe `loyalty.spare`, con esos dos lugares, y `loyalty.until`, hasta cuándo aguanta.

## Las ciudades históricas

Cuentan desde que se abren los sitios, salvo las 14 metrópolis: lo decide `loyalSince(town, now)` en `mundo.ts`. Lo de antes no cuenta: ese día arrancan en el valor que les toca. Su base de 80 sale de `seatOf(town.city)`. Cómo se toman está en [sitio.md](sitio.md).
