---
titulo: La tabla de las obras mayores
grupo: pueblo
orden: 14
resumen: Edificio por edificio, qué géneros pide y qué da en cada uno de sus últimos niveles.
buscar: qué pide, qué da, nivel 11, nivel 12, nivel 13, nivel 14, nivel 15, qué géneros pide, cuántos géneros, obra mayor, muralla de adobe, iglesia, últimos niveles
rige: revision
---

## Qué es

Lo que pide y lo que da cada edificio del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)}. Cómo se hacen está en [las obras mayores](obras-mayores).

## Cómo hago

### Cómo saber cuánto me pide una obra mayor

1. Buscá el edificio en la tabla: dice qué géneros pide.
2. Mirá cuánto pide de cada uno en el nivel que te toca.
3. Los recursos justos los dice el edificio en tu pueblo. {ir pueblo}

## Números

Lo que da en cada nivel, en orden, del {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)}. Lo de un nivel reemplaza a lo del anterior, no se suma.

| Edificio             | Géneros que pide       | Qué da                                                             | Del {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)}                                                                                      |
| -------------------- | ---------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Comandancia          | Tejidos y aguardiente  | Lugares de más en tu partida                                       | {regla(724, 0, 1, 0)}, {regla(724, 0, 2, 0)}, {regla(724, 0, 3, 0)}, {regla(724, 0, 4, 0)}, {regla(724, 0, 5, 0)}                               |
| Chacra               | Tabaco y aguardiente   | Todas las chacras rinden más, y pierden menos con sequía           | {regla(724, 1, 1, 0) \| %}, {regla(724, 1, 2, 0) \| %}, {regla(724, 1, 3, 0) \| %}, {regla(724, 1, 4, 0) \| %}, {regla(724, 1, 5, 0) \| %}      |
| Aserradero           | Ultramar y tabaco      | Todos los aserraderos rinden más, y tus carretas cargan más        | {regla(724, 2, 1, 0) \| %}, {regla(724, 2, 2, 0) \| %}, {regla(724, 2, 3, 0) \| %}, {regla(724, 2, 4, 0) \| %}, {regla(724, 2, 5, 0) \| %}      |
| Mina                 | Coca y aguardiente     | Todas las minas rinden más, y se agotan menos                      | {regla(724, 3, 1, 0) \| %}, {regla(724, 3, 2, 0) \| %}, {regla(724, 3, 3, 0) \| %}, {regla(724, 3, 4, 0) \| %}, {regla(724, 3, 5, 0) \| %}      |
| Cantera              | Ultramar y yerba       | Todas las canteras rinden más, y se agotan menos                   | {regla(724, 4, 1, 0) \| %}, {regla(724, 4, 2, 0) \| %}, {regla(724, 4, 3, 0) \| %}, {regla(724, 4, 4, 0) \| %}, {regla(724, 4, 5, 0) \| %}      |
| Vaquería             | Yerba y aguardiente    | Todas las vaquerías rinden más, también en carne                   | {regla(724, 10, 1, 0) \| %}, {regla(724, 10, 2, 0) \| %}, {regla(724, 10, 3, 0) \| %}, {regla(724, 10, 4, 0) \| %}, {regla(724, 10, 5, 0) \| %} |
| Oficio de la tierra  | Tejidos y tabaco       | Rinde más                                                          | {regla(724, 22, 1, 0) \| %}, {regla(724, 22, 2, 0) \| %}, {regla(724, 22, 3, 0) \| %}, {regla(724, 22, 4, 0) \| %}, {regla(724, 22, 5, 0) \| %} |
| Galpón               | Ultramar y tasajo      | De cada recurso, lo que nadie puede saquear. Los géneros no entran | {regla(724, 5, 1, 0)}, {regla(724, 5, 2, 0)}, {regla(724, 5, 3, 0)}, {regla(724, 5, 4, 0)}, {regla(724, 5, 5, 0)}                               |
| Casas                | Tejidos y yerba        | Lugar para más personas                                            | {regla(724, 6, 1, 0)}, {regla(724, 6, 2, 0)}, {regla(724, 6, 3, 0)}, {regla(724, 6, 4, 0)}, {regla(724, 6, 5, 0)}                               |
| Cuartel              | Tejidos y tasajo       | Entrena otra tanda a la vez, y más rápido                          | {regla(724, 7, 1, 1) \| %}, {regla(724, 7, 2, 1) \| %}, {regla(724, 7, 3, 1) \| %}, {regla(724, 7, 4, 1) \| %}, {regla(724, 7, 5, 1) \| %}      |
| Mangrullo            | Tasajo y tabaco        | Leguas más lejos que ve                                            | {regla(724, 8, 1, 0)}, {regla(724, 8, 2, 0)}, {regla(724, 8, 3, 0)}, {regla(724, 8, 4, 0)}, {regla(724, 8, 5, 0)}                               |
| Mercado              | Ultramar y tejidos     | Lugares más para negocios, y tratos más lejos                      | {regla(724, 9, 1, 0)}, {regla(724, 9, 2, 0)}, {regla(724, 9, 3, 0)}, {regla(724, 9, 4, 0)}, {regla(724, 9, 5, 0)}                               |
| Negocio              | Ultramar y aguardiente | Deja más                                                           | {regla(724, 30, 1, 0) \| %}, {regla(724, 30, 2, 0) \| %}, {regla(724, 30, 3, 0) \| %}, {regla(724, 30, 4, 0) \| %}, {regla(724, 30, 5, 0) \| %} |
| Platería             | Ultramar y aguardiente | Deja más                                                           | {regla(724, 30, 1, 1) \| %}, {regla(724, 30, 2, 1) \| %}, {regla(724, 30, 3, 1) \| %}, {regla(724, 30, 4, 1) \| %}, {regla(724, 30, 5, 1) \| %} |
| Posta                | Tasajo y aguardiente   | Las carretas tardan menos                                          | {regla(724, 11, 1, 0) \| %}, {regla(724, 11, 2, 0) \| %}, {regla(724, 11, 3, 0) \| %}, {regla(724, 11, 4, 0) \| %}, {regla(724, 11, 5, 0) \| %} |
| Herrería             | Ultramar y yerba       | Mejoras que llegan a un nivel más                                  | {regla(724, 12, 1, 0)}, {regla(724, 12, 2, 0)}, {regla(724, 12, 3, 0)}, {regla(724, 12, 4, 0)}, {regla(724, 12, 5, 0)}                          |
| Hospital             | Ultramar y aguardiente | Cuántos salva de los que caen defendiendo su pueblo                | {regla(266, 11, 0, 0) \| %}, {regla(266, 12, 0, 0) \| %}, {regla(266, 13, 0, 0) \| %}, {regla(266, 14, 0, 0) \| %}, {regla(266, 15, 0, 0) \| %} |
| Parque de artillería | Ultramar y coca        | Cañones más                                                        | {regla(724, 14, 1, 0)}, {regla(724, 14, 2, 0)}, {regla(724, 14, 3, 0)}, {regla(724, 14, 4, 0)}, {regla(724, 14, 5, 0)}                          |
| Establo              | Tabaco y tejidos       | Lugar para más de cada animal, y a caballo van más rápido          | {regla(724, 20, 1, 0)}, {regla(724, 20, 2, 0)}, {regla(724, 20, 3, 0)}, {regla(724, 20, 4, 0)}, {regla(724, 20, 5, 0)}                          |
| Zanja                | Ultramar y tasajo      | Muralla de adobe: soldados de más que hacen falta para cercarte    | {regla(724, 21, 1, 0) \| %}, {regla(724, 21, 2, 0) \| %}, {regla(724, 21, 3, 0) \| %}, {regla(724, 21, 4, 0) \| %}, {regla(724, 21, 5, 0) \| %} |
| Capilla              | Ultramar y tabaco      | Pasa a ser iglesia: lealtad para el pueblo                         | {regla(724, 31, 1, 0)}, {regla(724, 31, 2, 0)}, {regla(724, 31, 3, 0)}, {regla(724, 31, 4, 0)}, {regla(724, 31, 5, 0)}                          |

Lo que pide cada nivel es parejo en todos los edificios:

::: niveles 1 5

| Nivel               | Tarda                               | Tabaco, aguardiente, yerba o coca | Tejidos                              | Tasajo                          | Efectos de ultramar             | Del recurso que más pide             |
| ------------------- | ----------------------------------- | --------------------------------- | ------------------------------------ | ------------------------------- | ------------------------------- | ------------------------------------ |
| {regla(725, 2) + n} | {regla(723, 0, 10 + n) \| segundos} | {regla(722, chacra, 10 + n, 0)}   | {regla(722, comandancia, 10 + n, 0)} | {regla(722, galpon, 10 + n, 1)} | {regla(722, galpon, 10 + n, 0)} | {regla(720, galpon, 10 + n, piedra)} |

:::

## De dónde sale

Qué pide, qué da y cuánto tarda cada una lo decidió el juego.
