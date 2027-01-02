---
titulo: Salir a caballo
grupo: tropa
orden: 65
resumen: Prestarles caballos a lanceros y fusileros para que lleguen antes.
buscar: montados, montar, lancero montado, fusilero montado, caballos, velocidad
---

## Qué es

Cuando mandás un ejército podés darles caballos a los de a pie. Llegan antes, y vuelven con los caballos.

- El **lancero montado** pelea a caballo: le gana al fusilero, pero pierde con el lancero.
- El **fusilero montado** se baja y pelea a pie, como siempre.

## Cómo hago

### Cómo mandar tropa a caballo

1. Tené caballos en el [establo](establo). {ir establo}
2. Al atacar, al perseguir un malón o al mandar tropa a otro pueblo tuyo, elegí cuántos caballos llevan.
3. Solo ganás velocidad si hay **uno para cada uno**: el ejército va al paso del más lento.

## Números

| Qué                                            | Cuánto                                   |
| ---------------------------------------------- | ---------------------------------------- |
| Un lancero montado aguanta y pega              | {regla(320, 0) \| %} de lo que un jinete |
| {fijo 10} leguas a pie                         | {10 * regla(12, lancero) \| segundos}    |
| {fijo 10} leguas a caballo                     | {10 * regla(12, jinete) \| segundos}     |
| Caballos de los caídos que se queda quien gana | {regla(278, 100) / 100 \| parte}         |

En viajes largos piden más comida y más mulas. Cuando defendés un pueblo nadie monta, salvo los jinetes. A un puesto o a un mangrullo no van.

## De dónde sale

La infantería de Artigas viajaba montada en las distancias largas, y en Vilcapugio los dragones pelearon en mulas y caballos reventados. Cuánto vale un lancero montado lo decidió el juego.
