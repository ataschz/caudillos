---
titulo: Las ciudades históricas
grupo: ciudades
orden: 10
resumen: Cuáles hay, cómo se ganan y qué le dan a tu facción.
buscar: conquistar, santa fe, paraná, porto alegre, guarnición, puntos, voluntarios, gobernar
---

## Qué es

Son {codigo(servidor/mundo, CITIES)} y están en su lugar del mapa.

{rige revision} Las más grandes son [metrópolis](metropolis): nadie las ataca, y favorecen a la facción que mejor comercia con ellas. Las demás se conquistan.

{hasta revision} Todas se conquistan.

Al principio se defienden solas. Quien las gana **las gobierna**: suman puntos para su facción, dan una ventaja a todos los suyos y traen voluntarios a quien la tomó primero.

Por dentro es un pueblo más, pero sus obras no cuentan para tu límite de pueblos.

## Cómo hago

### Cómo conquistar una ciudad

1. Tocala en el mapa: dice si se puede conquistar, cuántos puntos vale y qué da. {ir mapa}
2. Empezá por una chica, de las que valen menos.
3. Mandá tropa que le gane a su guarnición, mejor con [cañones](canones).
4. Dejá gente cuidándola: otro la puede querer.

## Números

| Puntos por día             | La defienden                                                                       |
| -------------------------- | ---------------------------------------------------------------------------------- |
| {regla(28, 3) \| por día}  | {regla(25, 3, lancero)} lanceros y {regla(25, 3, fusilero)} fusileros              |
| {regla(28, 2) \| por día}  | {regla(25, 2, lancero)}, {regla(25, 2, fusilero)} y {regla(25, 2, jinete)} jinetes |
| {regla(28, 36) \| por día} | {regla(25, 36, lancero)}, {regla(25, 36, fusilero)} y {regla(25, 36, jinete)}      |
| {regla(28, 24) \| por día} | {regla(25, 24, lancero)}, {regla(25, 24, fusilero)} y {regla(25, 24, jinete)}      |

| Qué                                                     | Cuánto                                       |
| ------------------------------------------------------- | -------------------------------------------- |
| La guarnición se repone en                              | {codigo(servidor/mundo, MILITIA_BACK) \| ms} |
| Lo que una ciudad le suma a toda su facción             | {regla(29, 1) \| %} por cada punto que vale  |
| Lo más que se puede sumar de cada cosa                  | {regla(29, 99) \| %}                         |
| En la provincia que encabeza, quien la gobierna produce | {regla(30) \| %} más                         |

Unas dan alimento, madera, oro o piedra; otras, entrenar o marchar más rápido.

Si cuando llega tu ejército la ciudad ya es de otro:

- {hasta pelea} De alguien de tu facción: la tropa vuelve entera.
- {rige revision} De alguien con quien tenés un [pacto](pactos): vuelve entera.
- {rige pelea} De alguien de tu facción, sin pacto: pelea igual.

## Palabras

- **Guarnición:** los soldados que cuidan una ciudad.
