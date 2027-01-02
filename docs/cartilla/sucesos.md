---
titulo: Sequías y contrabandistas
grupo: pueblo
orden: 80
resumen: Lo que pasa solo en tus pueblos, casi una vez por día.
buscar: sequía, contrabando, pozos, eventos, sucesos, oferta
---

## Qué es

Cada tanto pasa algo en un pueblo tuyo: un [malón](malones), una **sequía** o unos **contrabandistas** que ofrecen un trato mejor que el del mercado. Los contrabandistas se quedan un rato y se van.

Los primeros días solo pasan contrabandistas. Si hace mucho que no entrás, no pasa nada.

## Cómo hago

### Cómo aguantar una sequía

1. Cuando empieza, abrí el panel del pueblo y cavá **pozos**. {ir pueblo}
2. Tené comida guardada, o cambiá algo en el mercado.

### Cómo tratar con contrabandistas

1. Abrí el aviso: dice qué piden y qué dan. {ir pueblo}
2. Podés aceptar, dejarlos ir o atacarlos, pero traen custodia.

## Números

| Qué                           | Cuánto                                                                 |
| ----------------------------- | ---------------------------------------------------------------------- |
| Una sequía dura               | {regla(40, 2) \| horas}                                                |
| La chacra rinde               | {regla(37, 0) \| %}, o {regla(37, 1) \| %} con pozos                   |
| Los contrabandistas se quedan | {regla(40, 1) \| horas}                                                |
| Te dan                        | {redondo(100 * regla(34, 5, 1) / regla(34, 5, 0))} por cada {fijo 100} |
| Entre un suceso y otro        | {regla(40, 3) \| horas} a {regla(40, 3) + regla(40, 4) \| horas}       |

## Palabras

- **Contrabandistas:** gente que comercia sin pagar la aduana.
- **Decomisar:** quitarles la carga a los contrabandistas, peleando con quienes la cuidan.
