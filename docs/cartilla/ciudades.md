---
titulo: Las ciudades históricas
grupo: ciudades
orden: 10
resumen: Se conquistan, le sirven a toda tu facción y dan puntos en el marcador.
buscar: conquistar, buenos aires, córdoba, montevideo, guarnición, puntos, voluntarios, gobernar
---

## Qué es

Son {codigo(servidor/mundo, CITIES)} y están en su lugar del mapa. Al principio se defienden solas. Quien las gana **las gobierna**: suman puntos para su facción, dan una ventaja a todos los suyos y traen voluntarios a quien la tomó primero.

Por dentro es un pueblo más, pero sus obras no cuentan para tu límite de pueblos.

## Cómo hago

### Cómo conquistar una ciudad

1. Tocala en el mapa: dice cuántos puntos vale y qué da. {ir mapa}
2. Empezá por una chica, de las que valen menos.
3. Mandá tropa que le gane a su guarnición, mejor con [cañones](canones).
4. Dejá gente cuidándola: otro la puede querer.

## Números

| La ciudad vale               | La defienden                                                                       |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| {regla(28, 3)} punto por día | {regla(25, 3, lancero)} lanceros y {regla(25, 3, fusilero)} fusileros              |
| {regla(28, 2)}               | {regla(25, 2, lancero)}, {regla(25, 2, fusilero)} y {regla(25, 2, jinete)} jinetes |
| {regla(28, 8)}               | {regla(25, 8, lancero)}, {regla(25, 8, fusilero)} y {regla(25, 8, jinete)}         |
| {regla(28, 1)}               | {regla(25, 1, lancero)}, {regla(25, 1, fusilero)} y {regla(25, 1, jinete)}         |
| {regla(28, 24)}              | {regla(25, 24, lancero)}, {regla(25, 24, fusilero)} y {regla(25, 24, jinete)}      |

| Qué                                                     | Cuánto                                       |
| ------------------------------------------------------- | -------------------------------------------- |
| La guarnición se repone en                              | {codigo(servidor/mundo, MILITIA_BACK) \| ms} |
| Lo que una ciudad le suma a toda su facción             | {regla(29, 1) \| %} por cada punto que vale  |
| Lo más que se puede sumar de cada cosa                  | {regla(29, 99) \| %}                         |
| En la provincia que encabeza, quien la gobierna produce | {regla(30) \| %} más                         |

Unas dan alimento, madera, oro o piedra; otras, entrenar o marchar más rápido. Si cuando llega tu ejército ya la ganó alguien con quien tenés un [pacto](pactos), vuelve entero. Si la ganó otro de tu facción, pelea igual.

## Palabras

- **Guarnición:** los soldados que cuidan una ciudad.
