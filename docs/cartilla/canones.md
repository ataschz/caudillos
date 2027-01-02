---
titulo: Los cañones
grupo: tropa
orden: 70
resumen: Rompen torres y edificios desde lejos, pero marchan lento y se pueden perder.
buscar: artillería, cañón, parque, mulas, torres, brecha, asedio
---

## Qué es

Un cañón de campaña con la gente que lo sirve. Abre defensas: llega más lejos que un mangrullo. Está fuera del triángulo de tropas, y de muy cerca no puede tirar: cualquiera a caballo que llegue lo toma.

## Cómo hago

### Cómo llevar cañones a un ataque

1. Levantá el parque de artillería. Pide la {pide comandancia regla(19, parque)}. {ir parque}
2. Encargá cañones: el parque cuida uno por nivel.
3. Tené mulas en el [establo](establo). Para defender tu pueblo no hacen falta.
4. Mandalos siempre con otra tropa que los cuide.

## Números

| Qué                                                   | Cuánto                                                |
| ----------------------------------------------------- | ----------------------------------------------------- |
| Cuesta                                                | {precio(canon)}                                       |
| {rige revision} Lejos de un puerto cuesta más, o pide | {regla(636, canon)} de [efectos de ultramar](generos) |
| Tarda, con el parque en nivel {fijo 1}                | {regla(9, canon, 1) \| segundos}                      |
| Lo sirven                                             | {regla(311)} hombres, que comen y cobran              |
| Lo tiran                                              | {regla(313)} mulas                                    |
| Tarda en acomodarse antes de tirar                    | {regla(316, 0, 1) \| segundos fijos}                  |
| Entre tiro y tiro                                     | {regla(316, 0, 0) \| segundos fijos}                  |
| {fijo 10} leguas de marcha                            | {10 * regla(12, canon) \| segundos}                   |
| Si perdés, le quedan al otro                          | {regla(312, 100) / 100 \| parte}                      |

No se pueden llevar contra un pueblo con la comandancia en menos de {codigo(reglas/artilleria, WORTHY)}, ni a un puesto, ni a perseguir un malón.

{rige revision} **El parque.** Del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} son [obras mayores](obras-mayores), que tardan días y piden [géneros de otras regiones](obras-mayores-tabla).

::: niveles 1 5

| {rige revision} Nivel | Cuida, además de los de antes  | Los cañones marchan más rápido  |
| --------------------- | ------------------------------ | ------------------------------- |
| {regla(725, 2) + n}   | {regla(724, parque, n, 0)} más | {regla(724, parque, n, 1) \| %} |

:::

## Palabras

- **Parque de artillería:** donde se guardan y se cuidan los cañones.

## De dónde sale

Ángel Monasterio fundió cañones en Buenos Aires desde 1812, en un taller que antes era una iglesia. Los cañones cambiaban de mano: quien ganaba se quedaba con los del otro. Que un pueblo tenga su propio parque lo decidió el juego.
