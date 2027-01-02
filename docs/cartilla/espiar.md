---
titulo: Espiar y visitar
grupo: mapa
orden: 30
resumen: Mandar chasquis a mirar el pueblo de otro, a escondidas o de visita.
buscar: espía, espionaje, ver pueblo enemigo, chasqui, descubierto, visita, aliado
---

## Qué es

Antes de atacar conviene saber qué hay adentro. Los chasquis que **espían** traen qué edificios tiene y cuántos soldados, más o menos. Nunca traen cuántos recursos hay.

A un aliado se lo **visita**: se ven sus edificios con el nivel, y se entera.

{rige revision} También traen la [lealtad](lealtad): los que espían, si es baja, media o alta, y los que van de visita, el número.

## Cómo hago

### Cómo espiar un pueblo

1. Tocá el pueblo en el mapa. {ir mapa}
2. Elegí cuántos chasquis van. Más chasquis cuentan mejor, pero se notan más.
3. Antes de mandarlos te dice qué chance hay de que los descubran.

### Cómo evitar que me espíen

1. Subí el mangrullo y dejá guardia: es lo que mira quien los descubre. {ir mangrullo}
2. En la posta elegís quiénes te pueden visitar. {ir posta}

## Números

| Qué                                                                       | Cuánto                             |
| ------------------------------------------------------------------------- | ---------------------------------- |
| Van juntos                                                                | Hasta {regla(441, 0)}              |
| Chance de que descubran a uno solo, sin mangrullo ni guardia              | {regla(440, 1, 0, 0)} %            |
| A {fijo tres}, contra un mangrullo en nivel {fijo 5} y {fijo 50} soldados | {regla(440, 3, 5, 50)} %           |
| Lo más alto                                                               | {codigo(reglas/miradas, SUREST)} % |
| Entre una vez y otra al mismo caudillo                                    | {regla(441, 1) \| horas}           |

Si los descubren no traen nada, y el dueño sabe quién los mandó. No se espía a quien recién empieza.

{hasta pelea} Tampoco a los de tu facción: a ellos se los visita.

{rige revision} Tampoco a quien tiene un [pacto](pactos) con vos.

{rige pelea} Ser de la misma facción no lo impide.
