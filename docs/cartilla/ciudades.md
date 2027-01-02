---
titulo: Las ciudades históricas
grupo: ciudades
orden: 10
resumen: Le sirven a toda tu facción y dan puntos en el marcador. Casi todas se pueden sitiar.
buscar: conquistar, sitiar, voluntarios, buenos aires, córdoba, montevideo, guarnición, puntos, puerto, gobernar
---

## Qué es

Son {codigo(servidor/mundo, CITIES)} y están en su lugar del mapa. Al principio se defienden solas. Quien las gana **las gobierna**: suman puntos para su facción y dan una ventaja a todos los suyos. Si nadie la gobernaba, se le suman voluntarios a quien la toma.

Por dentro es un pueblo más, pero sus obras no cuentan para tu límite de pueblos ni bajan la [lealtad](lealtad) de los otros.

Se toman igual que un pueblo: con un [sitio](sitio). Las capitales de región no se sitian. Su ficha lo dice.

## Cómo hago

### Cómo tomar una ciudad

1. Tocala en el mapa: dice cuántos puntos vale y qué da. {ir mapa}
2. Empezá por una chica, de las que valen menos.
3. [Sitiala](sitio) con más gente que a un pueblo. Mejor con [cañones](canones): solo con caballería no se puede asaltar.
4. Cuando se subleve, pagá el obsequio y dejá la [guarnición](conquista).

## Números

| La ciudad vale               | La defienden                                                                       |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| {regla(28, 3)} punto por día | {regla(25, 3, lancero)} lanceros y {regla(25, 3, fusilero)} fusileros              |
| {regla(28, 2)}               | {regla(25, 2, lancero)}, {regla(25, 2, fusilero)} y {regla(25, 2, jinete)} jinetes |
| {regla(28, 36)}              | {regla(25, 36, lancero)}, {regla(25, 36, fusilero)} y {regla(25, 36, jinete)}      |
| {regla(28, 24)}              | {regla(25, 24, lancero)}, {regla(25, 24, fusilero)} y {regla(25, 24, jinete)}      |

| Qué                                                     | Cuánto                                                                                                       |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Para cerrar el cerco, un soldado cada                   | {regla(565, 1)} vecinos, en vez de {regla(565, 0)}                                                           |
| Su lealtad, al empezar                                  | {regla(504, 1)}                                                                                              |
| Cuánto aguanta como mínimo                              | {regla(504, 1) / (60 - regla(506, 60, 1)) \| horas fijos}                                                    |
| Si tiene puerto                                         | {regla(564, 2, regla(504, 1)) / (60 - regla(506, 60, 1)) \| horas fijos}, porque le entra comida por el agua |
| La guarnición se repone en                              | {codigo(servidor/mundo, MILITIA_BACK) \| ms}                                                                 |
| Lo que una ciudad le suma a toda su facción             | {regla(29, 1) \| %} por cada punto que vale                                                                  |
| Lo más que se puede sumar de cada cosa                  | {regla(29, 99) \| %}                                                                                         |
| En la provincia que encabeza, quien la gobierna produce | {regla(30) \| %} más                                                                                         |

Unas dan alimento, madera, oro o piedra; otras, entrenar o marchar más rápido. Si cuando llega tu ejército ya la ganó alguien con quien tenés un [pacto](pactos), vuelve entero. Si la ganó otro de tu facción, pelea igual.

## Palabras

- **Guarnición:** los soldados que cuidan una ciudad.
