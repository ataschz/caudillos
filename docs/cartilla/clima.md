---
titulo: Lluvia y temporales
grupo: mapa
orden: 80
resumen: La lluvia se ve y se oye. El temporal, además, embarra los caminos.
buscar: llueva, llover, lluvia, tormenta, temporal, barro, tiempo, sudestada
---

## Qué es

Llueve por provincias, según la zona y la época del año, igual para todos. La lluvia común no cambia nada.

Cada tanto cae un **temporal**: dura horas, embarra los caminos y hace crecer los ríos. Quien sale tarda más. El campo, en cambio, da más alimento. Nunca cae donde hay una [sequía](sequias), ni donde está anunciada.

## Cómo hago

### Cómo viajar con un temporal

1. Mirá la provincia antes de salir: te avisa cuando empieza. {ir mapa}
2. Si podés, esperá a que pase. Los que ya salieron no se atrasan.
3. Si es urgente mandá jinetes o chasquis, que son los que menos lo sienten.

## Números

| Quién sale con temporal | Tarda hasta                                 |
| ----------------------- | ------------------------------------------- |
| Una carreta             | {codigo(reglas/lluvia, MUD_CART) \| %} más  |
| Un ejército con cañones | {codigo(reglas/lluvia, WORST) - 1 \| %} más |
| A pie                   | {codigo(reglas/lluvia, MUD_FOOT) \| %} más  |
| A caballo               | {codigo(reglas/lluvia, MUD_HORSE) \| %} más |
| Un chasqui              | Lo mismo de siempre                         |

Dura {regla(483, 0) | horas}, y el campo de esa provincia da {regla(486) - 1 | %} más de alimento.

## De dónde sale

En los pantanos de los alrededores de Buenos Aires quedaban carretas y bueyes atascados, y a fines de 1810 Belgrano marchó al Paraguay entre ríos crecidos. Cuánto atrasa cada cosa lo decidió el juego.
