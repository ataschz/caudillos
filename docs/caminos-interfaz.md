# Los caminos, para quien programa otra pieza

Las cuentas están en `reglas/caminos.blood` y `reglas/rios.blood` (reglas 600 a 629). En el servidor, en `servidor/src/camino.ts` y `servidor/src/rutas.ts`.

## Calcular una ruta

```ts
import { FEET, travel, WARRIORS, WHEELS } from "./camino";

const { cost, route, steps } = travel([x, y], [u, v], {
  who: WHEELS, // FEET si no se dice
  via: [[a, b]], // lugares por donde pasar, en orden
  around: [[c, d]], // lugares que rodea si puede
  shy: [[e, f]], // lugares que evita si no es mucho más largo
});
```

- `cost` son celdas de campo abierto. Para el tiempo: `cost * pace * mud` segundos de juego, y después se divide por `this.haste`.
- `who` es lo que cuesta salir del camino: `WARRIORS` (0) cruza por donde quiere, como los malones; `FEET` (1) es gente de a pie, a caballo y chasquis, el doble; `WHEELS` (2) son carretas y cañones, el triple. El número sale de `treadOf(march)`, en `mundo.ts`. `ANYWHERE` (3) es todo el mundo hasta la fecha de la revisión: cruza por cualquier lado y tarda lo mismo que siempre. `SUPPLY_CART` (4) es la carreta de víveres que sale a alcanzar una columna. Va por camino y puede salir de él en los extremos hasta una legua.
- **Dentro de `mundo.ts` usen `this.lookFor(desde, hasta, voyage)`**, que recibe lo mismo que `travel` y elige según la fecha. `travel` a secas ignora la fecha.
- Para saber si alguien se cruza con quien está en una celda, `this.meets(route, x, y)`: en un paso, solo quien lo cruza. Da la parte del viaje, de 0 a 10.000, o -1.
- `FEET` y `WHEELS` cruzan los ríos grandes y la cordillera solo por un paso. Los arroyos, por cualquier lado.
- Siempre devuelve una ruta. Si no hay ninguna (una isla), la hace como los guerreros y pone `isLost`.

Las últimas 200 quedan guardadas, así que repetir la misma pregunta no cuesta. No cambies lo que devuelve. Una nueva tarda unos milisegundos: no la hagas para muchos viajes juntos, ni en cada paso. Descartá antes con la distancia en línea recta, como hace `cutOff` en `pueblos.ts`.

### La distancia por camino entre dos puntos

`travel(desde, hasta, { who }).cost`. Da lo mismo de ida que de vuelta. En el navegador es `find(desde, hasta, { who }).cost`, de `juego/src/caminos.js`, y da el mismo número.

## Qué se guarda de un viaje

En la columna `trip` de `march`, que es un texto JSON:

| Campo    | Qué es                                                                                                                                                                                                           |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `route`  | La ruta: una lista plana `[x, y, parte, x, y, parte, ...]` con cada vuelta del camino. `parte` va de 0 a 10.000 y es qué parte del tiempo del viaje pasó al llegar ahí.                                          |
| `tread`  | El `who` con el que salió. Los viajes anteriores al cambio no lo tienen: conservan su ruta y su hora, y no pierden rezagados.                                                                                    |
| `way`    | Lo que eligió el jugador: `{ via, mode, shut }`. `mode` es `barata` o `aliada`, y `shut` es `esperar` o `volver`. Sin `way` va por la más corta y, si está cerrada, busca otra. Las vueltas a casa no lo llevan. |
| `pass`   | Qué hace con los peajes, como antes: `pagar`, `rodear` o `fuerza`.                                                                                                                                               |
| `shun`   | Los puestos que ya está rodeando.                                                                                                                                                                                |
| `run`    | De qué envío programado es: `envio:3` o `casa:5`. El próximo no sale mientras haya uno.                                                                                                                          |
| `astray` | Milisegundos que ya anduvo fuera del camino antes de pelear por un paso.                                                                                                                                         |
| `pace`   | Milisegundos por celda de campo abierto.                                                                                                                                                                         |

Una orden trae lo mismo en `paso` y en `ruta: { por: [[x, y]], modo, cierre }`, y la lee `readWay(order)`, que devuelve `{ pass, way }` para poner en `trip`.

## Dónde está alguien en un momento

