---
titulo: La comida y la leña
grupo: gente
orden: 30
resumen: Cuánto come tu pueblo, qué pasa si falta y cuánta madera se quema.
buscar: alimento, hambre, hambruna, ración, consumo, madera, invierno, estación, leña, mueren, muriendo, muertos de hambre
---

## Qué es

Todos comen: los vecinos, los soldados y, si no hay pasto, los animales. Cuando el pueblo crece, además, quema madera para cocinar y calentarse, sobre todo en invierno.

{rige revision} Si se acaba el alimento, comen el [tasajo](generos) que haya guardado.

## Cómo hago

### Cómo salir del hambre

1. Cambiá algo por alimento en el mercado, o pedí ayuda a tu facción. {ir mercado}
2. Mandá tropa a otro pueblo tuyo o licenciá una parte: comen mucho más que un vecino.
3. Subí la chacra y conchabá gente ahí. {ir chacra}

## Números

| Quién                           | Come por hora                        |
| ------------------------------- | ------------------------------------ |
| Un vecino                       | {regla(88) \| por hora} de alimento  |
| Un chico                        | {regla(88) * regla(131) \| por hora} |
| Lancero o fusilero              | {regla(7, lancero) \| por hora}      |
| Jinete                          | {regla(7, jinete) \| por hora}       |
| Un cañón, con quienes lo sirven | {regla(7, canon) \| por hora}        |

**Si no queda nada para comer**, por hora muere el {codigo(reglas/poblacion, STARVE) | % por hora} de la gente, {codigo(reglas/poblacion, FRAIL, 0) | veces} entre chicos y mayores, y la tropa se empieza a ir. Nunca se vacía el pueblo.

| Leña, por hora                               | Madera                                       |
| -------------------------------------------- | -------------------------------------------- |
| Los primeros {regla(383)} vecinos            | Juntan la suya                               |
| Cada uno de los demás, en primavera y verano | {codigo(reglas/lena, HEARTH, 0) \| por hora} |
| En otoño                                     | {codigo(reglas/lena, HEARTH, 1) \| por hora} |
| En invierno                                  | {codigo(reglas/lena, HEARTH, 2) \| por hora} |
| Los pueblos nuevos no gastan por             | {regla(385) \| horas}                        |

Si falta leña nadie se muere ni se va: llega hasta un {regla(384) | %} menos de gente.

## Palabras

- **Leña:** la madera que queman las casas para cocinar y calentarse.
