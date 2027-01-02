---
titulo: El establo
grupo: tropa
orden: 60
resumen: Yeguas que crían, caballos para los jinetes y mulas para cargar.
buscar: caballos, mulas, yeguas, animales, cría, pasto, cimarrones, faenar, tropilla
---

## Qué es

Cada pueblo tiene una tropilla. Las **yeguas** dan las crías, los **caballos** son para la tropa y las **mulas** llevan la comida de los ejércitos y tiran los cañones. Vos elegís una sola cosa: para qué son las crías.

Comen pasto, que lo dan las chacras y sobre todo las vaquerías. Si no alcanza, comen de tu galpón.

## Cómo hago

### Cómo tener más caballos o mulas

1. Levantá el {pide establo 1}: trae las primeras yeguas. {ir establo}
2. Elegí de cada {fijo cuatro} crías cuántas son yeguas, caballos o mulas.
3. Al principio criá yeguas: más yeguas, más crías.
4. Si te apura, [compralos](comercio-ciudades) en una ciudad o a otro jugador.

## Números

| Qué                                | Cuánto                                                  |
| ---------------------------------- | ------------------------------------------------------- |
| Lugar por nivel                    | {regla(271, 1)} de cada animal                          |
| Yeguas que trae el primer nivel    | {regla(276)}                                            |
| Con {fijo 6} yeguas, una cría cada | {redondo(1 / regla(273, 6)) \| horas}                   |
| Con {fijo 14}, una cada            | {redondo(1 / regla(273, 14)) \| horas}                  |
| Cada animal sin pasto come         | {regla(272) \| por hora} de alimento por hora           |
| Faenar uno deja                    | {regla(279, 1)} de cueros y {regla(279, 1)} de alimento |

**Pasto para cuántos**, según la tierra y no según el nivel: vaquería, {regla(270, 4)}; chacra, {regla(270, 0)}; aserradero, {regla(270, 1)}; mina o cantera, {regla(270, 2)}. Una [sequía](sequias) lo achica.

Si falta comida, dejan de criar y se pierde el {codigo(reglas/establo, STRAY) | % por hora} por hora. Con menos de {regla(274)} caballos y pasto libre, se amansa un cimarrón cada {redondo(1 / regla(275)) | horas}, tengas establo o no.

{rige revision} Del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} son [obras mayores](obras-mayores), que tardan días y piden [géneros de otras regiones](obras-mayores-tabla).

::: niveles 1 5

| {rige revision} Nivel               | Lugar para más de cada animal | Los jinetes se entrenan más rápido |
| ------------------- | ----------------------------- | ---------------------------------- |
| {regla(725, 2) + n} | {regla(724, establo, n, 0)}   | {regla(724, establo, n, 1) \| %}   |

:::

## Palabras

- **Cimarrón:** animal suelto que se crió sin dueño.
- **Yegua:** la que tiene las crías. No se monta ni se usa para la guerra.

## De dónde sale

En la pampa las yeguas valían casi nada y las mulas mucho: se criaban para venderlas al norte, donde cargaban la plata de Potosí. Cuántas crías da cada yegua lo decidió el juego.