`whereabouts(march, now)` devuelve `{ x, y, next, until }`: dónde está (con decimales), la próxima vuelta y cuándo llega ahí. Sirve para todas las marchas: ejércitos, carretas, chasquis, malones y vueltas. Un chasqui va y vuelve en una sola marcha, con la ruta de ida y vuelta adentro.

- `closest(route, x, y)`: qué tan cerca pasa de un punto y en qué parte del viaje.
- `onwards(march, now, resto, dura)`: la ruta de quien cambia de idea a mitad de camino, con lo andado adentro.
- `backwards(march, now)`: `{ lasts, route }`, lo ya andado, al revés, para volver, sin lo que estuvieron parados.
- `cutOff(prey, from, pace, now)`, en `pueblos.ts`: dónde alcanza alguien a una marcha.

Para cambiarle el camino a una marcha: `this.recount(march, now)` antes, guardar `x`, `y`, `arrive` y `trip`, y después `this.track(id)`. Si cambia adónde va, también `this.alert(id)`.

## Por qué pasos cruza

`crossings(route)` devuelve, en orden, `[{ kind, share, x, y }]`: 1 vado, 2 paso de canoas, 3 puente, 4 paso de montaña. `share` es la parte del viaje en la que llega: el momento es `depart + (share / 10_000) * (arrive - depart)`. Se calcula de la ruta, así que también sirve para la de un viaje viejo.

- `rule(600, x, y)`: qué paso hay en una celda, 0 si ninguno.
- `rule(601, x, y, u, v)`: qué hay entre dos celdas que se tocan: 0 nada, 1 un río grande, 2 la cordillera.
- `rule(609, x, y, u, v)`: 1 si se puede pasar a pie de una celda a la de al lado.
- `wild(route)`: qué parte del tiempo, de 0 a 1, va fuera del camino.
- `rule(604, soldados, horas)`: cuántos se rezagan, con decimales. Lo que sobra se sortea con `drawn(n)`, de `rezagados.ts`.
- `juego/src/pasos.js` tiene la lista con los nombres, para el mapa: `[x, y, clase, nombre, río]`.

## Enganches en `mundo.ts`

| Dónde                            | Qué                                                                                                                                                                           |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `treadOf(march)`                 | Si va de a pie, con carretas o es un malón.                                                                                                                                   |
| `voyage(march, now)`             | Lo que se le pasa a `travel`: qué rodea, por dónde pasa y quién es. Úsenla para recalcular cualquier viaje en marcha: saltea los lugares por los que ya pasó.                 |
| `depart(march, ...)`             | Calcula la ruta al salir y la guarda. Una marcha nueva solo tiene que poner `...readWay(order)` en su `trip`.                                                                 |
| `divert`, `reorder`, `turn`      | El chasqui que les cambia el destino o la ruta a los que están en camino, y la marcha que dobla. Con el mismo destino y otra `ruta` sirve también para carretas.              |
| `gate`, `sidestep`               | Alguien llega a un puesto que no lo deja pasar.                                                                                                                               |
| `SEARCHES`, `explore`            | El límite de órdenes que buscan un camino. Una orden nueva que mande a alguien va en esa lista.                                                                               |
| `undone(trip)`                   | El mismo viaje sin la ruta elegida, para la vuelta.                                                                                                                           |
| `this.alliesOf(id)`              | Con quién tiene pacto. En la pantalla, `pacts.mates()`.                                                                                                                       |
| `strangers(dueño, destino, now)` | Los pueblos que evita «Por tierra de aliados»: los conocidos con dueño que no es uno ni alguien con pacto. Entran los 300 más cercanos al destino, igual que en el navegador. |

## Quién tiene un paso

El detalle está en [pasos.md](pasos.md).

- `servidor/src/pasos.ts`: `isPass`, `isPublic` (no se puede cerrar), `isBeside` (un pueblo pegado) y `GUARD`, la clase 4 de `post`.
- `this.holder(x, y)`, en `mundo.ts`: quién tiene un paso, o nadie. Cuenta puestos y guardias a 2 celdas o menos, con gente adentro.
- `this.dues(post, rules, id, facción)`: lo que le pide a alguien, `[carretas, ejércitos]`, con -1 si no lo deja pasar.
- `rule(614, x, y)`: el suelo de la batalla por un paso. Quien ataca un paso de río lleva la marca 640: preguntá por el bit, `/640%2 == 1`.
- `rule(611, x, y)`: 1 si desde ahí se alcanza un paso de metrópolis.
