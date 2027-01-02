---
titulo: El campo
grupo: pueblo
orden: 20
resumen: Cuánto da cada obra del campo y cómo se abren las afueras.
buscar: recursos, producción, chacra, aserradero, mina, cantera, vaquería, alimento, madera, oro, piedra, cueros, afueras, granja, falta madera, producir más, parcelas
---

## Qué es

Son {fijo cinco} recursos y cada uno sale de una obra: el **alimento** de la chacra, la **madera** del aserradero, el **oro** de la mina, la **piedra** de la cantera y los **cueros** de la vaquería, que además da un poco de alimento.

Alrededor del pueblo hay {fijo diez} lugares. Más allá están **las afueras**, que se abren de a poco: ahí elegís qué conviene, porque nunca se pueden usar todas.

## Cómo hago

### Cómo producir más

1. Mejorá la obra que da lo que te falta. {ir pueblo}
2. Fijate que tenga todos sus [peones](trabajo). Sin gente rinde menos.
3. Si te sobran vecinos, conchabá a algunos ahí.
4. Forjá las herramientas en la [herrería](herreria).

### Cómo abrir las afueras

1. Subí la comandancia: se abre un lugar cada {codigo(reglas/mundo, FURTHER)} niveles. {ir comandancia}
2. Salí a las afueras del pueblo y elegí qué lugar vas a trabajar: el monte, el llano o la sierra.

## Números

Por hora, con todos sus peones y sin ventajas:

::: niveles 1 10

| Nivel | Da                             | En una vaquería, además                                |
| ----- | ------------------------------ | ------------------------------------------------------ |
| {n}   | {regla(3, oro, n) \| por hora} | {regla(3, oro, n) * regla(48) \| por hora} de alimento |

:::

| Qué                                       | Cuánto                                                  |
| ----------------------------------------- | ------------------------------------------------------- |
| Sin obra todavía                          | {regla(3, oro, 0) \| por hora} por hora                 |
| Lugares de las afueras que podés trabajar | {regla(300, 10)}, con la comandancia en nivel {fijo 10} |

La ventaja de tu facción, tu caudillo, las ciudades que gobierna tu facción y la herrería se suman aparte.

{rige revision} Del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} son [obras mayores](obras-mayores), que tardan días y piden [géneros de otras regiones](obras-mayores-tabla). Cuánto más rinde esa obra que en el nivel {regla(725, 2)}:

::: niveles 1 5

| {rige revision} Nivel               | Cualquiera del campo            | Chacra, lo que se ahorra de una [sequía](sequias) | Aserradero, más carga en tus carretas | Vaquería, más alimento por cada cuero |
| ------------------- | ------------------------------- | ------------------------------------------------- | ------------------------------------- | ------------------------------------- |
| {regla(725, 2) + n} | {regla(724, chacra, n, 0) \| %} | {regla(724, chacra, n, 1) \| %}                   | {regla(724, aserradero, n, 1) \| %}   | {regla(724, vaqueria, n, 1)}          |

:::

::: tuyo
Con tu comandancia podés trabajar {regla(300, nivel(comandancia))} lugares de las afueras.

:::

## Palabras

- **Chacra:** el campo sembrado, que da alimento.
- **Vaquería:** la salida a juntar y cuerear ganado suelto. Acá es la obra que da cueros.
- **Afueras:** los lugares al este del pueblo que se abren de a poco, con la comandancia.
