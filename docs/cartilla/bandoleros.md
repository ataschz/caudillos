---
titulo: Los bandoleros
grupo: guerra
orden: 70
resumen: Campamentos del mapa para practicar y juntar recursos.
buscar: campamento, bandidos, nivel, práctica, botín
---

## Qué es

Campamentos sueltos en el mapa. Atacarlos **no te saca la protección** de los primeros días, así que son la mejor manera de aprender a pelear. Después de un tiempo vuelven.

Más allá de la frontera del Brasil son patrullas del Imperio.

## Cómo hago

### Cómo ganarle a un campamento

1. Buscá uno cerca y tocalo: dice de qué nivel es. {ir mapa}
2. Empezá por los de nivel más bajo.
3. Llevá fusileros para sus lanceros y algún lancero para sus jinetes.

## Números

::: niveles 1 5

| Nivel | Lanceros                | Fusileros                           | Jinetes                           | Botín de cada cosa, hasta |
| ----- | ----------------------- | ----------------------------------- | --------------------------------- | ------------------------- |
| {n}   | {regla(16, n, lancero)} | {regla(16, n, fusilero) \| cuantos} | {regla(16, n, jinete) \| cuantos} | {regla(17, n)}            |

:::

Vuelven entre {codigo(servidor/mundo, BAND_BACK) | ms} y {2 * codigo(servidor/mundo, BAND_BACK) | ms} después.

## Palabras

- **Bandoleros:** gente armada que vive de robar en los caminos.
