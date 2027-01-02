---
titulo: El mapa y la niebla
grupo: mapa
orden: 10
resumen: Qué se ve siempre, qué se descubre y cómo moverse.
buscar: niebla, visión, ver, explorar, caminos, leguas, coordenadas, buscador, mangrullo, postas
---

## Qué es

Caminos, ciudades y bandoleros se ven siempre. Los pueblos y los ejércitos ajenos, solo si alguien tuyo los vio: tu pueblo, tu tropa, un [chasqui](chasquis) o un [mangrullo](mangrullo). Lo que dejaste de ver queda como lo viste la última vez.

**La vista no se comparte nunca**, ni con amigos. Lo que sepas, contalo en la [charla](charla).

## Cómo hago

### Cómo ver más lejos

1. Subí el mangrullo de tu pueblo. {ir mangrullo}
2. Levantá un [mangrullo de campaña](mangrullo) en el mapa.
3. Mandá chasquis a los lugares que te interesan.

### Cómo encontrar un lugar

1. En el mapa, tocá el buscador. {ir mapa}
2. Escribí un lugar, un jugador que conozcas o coordenadas, como {fijo «120, 85»}.

## Números

| Quién mira                          | Hasta dónde, en casilleros |
| ----------------------------------- | -------------------------- |
| Tu pueblo sin mangrullo             | {regla(53, 0, 0)}          |
| Con el mangrullo en nivel {fijo 10} | {regla(53, 0, 10)}         |
| Un mangrullo de campaña             | {regla(53, 1)}             |
| Un puesto de avanzada               | {regla(53, 2)}             |
| Tropa y carretas al pasar           | {regla(53, 3)}             |

Un casillero es una legua. Por camino cada legua lleva un {1 - codigo(reglas/caminos, ROAD) | %} menos de tiempo.

{rige revision} Salir del camino cuesta, y los ríos grandes se cruzan por un [paso](caminos).

{rige revision} **El mangrullo del pueblo.** Del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} son [obras mayores](obras-mayores), que tardan días y piden [géneros de otras regiones](obras-mayores-tabla).

::: niveles 1 5

| {rige revision} Nivel | Ve más lejos, en casilleros   | Niveles de más para descubrir espías |
| --------------------- | ----------------------------- | ------------------------------------ |
| {regla(725, 2) + n}   | {regla(724, mangrullo, n, 0)} | {regla(724, mangrullo, n, 1)}        |

:::

::: tuyo
Tu pueblo ve {regla(53, 0, nivel(mangrullo))} casilleros alrededor.

:::

## Palabras

- **Legua:** la medida de antes para los viajes. En el mapa, un casillero.
- **Niebla:** lo que nadie tuyo está viendo ahora.
