# Interfaz de las unidades para las demás piezas

Cómo sumar, restar y repartir ejércitos sin contar a nadie dos veces. La pieza está en [unidades.md](unidades.md).

Un ejército es una lista: `[lanceros, fusileros, jinetes, carretas, cañones]` y, si lleva unidades, once lugares más que dicen **cuántos de los de arriba** son de cada una. Por eso no se suma ni se resta a mano: con `reduce` o `map` se cuenta dos veces a cada uno o se pierde su unidad. `servidor/tests/ejercitos.test.mjs` recorre el servidor y falla si alguien lo hace.

## En el servidor: `servidor/src/unidades.ts`

| Función                          | Qué hace                                                                                                 |
| -------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `sum(troops)`                    | Cuánta gente es                                                                                          |
| `add(a, b)` y `less(a, b)`       | Suma y resta, con las unidades de los dos                                                                |
| `spared(a, b)`                   | Lo mismo que `less`, sin bajar de cero                                                                   |
| `fighters(troops)`               | Los soldados, sin carretas ni cañones                                                                    |
| `split(troops)` y `joined(list)` | Separa en grupos que no comparten a nadie, para sortear o repartir, y vuelve a juntarlos                 |
| `tidy(troops)`                   | Saca las unidades que no están y nunca deja más que soldados de su familia                               |
| `written(troops)`                | Lo mismo como texto. Así se guarda siempre                                                               |
| `reckoned(troops, each)`         | Suma algo de cada uno según quién es: carga, comida, sueldo                                              |
| `portions(groups, left)`         | En `auxilio.ts`. Cuántos le quedan a cada dueño cuando pelearon juntos                                   |
| `rescued(fallen, saved)`         | En `salud.ts`. Quiénes de los caídos salva el hospital                                                   |
| `carry(...)`                     | En `mundo.ts`. Devuelve `{ hurt, loose, saved }`: a la cama, dispersos que se juntan de nuevo y el total |

## En el juego: `juego/src/unidades.js`

Lo que llega del servidor pasa por `unpack`: las listas quedan de tres o cinco lugares y las unidades aparte, en `.units`. Ahí sumar la lista ya da la gente que es. Cuando puede llegar cualquiera de las dos formas, `heads(troops)` dice cuántos son.

## La fecha

Todo espera a la fecha de la revisión. En el servidor, `this.musters(now)` dice si ya se recluta y cuesta como ahora, y una batalla es de las nuevas si su viaje lleva `era`. En el juego, `hasBegun()`.

## Quién puede perseguir

`chases(group, attack)`, en `cruce.ts`: si entre los de a caballo de una columna llegan a la mitad (regla 688) de los que la hostigan.
