---
titulo: Los vecinos con lanza
grupo: tropa
orden: 40
resumen: Gente del pueblo que sale a defenderlo aunque vos no estés.
buscar: lanzas, defensa, defender solo, herrería
---

## Qué es

En la herrería se guardan lanzas. Si atacan tu pueblo, cada hombre que está en casa toma una y pelea, **estés o no**. No cobran, no comen de más y no marchan: siguen siendo vecinos y siguen trabajando.

{rige revision} Si el pueblo te tiene poca [lealtad](lealtad), salen menos.

{rige revision} Son los únicos que pelean a pie con una lanza. No son la [milicia](unidades), que se recluta en el cuartel y puede salir.

## Cómo hago

### Cómo armar a los vecinos

1. Levantá la {pide herreria 1}. {ir herreria}
2. Forjá lanzas. Entran más con cada nivel.
3. Si no querés arriesgarlos, ahí mismo podés pedir que no salga nadie.

## Números

| Qué                             | Cuánto                                                    |
| ------------------------------- | --------------------------------------------------------- |
| Lanzas por nivel de la herrería | {regla(250, 1)}                                           |
| Cada lanza cuesta               | {regla(251, madera)} de madera y {regla(251, oro)} de oro |
| Un vecino aguanta               | {regla(255, 0) \| %} de lo que aguanta un lancero         |
| Y pega                          | {regla(255, 1) \| %} de lo que pega                       |
| De los que caen, mueren         | {regla(254, 100) / 100 \| parte}                          |

Los demás quedan heridos y vuelven al trabajo cuando se reponen. La lanza del que cae se pierde siempre.

## Palabras

- **Vecinos con lanza:** gente del pueblo armada por la herrería, que solo pelea si atacan ahí.

## De dónde sale

Los milicianos de la época eran eso: vecinos con su oficio, que se movilizaban rápido. En 1823 Buenos Aires la dividió por ley en activa y pasiva. Que el pueblo tenga un depósito de lanzas lo decidió el juego.
