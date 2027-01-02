---
titulo: Minas que se agotan
grupo: pueblo
orden: 40
resumen: Las minas y canteras rinden cada vez menos, y se recuperan si descansan.
buscar: veta, cantera, oro, piedra, agotar, descansar, rinde menos, baja
---

## Qué es

Cuanto más se saca de una mina o de una cantera, menos da. Nunca llega a nada: cada nivel sube el piso y estira el plazo. Si la dejás descansar se recupera, pero mientras tanto no produce.

Chacras, aserraderos y vaquerías no se agotan.

## Cómo hago

### Cómo dejar descansar una mina

1. Tocá la mina o la cantera en el pueblo. {ir mina}
2. Tocá **Dejar descansar**. Sus peones quedan libres para otra obra.
3. Cuando quieras, tocá **Volver a trabajar**.

## Números

| Qué                                                    | Cuánto                                                              |
| ------------------------------------------------------ | ------------------------------------------------------------------- |
| Lo que tarda en bajar hasta el piso, en nivel {fijo 1} | {codigo(reglas/vetas, LODE) \| dias}                                |
| Lo mismo, en la sierra                                 | {codigo(reglas/vetas, LODE) * codigo(reglas/vetas, SIERRA) \| dias} |
| Recuperarse del todo                                   | {regla(398, 1, 2) \| dias} de descanso                              |

::: niveles 1 10

| Nivel | Lo menos que rinde      | Plazo                                                            |
| ----- | ----------------------- | ---------------------------------------------------------------- |
| {n}   | {regla(398, n, 1) \| %} | {redondo(codigo(reglas/vetas, LODE) * regla(398, n, 0)) \| dias} |

:::

Te avisa cuando llega a {fijo la mitad} y cuando toca el piso.

{rige revision} Del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} son [obras mayores](obras-mayores), que tardan días y piden [géneros de otras regiones](obras-mayores-tabla). Hacerlas en una mina sube a todas las minas del pueblo, y lo mismo con las canteras. Rinden más y su piso sube:

::: niveles 1 5

| {rige revision} Nivel | Rinde más                     | El piso sube                  |
| --------------------- | ----------------------------- | ----------------------------- |
| {regla(725, 2) + n}   | {regla(724, mina, n, 0) \| %} | {regla(724, mina, n, 1) \| %} |

:::

## Palabras

- **Veta:** la parte de la piedra donde está el mineral.
- **Descanso:** el tiempo sin trabajar en que una mina o una cantera se recupera.

## De dónde sale

En Famatina se peleaba por las minas ya en 1812, y en 1832 la plata de Chañarcillo cambió una región entera. Que una mina rinda cada vez menos es lo que pasaba. Cuánto y en qué plazo lo decidió el juego.
