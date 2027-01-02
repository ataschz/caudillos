---
titulo: Las sequías que se anuncian
grupo: mapa
orden: 90
resumen: Deja de llover en una provincia entera. Con pozos salvás casi toda la cosecha.
buscar: pozos, seca, lluvia, clima, cosecha, chacra, hambre
rige: revision
---

## Qué es

Cada tanto deja de llover en una provincia entera. Mientras dura, tus chacras rinden menos y tus vaquerías dan menos carne. También crece menos pasto para los animales.

Les toca a todos los pueblos de la provincia por igual.

{hasta revision} Empieza sin avisar.

{rige revision} No depende de cuántos pueblos haya. Es más común en verano y en las tierras secas. Cuando termina, la provincia descansa varios días.

{rige revision} Se anuncia antes de empezar. Te llega un parte, aparece una tarjeta en tu pueblo y la provincia se marca en el mapa.

## Cómo hago

### {rige revision} Cómo prepararme para una sequía

1. Abrí el panel del pueblo cuando te llegue el aviso. {ir pueblo}
2. Juntá la madera y la piedra que piden los pozos.
3. Tocá «Cavar pozos». Sirven desde que empieza hasta que vuelve a llover.
4. Si tenés otro pueblo en esa provincia, cavá también ahí: los pozos son de cada pueblo.

### Cómo pasar una sequía que ya empezó

1. En el panel del pueblo, tocá «Cavar pozos». Aunque ya haya empezado, sirven desde ese momento. {ir pueblo}
2. Mirá cuánto alimento gastás por hora y cuánto te queda.
3. Si no te alcanza, traé alimento de otro pueblo o cambialo en el mercado. {ir mercado}

## Números

| Qué                                        | Cuánto                       |
| ------------------------------------------ | ---------------------------- |
| {hasta revision} Cuánto dura | {regla(40, 2) \| horas} |
| {rige revision} Cuánto dura                                | {regla(520, 0) \| horas}     |
| {rige revision} Con cuánto se avisa                        | {regla(520, 1) \| horas}     |
| Lo que rinde la chacra                     | {regla(37, 0) \| %}          |
| Lo que rinde con pozos                     | {regla(37, 1) \| %}          |
| {rige revision} Descanso de la provincia, como mínimo      | {regla(520, 2) / 24 \| dias} |
| {rige revision} Provincias con sequía a la vez, como mucho | {regla(521, 0)}              |
| {rige revision} Por provincia en una temporada, como mucho | {regla(521, 1)}              |

Los pozos cuestan más cuanto más alta es la chacra del centro, la que está al lado del pueblo. Las demás no cuentan:

::: niveles 1 10

| Chacra del centro | Madera                 | Piedra                 |
| ----------------- | ---------------------- | ---------------------- |
| {n}               | {regla(38, n, madera)} | {regla(38, n, piedra)} |

:::

::: tuyo
Con tu chacra del centro en nivel {centro(chacra)}, los pozos te cuestan {regla(38, centro(chacra), madera)} de madera y {regla(38, centro(chacra), piedra)} de piedra.
:::

La ciudad de la provincia también la sufre: la hambruna es {regla(165, 1, 1) / regla(165, 1, 0)} veces más probable.

## Palabras

- **Pozos:** los cavás para sacar agua cuando no llueve. Cuando vuelve la lluvia se pierden, y en la próxima hay que cavar de nuevo.

## De dónde sale

Entre 1827 y 1832 hubo una sequía enorme en Buenos Aires y Santa Fe, el «gran seco». Darwin escribió lo que le contaron: se secaron los arroyos y murió muchísimo ganado. Cuánto dura, cuántas caen y cuánto salvan los pozos lo decidió el juego.
