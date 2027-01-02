---
titulo: Contrabandistas
grupo: pueblo
orden: 80
resumen: Cada tanto pasan cerca de tu pueblo y ofrecen un trato mejor que el del mercado.
buscar: contrabando, eventos, sucesos, oferta, trato, aduana
---

## Qué es

Cada tanto pasa algo en un pueblo tuyo: un [malón](malones) o unos **contrabandistas**, que ofrecen un trato mejor que el del mercado. Se quedan un rato y se van.

Los primeros días solo pasan contrabandistas. Si hace mucho que no entrás, no pasa nada.

La [sequía](sequias) es otra cosa: les toca a todos los pueblos de una provincia.

## Cómo hago

### Cómo tratar con contrabandistas

1. Abrí el aviso: dice qué piden y qué dan. {ir pueblo}
2. Podés aceptar, dejarlos ir o atacarlos, pero traen custodia.

## Números

| Qué                    | Cuánto                                                                 |
| ---------------------- | ---------------------------------------------------------------------- |
| Se quedan              | {regla(40, 1) \| horas}                                                |
| Te dan                 | {redondo(100 * regla(34, 5, 1) / regla(34, 5, 0))} por cada {fijo 100} |
| Entre un suceso y otro | {regla(40, 3) \| horas} a {regla(40, 3) + regla(40, 4) \| horas}       |

## Palabras

- **Contrabandistas:** gente que comercia sin pagar la aduana.
- **Decomisar:** quitarles la carga a los contrabandistas, peleando con quienes la cuidan.
