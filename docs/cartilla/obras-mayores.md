---
titulo: Las obras mayores
grupo: pueblo
resumen: Los últimos niveles de cada edificio. Tardan días, piden géneros de otras regiones y no alcanza la temporada para todos.
buscar: niveles altos, nivel máximo, muralla, iglesia, especializar, géneros, ultramar
---

## Qué es

Cuando un edificio llega al nivel {regla(725, 2)}, todavía puede crecer {regla(725, 0) | letras} niveles más. Son las obras mayores: cada una tarda días, pide géneros que no se hacen en tu tierra y le da al pueblo algo que no se consigue de otra forma.

Hacés una a la vez entre todos tus pueblos. En una temporada no entran todas, así que elegís en qué se destaca el tuyo: el comercio, la defensa, la guerra o el campo.

Van aparte de tus cuadrillas. Mientras dura una, el pueblo sigue construyendo lo demás.

## Cómo hago

### Cómo empezar una obra mayor

1. Llevá la comandancia al nivel {regla(725, 2)}, y también el edificio que elegiste. {pide comandancia regla(725, 2)}
2. Tocá el edificio. Ahí dice qué pide el próximo nivel, qué da y qué dan los que siguen.
3. Juntá los recursos. Piden mucho: conviene tener el galpón ampliado. {pide galpon regla(725, 2)}
4. Conseguí los géneros que no hace tu tierra, con tratos del mercado o en las ciudades. {ir mercado}
5. Tocá «Empezar».

### Cómo cancelar una obra mayor

1. Tocá el edificio que está en obra.
2. Tocá «Cancelar» y confirmá. Vuelve {regla(472) | parte} de lo que pagaste.

### Cómo elegir por dónde empezar

1. Si te atacan seguido: la zanja, el galpón o el hospital.
2. Si vivís del comercio: el mercado, la posta o un negocio.
3. Si salís a pelear: el cuartel, la herrería, el establo o la comandancia.
4. Si querés más gente y más comida: las casas o una chacra.

## Números

| Qué                                       | Cuánto                           |
| ----------------------------------------- | -------------------------------- |
| Cuántas a la vez, entre todos tus pueblos | {regla(725, 1)}                  |
| La primera de un edificio                 | {regla(723, 0, 11) \| segundos}  |
| La última de un edificio                  | {regla(723, 0, 15) \| segundos}  |
| Del recurso que más pide, en la primera   | {regla(720, galpon, 11, piedra)} |
| Del recurso que más pide, en la última    | {regla(720, galpon, 15, piedra)} |

Lo que pide y lo que da cada edificio. Cada nivel da más que el anterior.

| Edificio             | Géneros                | Con la primera                                                                     | Con la última                       |
| -------------------- | ---------------------- | ---------------------------------------------------------------------------------- | ----------------------------------- |
| Comandancia          | Tejidos y aguardiente  | {regla(724, 0, 1, 0)} lugares más en tu partida                                    | {regla(724, 0, 5, 0)}               |
| Chacra               | Tabaco y aguardiente   | Rinde {regla(724, 1, 1, 0) \| %} más y pierde menos con sequía                     | {regla(724, 1, 5, 0) \| %}          |
| Aserradero           | Ultramar y tabaco      | Rinde {regla(724, 2, 1, 0) \| %} más y tus carretas cargan más                     | {regla(724, 2, 5, 0) \| %}          |
| Mina                 | Coca y aguardiente     | Rinde {regla(724, 3, 1, 0) \| %} más y se agota menos                              | {regla(724, 3, 5, 0) \| %}          |
| Cantera              | Ultramar y yerba       | Rinde {regla(724, 4, 1, 0) \| %} más y se agota menos                              | {regla(724, 4, 5, 0) \| %}          |
| Vaquería             | Yerba y aguardiente    | Rinde {regla(724, 10, 1, 0) \| %} más, también en carne                            | {regla(724, 10, 5, 0) \| %}         |
| Oficio de la tierra  | Tejidos y tabaco       | Rinde {regla(724, 22, 1, 0) \| %} más                                              | {regla(724, 22, 5, 0) \| %}         |
| Galpón               | Ultramar y tasajo      | {regla(724, 5, 1, 0)} de cada recurso que nadie puede saquear                      | {regla(724, 5, 5, 0)}               |
| Casas                | Tejidos y yerba        | Lugar para {regla(724, 6, 1, 0)} personas más                                      | {regla(724, 6, 5, 0)}               |
| Cuartel              | Tejidos y tasajo       | Entrena otra tanda a la vez, {regla(724, 7, 1, 1) \| %} más rápido                 | {regla(724, 7, 5, 1) \| %}          |
| Mangrullo            | Tasajo y tabaco        | Ve {regla(724, 8, 1, 0)} leguas más lejos                                          | {regla(724, 8, 5, 0)}               |
| Mercado              | Ultramar y tejidos     | {regla(724, 9, 1, 0)} lugar más para negocios, y tratos más lejos                  | {regla(724, 9, 5, 0)}               |
| Negocio              | Ultramar y aguardiente | Deja {regla(724, 30, 1, 0) \| %} más                                               | {regla(724, 30, 5, 0) \| %}         |
| Posta                | Tasajo y aguardiente   | Las carretas tardan {regla(724, 11, 1, 0) \| %} menos                              | {regla(724, 11, 5, 0) \| %}         |
| Herrería             | Ultramar y yerba       | {regla(724, 12, 1, 0)} mejora llega a un nivel más                                 | {regla(724, 12, 5, 0)}              |
| Hospital             | Ultramar y aguardiente | Salva a más de los que caen, también lejos                                         | {regla(266, 15, 0, 0) \| %} en casa |
| Parque de artillería | Ultramar y coca        | {regla(724, 14, 1, 0)} cañón más                                                   | {regla(724, 14, 5, 0)}              |
| Establo              | Tabaco y tejidos       | Lugar para {regla(724, 20, 1, 0)} más de cada animal, y tropa a caballo más rápida | {regla(724, 20, 5, 0)}              |
| Zanja                | Ultramar y tasajo      | Muralla de adobe: {regla(724, 21, 1, 0) \| %} más de soldados para cercarte        | {regla(724, 21, 5, 0) \| %}         |
| Capilla              | Ultramar y tabaco      | Pasa a ser iglesia: {regla(724, 31, 1, 0)} de lealtad                              | {regla(724, 31, 5, 0)}              |

## Palabras

- **Obra mayor:** cada uno de los últimos niveles de un edificio.
- **Maestro de obra:** el que las dirige. Tenés uno solo para todos tus pueblos.
- **Muralla de adobe:** lo que pasa a ser la zanja con su primera obra mayor.

## De dónde sale

Las murallas de adobe, las iglesias de material y las casas de comercio grandes existieron en las ciudades del Río de la Plata, y llevaban años. Los géneros que pide cada una, los días y lo que dan los decidió el juego.
