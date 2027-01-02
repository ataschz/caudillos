---
titulo: La comida y la leña
grupo: gente
orden: 30
resumen: Cuánto come tu pueblo, qué pasa si falta y cuánta madera se quema.
buscar: alimento, hambre, hambruna, ración, consumo, madera, invierno, estación, leña, mueren, muriendo, muertos de hambre
---

## Qué es

Todos comen: los vecinos, los soldados y, si no hay pasto, los animales. Cuando el pueblo crece, además, quema madera para cocinar y calentarse, sobre todo en invierno.

Si se acaba el alimento, comen el [tasajo](generos) que haya guardado.

## Cómo hago

### Cómo salir del hambre

1. Cambiá algo por alimento en el mercado, o pedí ayuda a tu facción. {ir mercado}
2. Mandá tropa a otro pueblo tuyo o licenciá una parte: comen mucho más que un vecino.
3. Subí la chacra y conchabá gente ahí. {ir chacra}

## Números

| Quién                           | Come por hora            |
| ------------------------------- | ------------------------ |
| Un vecino                       | {regla(88)} de alimento  |
| Un chico                        | {regla(88) * regla(131)} |
| Lancero o fusilero              | {regla(7, lancero)}      |
| Jinete                          | {regla(7, jinete)}       |
| Un cañón, con quienes lo sirven | {regla(7, canon)}        |

**Si no queda alimento ni tasajo**, por hora muere el {codigo(reglas/poblacion, STARVE) | %} de la gente, {codigo(reglas/poblacion, FRAIL, 0) | veces} entre chicos y mayores, y la tropa se empieza a ir. Nunca se vacía el pueblo.

| Leña, por hora                               | Madera                           |
| -------------------------------------------- | -------------------------------- |
| Los primeros {regla(383)} vecinos            | Juntan la suya                   |
| Cada uno de los demás, en primavera y verano | {codigo(reglas/lena, HEARTH, 0)} |
| En otoño                                     | {codigo(reglas/lena, HEARTH, 1)} |
| En invierno                                  | {codigo(reglas/lena, HEARTH, 2)} |
| Los pueblos nuevos no gastan por             | {regla(385) \| horas}            |

Si falta leña nadie se muere ni se va: llega hasta un {regla(384) | %} menos de gente.

## Palabras

- **Leña:** la madera que queman las casas para cocinar y calentarse.
