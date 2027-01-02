---
titulo: Las obras
grupo: pueblo
orden: 10
resumen: Cuánto cuestan, cuánto tardan, y cómo se encolan, se cancelan o se ven antes.
buscar: construir, edificio, mejorar, nivel, cola, espera, cuadrilla, cancelar, demoler, tiempo, costo, cuánto tarda, dos a la vez, cuánto sale, costo del cuartel
---

## Qué es

Cada edificio crece por niveles. Hasta el {codigo(reglas/mundo, TOP)} son obras comunes, las de esta página.

{rige revision} Del {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} son [obras mayores](obras-mayores): tardan días y piden [géneros de otras regiones](obras-mayores-tabla).

Cada nivel cuesta y tarda más que el anterior, y ninguna obra pide el recurso que ella misma da. Así, si te falta madera, siempre podés mejorar el aserradero.

## Cómo hago

### Cómo mejorar una obra

1. Tocala en el pueblo. {ir pueblo}
2. Con **Ver cómo queda** mirás gratis el próximo nivel.
3. Tocá el botón de mejorar. Si te falta algo, ahí dice qué y cuánto.

### Cómo dejar una obra en espera

1. Con las cuadrillas ocupadas, tocá otra obra y dejala en espera. {ir pueblo}
2. Empieza sola cuando una cuadrilla se libera. Recién ahí se paga.
3. Si en ese momento no alcanza, te avisa y sigue esperando.

### Cómo cancelar una obra

1. Abrí el panel de la obra, o **Marcha**, abajo. {ir pueblo}
2. Tocá cancelar. Vuelve {regla(472) | parte} de lo que costó, hasta donde entre en el galpón.

## Números

| Qué                                                         | Cuánto                                                                                                                                                                     |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Obras a la vez                                              | {regla(470, 0)}                                                                                                                                                            |
| En espera                                                   | {regla(470, 1)}                                                                                                                                                            |
| {rige revision} Obras mayores a la vez, aparte de las demás | {regla(725, 1)} entre todos tus pueblos                                                                                                                                    |
| Cada nivel cuesta                                           | {regla(1, comandancia, 10, 1) / regla(1, comandancia, 9, 1) - 1 \| %} más que el anterior                                                                                  |
| Cada nivel tarda                                            | {regla(2, cuartel, 7) / regla(2, cuartel, 6) - 1 \| %} más que el anterior                                                                                                 |
| Los niveles {fijo 8}, {fijo 9} y {fijo 10} tardan además    | {regla(2, cuartel, 8) / regla(2, cuartel, 8, 0, 1)}, {regla(2, cuartel, 9) / regla(2, cuartel, 9, 0, 1)} y {regla(2, cuartel, 10) / regla(2, cuartel, 10, 0, 1)} veces eso |
| Cada nivel de la comandancia acorta todas                   | {1 - regla(2, parque, 7, 2) / regla(2, parque, 7, 1) \| %}                                                                                                                 |

Cuánto tarda la chacra con la comandancia en nivel {fijo 5}:

::: niveles 1 10

| Nivel | Tarda                                |
| ----- | ------------------------------------ |
| {n}   | {regla(2, chacra, n, 5) \| segundos} |

:::

Lo que pide el primer nivel de cada edificio:

| Obra                                | Pide                     |
| ----------------------------------- | ------------------------ |
| Comandancia                         | {precio(comandancia, 1)} |
| Galpón                              | {precio(galpon, 1)}      |
| Casas                               | {precio(casas, 1)}       |
| Cuartel                             | {precio(cuartel, 1)}     |
| Mangrullo                           | {precio(mangrullo, 1)}   |
| Mercado                             | {precio(mercado, 1)}     |
| Posta                               | {precio(posta, 1)}       |
| Herrería                            | {precio(herreria, 1)}    |
| Establo                             | {precio(establo, 1)}     |
| Zanja                               | {precio(zanja, 1)}       |
| {rige revision} Oficio de la tierra | {precio(oficio, 1)}      |
| Hospital                            | {precio(hospital, 1)}    |
| Parque de artillería                | {precio(parque, 1)}      |

Un edificio no se demuele y un pueblo no se abandona.
