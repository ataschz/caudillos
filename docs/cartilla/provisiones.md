---
titulo: Provisiones
grupo: guerra
orden: 20
resumen: Para pelear lejos hay que llevar comida, y mulas que la carguen.
buscar: víveres, comida, mulas, lejos, viaje, abastecimiento
---

## Qué es

Cerca de tu pueblo la tropa va con lo puesto. Más lejos carga comida para la ida y la vuelta, y la llevan las mulas de tu [establo](establo). Lo que sobra y las mulas vuelven con el ejército.

En lugar de alimento podés mandar [tasajo](generos): pesa menos y pide menos mulas.

## Cómo hago

### Cómo mandar un ejército lejos

1. Juntá mulas antes: crialas en el establo o [compralas](comercio-ciudades). {ir establo}
2. Al armar el ataque mirá cuánta comida y cuántas mulas pide.
3. Si tenés tasajo, marcá que lo lleven.
4. Si no te alcanza, mandá menos gente o salí desde un pueblo que esté más cerca.

### Cómo alcanzar a tu tropa

1. En **En camino**, tocá **Mandar víveres** debajo de tu columna. Elegí el pueblo de salida. Tiene que estar sobre el camino o al lado. Si está sublevado o tiene el cerco cerrado, elegí otro.
2. Fijate cuánto le va a caber al llegar, a ojo. Elegí cuánta comida cargar. Si la tropa lleva tasajo, mandale tasajo.
3. Podés [sumar escolta](cruce). Las carretas pagan peaje y pueden sufrir asaltos.

La columna tiene que seguir por camino hasta el encuentro. Si se desvía, llega antes o una pelea los demora y no coinciden, recibís un parte y la carreta vuelve con lo que lleva. Si se encuentran, la tropa carga lo que le cabe y el resto vuelve al pueblo.

## Números

| Qué                                                                               | Cuánto                                                                                                                                     |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Van con lo puesto hasta unas                                                      | {redondo(regla(292) * 1800 / regla(12, lancero))} leguas de ida a pie, o {redondo(regla(292) * 1800 / regla(12, jinete))} a caballo        |
| Comida de más, por las dudas                                                      | {codigo(reglas/provisiones, RESERVE) \| %}                                                                                                 |
| Lo que carga cada mula                                                            | {regla(295)} de alimento                                                                                                                   |
| Un tasajo alimenta como                                                           | {regla(639, 4)} de alimento                                                                                                                |
| Por ejemplo, {fijo 30} lanceros a {redondo(3 * 3600 / regla(12, lancero))} leguas | {regla(290, 30 * regla(7, lancero), 6)} de alimento y {regla(291, regla(290, 30 * regla(7, lancero), 6), 30 * regla(7, lancero), 6)} mulas |

Si no vuelve nadie, la comida y las mulas quedan para quien se defendió.

## Palabras

- **Víveres:** la comida que un ejército lleva para el camino.

## De dónde sale

Hubo ejércitos que salieron con más mulas que soldados, y con charqui y galleta para quince días. Y hubo jefes que soltaron a los rendidos, y varios se pasaron a su causa. Las cantidades las decidió el juego.
