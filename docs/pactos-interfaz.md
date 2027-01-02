# Interfaz de los pactos para las demás piezas

Todo lo de acá funciona solo desde que empieza la revisión. Sin fecha, nadie puede firmar un pacto y el juego sigue como antes.

## La fecha de arranque: `servidor/src/revision.ts`

La fecha es la variable `DOMINIOS_REVISION` del servidor, por ejemplo `2027-01-20T21:00:00-03:00`. Vacía quiere decir que no hay fecha.

| Función             | Dice                                                     |
| ------------------- | -------------------------------------------------------- |
| `begunAt(env, now)` | Cuándo empezó, o `undefined` si todavía no               |
| `opensAt(env, now)` | Cuándo terminan las 72 horas, o `undefined` si no empezó |
| `isOpen(env, now)`  | Si ya pasaron las 72 horas                               |

En las pruebas: `DOMINIOS_REVISION: new Date(Date.now() - 1000).toISOString()`. Las 72 horas se dividen por `DOMINIOS_PRISA`.

## Las preguntas

Desde `mundo.ts`, `a` y `b` son ids de jugador y `player` y `foe` son filas de `Player`.

| Pregunta                                       | Cómo                                                                                                                                                |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| ¿Tienen pacto?                                 | `this.embassy.pacts.have(a, b)`                                                                                                                     |
| ¿Con quiénes tiene pacto?                      | `this.embassy.pacts.of(a)`, una lista con `who` y `since`                                                                                           |
| Los ids de quienes tienen pacto con alguien    | `this.alliesOf(a)`, un `Set`. En la pantalla, `pacts.mates()`, con los nombres                                                                      |
| ¿`a` protege a `b` por tributo?                | `this.embassy.protects(a, b)`                                                                                                                       |
| ¿Se pueden pelear?                             | `this.barred(foe, player, now, esCiudad)`: vacío si pueden. Si no, `propia`, `pacto`, `coalicion`, `faccion` (solo antes de las 72 horas) o `nuevo` |
| Lo mismo sin mirar la protección de bienvenida | `this.bond(a, b, now)`                                                                                                                              |
| ¿Se pueden ayudar con tropa y recursos?        | `this.helps(a, b)`: misma facción o pacto                                                                                                           |

`barred` es para cuando un ejército llega. Al dar la orden usá `this.confront(player, foe, esCiudad, now, acto)`, que la rechaza y le explica al jugador por qué.

## Sumar una orden hostil

```ts
import { hostile } from "./pactos";
hostile("sitio", "No se sitian");
```

Con eso, `this.confront(player, foe, ciudad, now, "sitio")` la rechaza si hay pacto. Nadie tiene que tocar `pactos.ts`.

## La traición

`this.betray(player, x, y, now)`, antes de la orden y solo si el jugador mandó `traicion: true`. Mira quién gobierna ese lugar según lo que el jugador sabe. Si tienen pacto:

- el pacto y su tributo se terminan en ese momento;
- la tropa prestada entre los dos vuelve a su casa;
- queda anotado toda la temporada en la ficha de quien traiciona;
- el otro recibe el parte.

Si no hay pacto, no hace nada.

Se rompe al dar la orden, como cualquier ataque, que se avisa cuando sale la tropa. El plan hablaba de mangrullos y eso no se hizo: ver «Dónde se apartó del plan» en [pactos.md](pactos.md). Salir al cruce contra alguien con quien hay pacto no tiene traición: se rechaza.

## El tributo: `servidor/src/tributo.ts`

Sirve para cualquier motivo. Una capitulación se escribe así:

```ts
this.embassy.tributes.impose(
  { payer, payee, share: 0.5, until, why: "capitulacion" },
  now,
);
```

- `share` va de 0 a 0,5 (regla 534) y `until` es un momento, o `null` si no termina solo.
- Si los dos comparten equipo o red, la alerta le llega al equipo sin llamar a nada. Otro `impose` entre los dos, más tarde, es otra alerta.
- Se cobra una vez por hora del mundo. Sale de lo que sobra después de comer y pagar sueldos.
- Entre todos sus tributos nadie paga más de la mitad de lo que produce (regla 534). Si suman más, todos bajan en la misma proporción.
- Para un pago de una sola vez, `mostReceived(porHora)` de `tributo.ts` dice cuánto es lo más que se recibe en 24 horas, con todos los recursos sumados. En `mundo.ts`, `mostReceived(this.made(id))` lo da para un caudillo. Recibe otras horas como segundo dato.
- Vale para todos los motivos: no se cobra mientras quien paga tenga la protección de bienvenida, y entre todos sus tributos nadie recibe más que lo que producen sus pueblos (regla 537).
- `tributes.between(a, b, why)` lo busca en los dos sentidos y `tributes.lift({ payer, payee, why })` lo termina.
- `embassy.collect(now)` devuelve los que terminaron por fecha. Se llama en `happen()`, en el caso `tribute`: ahí va lo que tenga que pasar cuando vence una capitulación.

Para que dos caudillos no se ataquen mientras dura una capitulación, sumá ese motivo en `bond`.

## Enganches en `mundo.ts`

- `warnFriends(id, aviso)`: avisa al celular a todos los que tienen pacto con alguien.
- `recallFrom(quienPresta, anfitrión, motivo, now)`: la tropa prestada vuelve a casa. Si está peleando, vuelve al terminar.
- `standDownFrom(dueño, rival, now)`: los ejércitos que iban contra alguien pegan la vuelta.
- `embassy.fell(id, now)`: cayó un pueblo de ese caudillo, así que deja de pagar tributo por protección. Ya se llama cuando otro caudillo gana un asalto en un pueblo o una ciudad. No se llama por un puesto.
- `embassy.lost(dueño, carta)`: una carta que no llegó. Si un chasqui con `trip.carta` no llega a destino, hay que llamarla.
