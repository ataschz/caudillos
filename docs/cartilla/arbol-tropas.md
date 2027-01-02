---
titulo: Árbol de tropas
grupo: arboles
orden: 20
resumen: Qué soldados hay, qué pide cada uno y quién le gana a quién.
buscar: soldados, ejército, lancero, fusilero, jinete, cañón, triángulo, requisitos, milicia, blandengues, montoneros, granaderos, gauchos, mejor tropa, qué tropa conviene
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
  - [Sus mejoras](herreria) sirven a la línea y a las [unidades](unidades), menos milicia, montoneros, llaneros y gauchos
- {Pide parque 1}
  - [Cañón](canones): rompe edificios. Para salir pide mulas del [establo](establo)
- Un tratado con una nación
  - [Auxiliares](auxiliares): jinetes que te manda
- Tu caudillo
  - [La partida](respeto): pide {regla(231, 1)} de respeto
- Las [obras mayores](obras-mayores), con el edificio en {regla(725, 2)}
  - [Cuartel](tropa): {regla(724, cuartel, 1, 0) + 1 | letras} tandas a la vez, de línea, de milicia o de tu tierra, y en menos tiempo
  - [Herrería](herreria): hasta {regla(724, herreria, 5, 0)} mejoras llegan al nivel {regla(263, 1)}
  - [Parque](canones): hasta {regla(724, parque, 5, 0)} cañones más, y marchan más rápido
  - [Establo](establo): toda la tropa a caballo marcha más rápido
  - [Comandancia](respeto): hasta {regla(724, comandancia, 5, 0)} lugares más en la partida

:::

| Quién pega | A quién | Cuánto más fuerte                       |
| ---------- | ------- | --------------------------------------- |
| Lancero    | Jinete  | {regla(77, lancero, jinete) - 1 \| %}   |
| Fusilero   | Lancero | {regla(77, fusilero, lancero) \| veces} |

El jinete no pega más fuerte al fusilero: le gana porque llega antes de que pueda volver a tirar.
