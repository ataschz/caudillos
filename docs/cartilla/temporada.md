---
titulo: La temporada
grupo: temporada
orden: 10
resumen: Cuánto dura, qué cambia con cada capítulo y qué pasa cuando termina.
buscar: capítulo, crónica, calendario, fecha, final, reinicio, mundo, años, historia, fin de la partida, cuándo termina
---

## Qué es

Cada temporada va de mayo de {fijo 1810} a febrero de {fijo 1852}. Cada tantos días se abre un capítulo de la **Crónica**, y casi todos cambian algo mientras duran: marchar más rápido, entrenar en menos tiempo, mejor cambio. Lo que viene es sorpresa.

{rige revision} Las [metrópolis](metropolis) también cambian de época.

Cuando termina no se ataca más y empieza otra, con el mapa vacío. Te quedan la cuenta, el caudillo y los mensajes privados. Los pueblos, la tropa y los recursos, no.

## Cómo hago

### Cómo saber qué rige hoy

1. Tocá la fecha, arriba en la pantalla. {ir cronica}
2. Ahí dice qué cambia, en qué provincias y hasta cuándo.

## Números

| Qué                        | Cuánto                                             |
| -------------------------- | -------------------------------------------------- |
| Dura                       | {regla(73) \| dias}                                |
| Un capítulo nuevo          | Cada {regla(72, 5) - regla(72, 4) \| dias} o menos |
| Entre una temporada y otra | {codigo(servidor/mundos, REST) \| ms fijos}        |

En un mundo más rápido todo pasa antes: las obras, los viajes y los capítulos. Acá los tiempos son los del mundo que dice abajo.

## Palabras

- **Crónica:** el libro que cuenta la historia de la temporada, capítulo por capítulo.
