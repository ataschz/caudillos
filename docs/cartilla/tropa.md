---
titulo: La tropa
grupo: tropa
orden: 10
resumen: Qué cuesta, qué hace y qué come cada soldado, y cómo se entrena.
buscar: lancero, fusilero, jinete, entrenar, reclutar, cuartel, licenciar, especializar, soldados, costo, cuánto cuesta, precio
---

## Qué es

Los soldados salen de los hombres del pueblo, de {fijo 18} a {fijo 49} años. Hay {fijo tres} familias: **lanceros**, **fusileros** y **jinetes**. Cada una le gana a otra: está en el [árbol de tropas](arbol-tropas).

{rige revision} Además de estos, que son la línea, hay [milicia y unidades de cada tierra](unidades).

{rige revision} Cada soldado de línea se lleva un [tejido](generos): sin eso, suma {regla(635, 0) | parte} de todo su precio, en oro. Un lancero pasa de {regla(8, lancero, 2)} a {regla(8, lancero, 2) + regla(635, 0) * (regla(8, lancero, 0) + regla(8, lancero, 1) + regla(8, lancero, 2) + regla(8, lancero, 3) + regla(8, lancero, 4))}.

## Cómo hago

### Cómo entrenar soldados

1. Entrá al cuartel. {ir cuartel}
2. Elegí cuál y cuántos. Va por tandas, y podés dejar varias en fila.
3. Cuidá que queden hombres para el campo: un soldado es un peón menos.

### Cómo pasar lanceros a fusileros o jinetes

1. En el cuartel, buscá **Especializar**. {ir cuartel}
2. Elegí cuántos. Pagás solo la diferencia, y mientras aprenden no pelean.
3. No se vuelve atrás. Para jinete hace falta un caballo de tu [establo](establo).

### Cómo licenciar soldados

1. En el panel del pueblo, buscá **Licenciar**. {ir pueblo}
2. Vuelven a ser vecinos. Dejan de cobrar y el caballo queda en el pueblo.

## Números

| Soldado  | Cuesta                         | Pide                               | Tarda                               |
| -------- | ------------------------------ | ---------------------------------- | ----------------------------------- |
| Lancero  | {precio(lancero)}              | {pide cuartel regla(10, lancero)}  | {regla(9, lancero, 1) \| segundos}  |
| Fusilero | {precio(fusilero)}             | {pide cuartel regla(10, fusilero)} | {regla(9, fusilero, 1) \| segundos} |
| Jinete   | {precio(jinete)}, y un caballo | {pide cuartel regla(10, jinete)}   | {regla(9, jinete, 1) \| segundos}   |

{rige revision} A eso se suma el oro de más por [ropa o armas](armas). El cuartel te dice cuánto sale en tu pueblo.

Cada nivel del cuartel acorta la espera un {(1 - regla(9, lancero, 6) / regla(9, lancero, 1)) / 5 | %}.

| Soldado                  | Come por hora                    | Cobra por hora                          | Carga de botín        | Tarda en {fijo 10} leguas              |
| ------------------------ | -------------------------------- | --------------------------------------- | --------------------- | -------------------------------------- |
| {hasta revision} Lancero | {regla(7, lancero) \| por hora}  | {regla(87, lancero) \| por hora} de oro | {regla(11, lancero)}  | {10 * regla(12, lancero) \| segundos}  |
| {rige revision} Lancero  | {regla(7, lancero) \| por hora}  | {regla(87, lancero) \| por hora} de oro | {regla(11, lancero)}  | {10 * regla(684, lancero) \| segundos} |
| Fusilero                 | {regla(7, fusilero) \| por hora} | {regla(87, fusilero) \| por hora}       | {regla(11, fusilero)} | {10 * regla(12, fusilero) \| segundos} |
| Jinete                   | {regla(7, jinete) \| por hora}   | {regla(87, jinete) \| por hora}         | {regla(11, jinete)}   | {10 * regla(12, jinete) \| segundos}   |

{rige revision} El lancero trae su caballo.

Un ejército va al paso del más lento. Por camino se tarda menos.

{rige revision} Del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)}, el cuartel pide [obras mayores](obras-mayores). Entrena {regla(724, cuartel, 1, 0) + 1 | letras} tandas a la vez y tarda menos: {regla(724, cuartel, 1, 1) | %} en el primero y {regla(724, cuartel, regla(725, 0), 1) | %} en el último.

## Palabras

- **Lancero:** soldado con lanza larga, para frenar a los jinetes.
- **Fusilero:** soldado de a pie con fusil, que tira de lejos y tarda en cargar.
