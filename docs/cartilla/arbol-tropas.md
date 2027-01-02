---
titulo: Árbol de tropas
grupo: arboles
orden: 20
resumen: Qué soldados hay, qué pide cada uno y quién le gana a quién.
buscar: soldados, ejército, lancero, fusilero, jinete, cañón, triángulo, requisitos, milicia, blandengues, montoneros, granaderos, gauchos, mejor tropa, qué tropa conviene
---

## Qué es

Hay {fijo tres} familias y ninguna le gana a todas: el **lancero** frena al jinete, el **jinete** alcanza al fusilero y el **fusilero** voltea al lancero de lejos. Lo demás sale de ahí.

{rige revision} También hay [milicia](unidades), más barata, y cada tierra tiene su [unidad](unidades): dónde va cada una está en [la tabla](unidades-tabla).

## Cómo hago

### Cómo elegir qué entrenar

1. Averiguá qué tropa tiene el otro: mirá su ficha o [mandá un chasqui](espiar).
2. Entrená la que le gana. {ir cuartel}
3. Si no sabés con qué te vas a cruzar, llevá un poco de cada una.

## Números

::: arbol

- {Pide cuartel regla(10, lancero)}
  - [Lancero](tropa): le gana al jinete
    - {hasta revision} [Lancero montado](montar): pide caballos del establo
    - Se especializa en [fusilero o jinete](tropa)
  - {rige revision} [Milicia con lanza y con fusil](unidades)
  - {Pide cuartel regla(10, fusilero)}
    - [Fusilero](tropa): le gana al lancero
      - {rige revision} Sus armas vienen de [un puerto](generos)
  - {Pide cuartel regla(10, jinete)}
    - [Jinete](tropa): le gana al fusilero. Usa un caballo del [establo](establo)
    - {rige revision} [Milicia a caballo](unidades): trae el suyo
  - {rige revision} {Pide cuartel regla(675, 25)}: [correntinos y llaneros](unidades)
  - {rige revision} {Pide cuartel regla(675, 24)}: [montoneros, infantes montados, cazadores y gauchos](unidades)
  - {rige revision} {Pide cuartel regla(675, 23)}: [blandengues](unidades)
  - {rige revision} {Pide cuartel regla(675, 29)}: [granaderos a caballo](unidades)
- {Pide herreria 1}
  - [Vecinos con lanza](vecinos): defienden su pueblo y nada más
  - {rige revision} [Sus mejoras](herreria) llegan a un nivel más con [obras mayores](obras-mayores)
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
