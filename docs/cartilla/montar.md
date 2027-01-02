---
titulo: Salir a caballo
grupo: tropa
orden: 65
resumen: Prestarle caballos a la tropa de a pie para que llegue antes.
buscar: montados, montar, lanceros a caballo, lancero montado, fusilero montado, infantería montada, caballos, velocidad
---

## Qué es

Cuando mandás un ejército podés darles caballos a los de a pie. Llegan antes, y vuelven con los caballos.

- {hasta revision} El **lancero montado** pelea a caballo: le gana al fusilero, pero pierde con el lancero.
- El **fusilero montado** se baja y pelea a pie, como siempre.

{rige revision} Los lanceros ya van a caballo: solo los fusileros necesitan que les prestes uno. Los [infantes montados](unidades) de la Banda Oriental tampoco: viajan con el suyo.

## Cómo hago

### Cómo mandar tropa a caballo

1. Tené caballos en el [establo](establo). {ir establo}
2. Al atacar, al perseguir un malón o al mandar tropa a otro pueblo tuyo, elegí cuántos caballos llevan.
3. Solo ganás velocidad si hay **uno para cada uno de los que van a pie**: el ejército va al paso del más lento.

## Números

| Qué                                                    | Cuánto                                   |
| ------------------------------------------------------ | ---------------------------------------- |
| {hasta revision} Un lancero montado aguanta y pega     | {regla(320, 0) \| %} de lo que un jinete |
| {fijo 10} leguas a pie                                 | {10 * regla(12, fusilero) \| segundos}   |
| {fijo 10} leguas a caballo                             | {10 * regla(12, jinete) \| segundos}     |
| {rige revision} {fijo 10} leguas de un lancero         | {10 * regla(684, lancero) \| segundos}   |
| {rige revision} {fijo 10} leguas de un infante montado | {10 * regla(684, 26) \| segundos}        |
| Caballos de los caídos que se queda quien gana         | {regla(278, 100) / 100 \| parte}         |

En viajes largos piden más comida y más mulas. A un puesto o a un mangrullo no van con caballos prestados, y para defender un pueblo no se prestan.

## De dónde sale

Hubo infantería que viajaba montada en las distancias largas, y dragones que pelearon en mulas y caballos reventados. Cuánto antes llegan lo decidió el juego.
