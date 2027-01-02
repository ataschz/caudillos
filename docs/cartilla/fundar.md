---
titulo: Fundar otro pueblo
grupo: mapa
orden: 70
resumen: Es caro, se va gente de verdad y hay que mantenerlo hasta que eche raíces.
buscar: segundo pueblo, colonos, expedición, raíces, expandir, nueva ciudad, tercer pueblo, cuántos pueblos, varios pueblos, otra ciudad
---

## Qué es

Una sola ciudad bien llevada alcanza para jugar. Fundar otra es una decisión seria: familias de tu pueblo salen con todo lo que necesitan y, hasta que echan raíces, el pueblo nuevo rinde poco y come de lo que le mandes.

Ya con raíces, sus obras rinden una parte de lo que rinden las del principal.

{hasta pelea} El principal es el primero que fundaste.

{rige pelea} El principal es tu [capital](capital).

## Cómo hago

### Cómo fundar un pueblo

1. Necesitás la {pide comandancia regla(10, 5)} y juntar la carga. {ir galpon}
2. Tocá un lugar libre del mapa: dice qué da esa tierra y cuánto duran sus minas. {ir mapa}
3. Tocá **Fundar**.
4. Apenas llegan, levantá galpón y chacras, y [programá envíos](envios) de comida.

## Números

| Qué                                           | El segundo                                | El tercero                                | El cuarto                                 |
| --------------------------------------------- | ----------------------------------------- | ----------------------------------------- | ----------------------------------------- |
| Se van                                        | {regla(281, 1) * 12} personas             | {regla(281, 2) * 12}                      | {regla(281, 3) * 12}                      |
| Alimento y madera, de cada uno                | {regla(280, 1, alimento)}                 | {regla(280, 2, alimento)}                 | {regla(280, 3, alimento)}                 |
| Oro                                           | {regla(280, 1, oro)}                      | {regla(280, 2, oro)}                      | {regla(280, 3, oro)}                      |
| Piedra                                        | {regla(280, 1, piedra)}                   | {regla(280, 2, piedra)}                   | {regla(280, 3, piedra)}                   |
| Cueros                                        | {regla(280, 1, cueros)}                   | {regla(280, 2, cueros)}                   | {regla(280, 3, cueros)}                   |
| Echa raíces en                                | {regla(282, 1) * regla(283) / 24 \| dias} | {regla(282, 2) * regla(283) / 24 \| dias} | {regla(282, 3) * regla(283) / 24 \| dias} |
| Alimento por hora que necesita hasta entonces | {regla(284, 1) \| por hora}               | {regla(284, 2) \| por hora}               | {regla(284, 3) \| por hora}               |
| Después rinde, comparado con el principal     | {regla(285, 1, 99) \| %}                  | {regla(285, 2, 99) \| %}                  | {regla(285, 3, 99) \| %}                  |
| Sin que llegue gente al que dejan             | {regla(286, 1) \| horas}                  | {regla(286, 2) \| horas}                  | {regla(286, 3) \| horas}                  |

Podés tener un pueblo, más otro por cada comandancia en nivel {fijo 5} y otro más si llega a {fijo 10}. Las ciudades históricas no cuentan.

{rige pelea} [Quedarte con un pueblo](conquista) no necesita comandancia, pero ocupa un lugar.

Sin comida no avanza y las familias se vuelven de a poco. No se puede fundar en tierras del Imperio del Brasil ni al sur del río Negro, y hacerlo en tierra de una nación [cae mal](naciones).
