---
titulo: Defender tu pueblo
grupo: guerra
orden: 30
resumen: Qué hacer si te atacan y cómo evitar que te saqueen, también cuando no estás.
buscar: me atacan, defensa, aviso, mangrullo, torres, saqueo, protección, ataque en camino, de noche, mientras duermo, me sacan el pueblo, perder el pueblo, conquistar mi pueblo, quién me ataca, cuántos soldados trae, qué puedo hacer si me atacan, en dos horas
---

## Qué es

En un ataque, lo peor que puede pasar es que se lleven lo que el galpón no esconde. Pelean los soldados que estén en casa, los [vecinos con lanza](vecinos), las torres del mangrullo y quienes te hayan prestado tropa.

{hasta pelea} Un pueblo nunca se pierde.

{rige pelea} Un pueblo solo **se pierde en un [sitio](sitio)**, y eso lleva días: hay tiempo de pedir ayuda.

Si no estás, la batalla se resuelve sola con lo que dejaste.

## Cómo hago

### Cómo prepararme para irme a dormir

1. Gastá lo que tengas de más: lo que no está no se lo llevan.
2. Dejá soldados en casa y [lanzas](vecinos) en la herrería. {ir herreria}
3. Subí el mangrullo: ve antes y pelea como torre. {ir mangrullo}
4. Activá los [avisos](ajustes) para enterarte si alguien viene.
5. {rige pelea} Cuidá la [lealtad](lealtad) y guardá comida: es lo que más aguanta un sitio.

### Cómo defenderme de un ataque que ya viene

1. Tocá el aviso: dice cuándo llega. Cuántos son, solo si lo ve un [mangrullo](mapa). {ir pueblo}
2. Traé tropa de otro pueblo tuyo, o pedí ayuda en el [grupo](ayuda).
3. Si podés, entrá a dirigir la batalla: con las torres de tu lado se gana más.

## Números

| Qué                                     | Cuánto                                     |
| --------------------------------------- | ------------------------------------------ |
| Para entrar a dirigir, desde que llegan | {codigo(servidor/mundo, WAIT) \| ms fijos} |
| Protección de quien empieza             | {codigo(servidor/mundo, SHIELD) \| ms}     |

La [zanja](zanja) y una [capilla](iglesia) también ayudan.

::: tuyo
Hoy, si te saquean, quedan escondidos {entero(regla(5, nivel(galpon)) * regla(306, negocios))} de oro y {regla(5, nivel(galpon))} de cada uno de los demás recursos.

:::
