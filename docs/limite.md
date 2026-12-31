# Cuánta tropa entre todos los pueblos

Una sola ciudad tiene que alcanzar para jugar, y fundar otra no puede ser la forma de duplicar el ejército. Con más de un pueblo hay un límite de tropa para todos juntos. Las reglas están en [limite.blood](../reglas/limite.blood), el servidor en [limite.ts](../servidor/src/limite.ts) y lo que se ve en [limite.js](../juego/src/limite.js). Es **una decisión de diseño**, no un dato histórico.

## Cómo es

- **Con un solo pueblo no hay límite.** Se reclutan los hombres que haya, como siempre.
- Con dos o más, el pueblo donde entra más gente suma **todos sus hombres** de 18 a 49 años, que son 24 de cada 100 lugares. Cada uno de los demás suma **la cuarta parte** de los suyos.
- Se cuenta por el lugar que hay y no por la gente que vive hoy, así una epidemia o una expedición no lo bajan. Crece con las casas, la comandancia y las obras del campo.
- El que cuenta entero es el más grande y no el primero. Así, quien hizo crecer más al segundo pueblo no pierde, y ampliar cualquiera nunca baja el límite.
- Las ciudades conquistadas cuentan como un pueblo más.
- **Nadie pierde un soldado.** Quien está por encima conserva a todos. Los puede mover, mandar a pelear, prestar y especializar. Lo único que no puede es sumar más hasta tener lugar.

## Qué cuenta

| Quién                                            | Cuenta                                                                 |
| ------------------------------------------------ | ---------------------------------------------------------------------- |
| En casa, en camino, en batalla o de guardia      | Sí                                                                     |
| Los que se entrenan o se especializan            | Sí, una sola vez. Especializar no suma a nadie                         |
| Los heridos de la tropa                          | Sí, porque vuelven a la tropa. Los vecinos heridos no                  |
| Los que prestaste a un amigo, peleen o esperen   | Sí, para quien los mandó                                               |
| Los que te prestaron                             | No. Son del límite de quien los manda, en [auxilio.md](auxilio.md)     |
| Los cañones                                      | Sus 3 artilleros cada uno                                              |
| La partida del caudillo                          | No. No se reclutan, son 12 como mucho y tienen su límite en el respeto |
| Los vecinos con lanza                            | No. Siguen siendo gente del pueblo                                     |
| Los de un pueblo o una ciudad que perdiste       | Sí, mientras vuelven y después                                         |
| Los voluntarios que se suman al tomar una ciudad | Sí. Entran siempre, aunque pasen el límite                             |
| Los vecinos que el Cabildo ofrece como lanceros  | Sí. Si no entran, ese asunto no aparece                                |

La cuenta es de cada caudillo, así que pasar tropa de un pueblo a otro o prestarla no la cambia.

## Por qué hacía falta

Antes no había un límite escrito. El freno eran los hombres de cada pueblo, y tenía un agujero: si la tropa pasaba a otro pueblo propio, en el primero volvían a aparecer hombres para reclutar, sin fin.

Se simularon 90 días con las reglas de verdad y pueblos parejos, que reclutan cada día a todos los que pueden. Soldados al día 90:

| Obras en nivel | Pueblos | Antes | Antes, pasando la tropa a otro pueblo | Ahora, de las dos formas | Contra uno solo |
| -------------- | ------- | ----- | ------------------------------------- | ------------------------ | --------------- |
| 5              | 1       | 90    | 90                                    | 90                       |                 |
| 5              | 2       | 180   | 403                                   | 112                      | 1,24 veces      |
| 5              | 4       | 360   | 492                                   | 156                      | 1,73 veces      |
| 8              | 1       | 140   | 140                                   | 140                      |                 |
| 8              | 2       | 280   | 355                                   | 175                      | 1,25 veces      |
| 8              | 4       | 560   | 766                                   | 245                      | 1,75 veces      |
| 10             | 1       | 174   | 174                                   | 174                      |                 |
| 10             | 2       | 348   | 687                                   | 217                      | 1,25 veces      |
| 10             | 4       | 696   | 881                                   | 303                      | 1,74 veces      |

La tabla es de antes de las afueras y de que las casas dieran más lugar. Desde el 29 de diciembre de 2026, un pueblo solo con todo en nivel 5 tiene hombres para 107 soldados, en 8 para 180 y en 10 para 234. La proporción entre uno y varios pueblos no cambia, porque sale del lugar de cada uno.

**Los malones.** El más grande que le puede tocar a un pueblo con todo en nivel 5 es de 27, en 8 de 52 y en 10 de 72. Con cuatro pueblos y la tropa repartida quedan 39, 61 y 75 en cada uno. Todavía se pueden cuidar los cuatro, pero ya no sobra para salir a atacar con todo.

## A quién perjudica

- **A quien ya tiene varios pueblos o ciudades llenos de tropa.** No pierde a nadie, pero no puede reponer a los que caigan hasta quedar por debajo del límite.
- **A quien junta hombres de más con un solo pueblo**, por ejemplo con los rendidos que trae de una expedición, y después funda. Pasa a tener límite y puede quedar por encima. Por eso el límite nuevo se ve antes de fundar.
- A quien tiene un solo pueblo no le cambia nada.

**Dudas.** La cuarta parte es una elección nuestra y falta verla jugada. Está en un solo lugar, `BESIDES`.
