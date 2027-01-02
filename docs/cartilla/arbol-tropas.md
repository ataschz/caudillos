---
titulo: Árbol de tropas
grupo: arboles
orden: 20
resumen: Qué soldados hay, qué pide cada uno y quién le gana a quién.
buscar: soldados, ejército, lancero, fusilero, jinete, cañón, triángulo, requisitos, milicia, blandengues, montoneros, granaderos, gauchos
---

## Qué es

Hay {fijo tres} familias y ninguna le gana a todas: el **lancero** frena al jinete, el **jinete** alcanza al fusilero y el **fusilero** voltea al lancero de lejos. Lo demás sale de ahí.

Cada familia viene en **línea** y en [milicia](unidades), y cada tierra suma una [unidad propia](unidades) de una de esas familias.

## Cómo hago

### Cómo elegir qué entrenar

1. Averiguá qué tropa tiene el otro: mirá su ficha o [mandá un chasqui](espiar).
2. Entrená la que le gana.
3. Si no sabés con qué te vas a cruzar, llevá un poco de cada una.

## Números

::: arbol

- {Pide cuartel regla(10, lancero)}
  - [Lancero](tropa): le gana al jinete
    - Se especializa en [fusilero o jinete](tropa)
  - [Milicia con lanza y con fusil](unidades): barata, para cuidar tu pueblo
  - {Pide cuartel regla(10, fusilero)}
    - [Fusilero](tropa): le gana al lancero. Sus armas vienen de [un puerto](generos)
      - [Viaja a caballo](montar) si le prestás uno del establo
  - {Pide cuartel regla(10, jinete)}
    - [Jinete](tropa): le gana al fusilero. Usa un caballo del [establo](establo)
    - [Milicia a caballo](unidades): trae el suyo
  - {Pide cuartel regla(675, 25)}
    - [Lanceros correntinos](unidades), en Corrientes
    - [Llaneros](unidades), en La Rioja y Catamarca
  - {Pide cuartel regla(675, 24)}
    - [Montoneros](unidades), en Santa Fe y Entre Ríos
    - [Infantes montados](unidades), en la Banda Oriental
    - [Cazadores](unidades), en Córdoba, Santiago del Estero y San Luis
    - [Gauchos](unidades), en Salta y Tucumán
  - {Pide cuartel regla(675, 23)}
    - [Blandengues](unidades), en Buenos Aires
  - {Pide cuartel regla(675, 29)}
    - [Granaderos a caballo](unidades), en Mendoza y San Juan
- {Pide herreria 1}
  - [Vecinos con lanza](vecinos): defienden su pueblo y nada más
- {Pide parque 1}
  - [Cañón](canones): rompe edificios. Para salir pide mulas del [establo](establo)
- Un tratado con una nación
  - [Auxiliares](auxiliares): jinetes que te manda
- Tu caudillo
  - [La partida](respeto): pide {regla(231, 1)} de respeto

:::

| Quién pega | A quién | Cuánto más fuerte                       |
| ---------- | ------- | --------------------------------------- |
| Lancero    | Jinete  | {regla(77, lancero, jinete) - 1 \| %}   |
| Fusilero   | Lancero | {regla(77, fusilero, lancero) \| veces} |

El jinete no pega más fuerte al fusilero: le gana porque llega antes de que pueda volver a tirar.
