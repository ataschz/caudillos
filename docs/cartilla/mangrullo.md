---
titulo: El mangrullo de campaña
grupo: mapa
orden: 40
resumen: Una torre en el mapa para ver venir a cualquiera desde lejos.
buscar: torre, vigía, vigilancia, avisos, ver lejos, puesto de observación
---

## Qué es

Es otro que el de tu pueblo: se levanta en el mapa, donde vos quieras, con unos pocos soldados que miran. Ve lejos y cuenta cuántos son los que pasan.

Comen de lo que les dejaste. Sin comida, vuelven.

## Cómo hago

### Cómo levantar un mangrullo de campaña

1. Necesitás la {pide comandancia regla(55, 1, 2)} y el {pide mercado 1}.
2. Tocá un lugar libre del mapa, mejor si es cerca de un camino. {ir mapa}
3. Elegí cuántos soldados van y cuánta comida llevan.

## Números

| Qué                            | Cuánto                                                                                                   |
| ------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Cuesta                         | {regla(54, 1, madera)} de madera, más la comida                                                          |
| Soldados                       | De {regla(55, 1, 0)} a {regla(55, 1, 1)}                                                                 |
| Comida que guarda              | Hasta {regla(55, 1, 3)}                                                                                  |
| Ve                             | {regla(53, 1)} casilleros                                                                                |
| Lejos de tu pueblo             | Hasta {regla(55, 1, 4)}                                                                                  |
| Cuántos podés tener por pueblo | Uno cada {10 / regla(56, 1, 10) \| letras} niveles de comandancia: {regla(56, 1, 10)} en nivel {fijo 10} |
| Vacío, queda en pie            | {codigo(servidor/mundo, RUIN) \| ms}                                                                     |

::: tuyo
Con tu comandancia podés tener {regla(56, 1, nivel(comandancia))}.

:::

## Palabras

- **Mangrullo:** una torre de troncos para mirar lejos.
