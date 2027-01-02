---
titulo: La herrería
grupo: tropa
orden: 30
resumen: Mejora las armas, la ropa y las herramientas de todo el pueblo, y recompone armas.
buscar: mejoras, armas, ropa, arados, hachas, picos, equipo, forjar, mejorar soldados, mejorar tropa
---

## Qué es

Mejora al pueblo entero, no a cada soldado. Se hace **una mejora a la vez**: elegir cuál va primero es la decisión.

La tropa pelea con lo que tenía su pueblo **cuando salió**. El equipo ayuda, pero no da vuelta quién le gana a quién.

{rige revision} También **recompone** una parte de los fusiles de tus caídos, y te los deja como [efectos de ultramar](generos). Armas nuevas no hace.

## Cómo hago

### Cómo mejorar las armas o las herramientas

1. Levantá la {pide herreria 1}. {ir herreria}
2. Elegí una mejora. Si recién empezás, las herramientas se pagan solas; si vas a la guerra, armas y ropa.
3. Esperá a que termine para empezar otra.

## Números

| Mejora           | Por nivel                                           | El primer nivel cuesta                                                                                                |
| ---------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Armas            | La tropa pega {regla(265, 0, 1) \| %} más fuerte    | {regla(260, 0, 1, madera)} de madera, {regla(260, 0, 1, oro)} de oro y {regla(260, 0, 1, piedra)} de piedra           |
| Ropa             | Recibe {regla(265, 1, 1) \| %} menos daño           | {regla(260, 1, 1, alimento)} de alimento, {regla(260, 1, 1, oro)} de oro y {regla(260, 1, 1, cueros)} de cueros       |
| Arados           | {regla(264, alimento, 2, 1) \| %} más de alimento   | {regla(260, 2, 1, madera)} de madera, {regla(260, 2, 1, oro)} de oro y {regla(260, 2, 1, piedra)} de piedra           |
| Hachas y sierras | {regla(264, madera, 3, 1) \| %} más de madera       | {regla(260, 3, 1, alimento)} de alimento, {regla(260, 3, 1, oro)} de oro y {regla(260, 3, 1, piedra)} de piedra       |
| Picos            | {regla(264, oro, 4, 1) \| %} más de oro y de piedra | {regla(260, 4, 1, alimento)} de alimento, {regla(260, 4, 1, madera)} de madera y {regla(260, 4, 1, piedra)} de piedra |

Cada nivel cuesta {codigo(reglas/herreria, STEEPER) | letras} veces el anterior.

{rige revision} Lejos de un puerto, además, pide oro de más o efectos de ultramar: está en [Los géneros](generos).

{rige revision} Recompone un {regla(638, 1) | %} de los fusiles de tus caídos por cada nivel de la herrería.

::: niveles 1 3

| Nivel de la mejora | Pide                             | Tarda                              |
| ------------------ | -------------------------------- | ---------------------------------- |
| {n}                | {pide herreria regla(262, 0, n)} | {regla(261, 0, n) / 3600 \| horas} |

:::

Ahí también se forjan las lanzas de [los vecinos](vecinos).

{rige revision} Del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} son [obras mayores](obras-mayores), que tardan días y piden [géneros de otras regiones](obras-mayores-tabla). Cada uno deja que una mejora más llegue al nivel {regla(263, 1)}. Para otra, hay que subir la herrería de nuevo. Sirve a la línea y a las [unidades](unidades) que no son milicia, montoneros, llaneros ni gauchos:

::: niveles 1 5

| {rige revision} Nivel | Mejoras que pueden llegar    |
| --------------------- | ---------------------------- |
| {regla(725, 2) + n}   | {regla(724, herreria, n, 0)} |

:::

{rige revision} Ese último nivel puede pedir hasta {regla(637, 4)} [efectos de ultramar](generos). Si tu pueblo está a menos de {codigo(reglas/generos, AT_HAND)} leguas de un puerto abierto, no pide ninguno.

## De dónde sale

En 1816 todos los herreros de Buenos Aires trabajaron en miles de pares de herraduras para el ejército. La falta de ropa era uno de los motivos que daban los desertores. En esos años aparecieron los arados con reja de hierro. Cuánto ayuda cada cosa lo decidió el juego.
