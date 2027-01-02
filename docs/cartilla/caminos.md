---
titulo: Caminos y pasos
grupo: mapa
resumen: Los ríos grandes se cruzan por un paso y salir del camino cuesta. Vos elegís por dónde van.
buscar: ruta, río, vado, puente, canoas, cordillera, rezagados, cruzar, peaje, pasar por, tarda en llegar, tarda mucho, ejército lento, marcha, velocidad
---

## Qué es

Por el camino se va rápido. A campo abierto se tarda más, y las carretas son las que peor la pasan.

Un río grande no se cruza por cualquier lado: hay que ir hasta un paso. Puede ser un vado, un paso de canoas o un puente: todos sirven igual. En el mapa los ves con su dibujo. La cordillera también se cruza solo por sus pasos. Los arroyos no frenan a nadie.

Si tu columna sigue por camino, podés [mandarle víveres](provisiones) desde un mercado que la alcance. A campo traviesa depende de las provisiones que ya lleva.

En un viaje largo fuera del camino, además, se queda gente atrás.

## Cómo hago

### Cómo elegir por dónde van

1. Tocá un lugar del mapa y elegí a quién mandás. {ir mapa}
2. Abrí el renglón que dice por dónde van.
3. Elegí una ruta. Cada una dice cuánto tarda, cuánto paga de peaje, qué ríos cruza y cerca de quién pasa.
4. Si querés que pasen por un lugar, elegilo en «Pasar por».

El juego se acuerda de lo que elegiste para ese destino. Los [envíos programados](envios) salen siempre por la misma ruta.

### Cómo decirles qué hacer si les cierran el paso

1. En el mismo renglón, buscá «Si les cierran el paso».
2. Elegí si toman otro camino, si esperan o si vuelven.

Un puesto que cobra no está cerrado. Si elegiste no pagar, o no alcanza el oro, buscan otro camino sin esperar.

### Cómo cambiarles el camino cuando ya salieron

1. Tené un chasqui libre en la posta. {ir posta}
2. Tocá en el mapa el paso, la posta o la ciudad por donde querés que vayan.
3. Elegí a quiénes. {ir mapa}
4. El chasqui los alcanza y les lleva la orden. Hasta ese momento siguen por donde iban.

Si ya dejaron atrás ese lugar, el chasqui no sale.

### Cómo perder menos gente en el viaje

1. Elegí la ruta con menos parte fuera del camino.
2. Si vas lejos, hacé que pasen por una posta o una ciudad.
3. Tené un [hospital](hospital): ahí se curan los que se enferman.

## Números

| Qué                                       | Cuánto                                                         |
| ----------------------------------------- | -------------------------------------------------------------- |
| Tropa y chasquis a campo abierto          | {regla(602, 1) \| veces} de lo que tardan por el camino        |
| Carretas y cañones a campo abierto        | {regla(602, 2) \| veces} de lo que tardan por el camino        |
| Pasos en todo el mapa                     | {regla(608)}                                                   |
| Rutas para elegir, como mucho             | {regla(607)}                                                   |
| Lugares en «Pasar por», como mucho        | {regla(606)}                                                   |
| Rezagados, de cada {fijo cien} soldados   | {regla(603, 0)} cada {regla(603, 1) \| horas} fuera del camino |
| De los rezagados, los que van al hospital | {regla(603, 2) \| parte}                                       |
| Cada cuánto miran si abrieron el paso     | {regla(605, 0) \| horas}                                       |
| Lo más que esperan                        | {regla(605, 1) \| horas}                                       |

En el monte, la sierra y la costa se tarda todavía más. Quien vuelve a casa no pierde a nadie.

Si son pocos, los rezagados salen por sorteo: un grupo chico a veces pierde a uno y a veces a ninguno. Después de lo más que esperan, buscan otro camino, y si no hay, vuelven.

## Palabras

- **Paso:** el lugar por donde se cruza un río grande o la cordillera.
- **Vado:** donde el río es bajo y se cruza a pie.
- **Rezagados:** los que se quedan atrás en el viaje. Vuelven solos a su pueblo.

## De dónde sale

Ejércitos y carretas buscaban los mismos pasos, y muchos del mapa son los de la época: el de Santo Tomé, el del Durazno, el Puente de Márquez. Los demás los puso el juego, donde el río es más angosto. Cuánto se tarda y cuántos se quedan atrás también lo decidió el juego.
