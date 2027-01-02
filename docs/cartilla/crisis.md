---
titulo: Lo que les pasa a las ciudades
grupo: ciudades
orden: 20
resumen: Hambrunas, epidemias, motines y ferias, que se avisan antes.
buscar: hambruna, epidemia, motín, feria, crisis, ayudar, donar, enfermedad
---

## Qué es

Cada tanto le pasa algo a una ciudad, la gobierne quien la gobierne. Se avisa antes, así podés prepararte. En una **hambruna**, una **epidemia** o un **motín** se defiende peor, y quien la ayuda gana reputación y respeto. En una **feria** el cambio es casi uno a uno.

A nadie se le muere la tropa por esto.

## Cómo hago

### Cómo ayudar a una ciudad

1. Tocá la ciudad en el mapa. {ir mapa}
2. Su ficha dice qué necesita: alimento, u oro si es un motín.
3. Mandá una carreta. Si entre todos juntan bastante, se termina antes.

### Cómo aprovechar una feria

1. Guardá lo que quieras cambiar cuando salga el aviso.
2. Mandalo a esa ciudad mientras dura. {ir mapa}

## Números

| Qué      | Dura                                                      | Defienden                     | Además                                                        |
| -------- | --------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------- |
| Hambruna | {regla(162, 1, 0) \| horas} a {regla(162, 1, 1) \| horas} | {regla(162, 1, 2) \| %} menos | Su chacra rinde el {regla(162, 1, 3) \| %}                    |
| Epidemia | {regla(162, 2, 0) \| horas} a {regla(162, 2, 1) \| horas} | {regla(162, 2, 2) \| %} menos | Sus obras rinden el {regla(162, 2, 4) \| %}, y no llega gente |
| Motín    | {regla(162, 3, 0) \| horas} a {regla(162, 3, 1) \| horas} | {regla(162, 3, 2) \| %} menos |                                                               |
| Feria    | {regla(162, 4, 0) \| horas} a {regla(162, 4, 1) \| horas} | Igual que siempre             | Da {100 * regla(167)} por cada {fijo 100}                     |

| Qué                                  | Cuánto                                                                   |
| ------------------------------------ | ------------------------------------------------------------------------ |
| Se avisa                             | {regla(160, 0) \| horas} antes                                           |
| Ayuda que hace falta en una hambruna | De {regla(164, 1, 3)} a {regla(164, 1, 24)} de alimento, según la ciudad |
| La reputación sube                   | Un punto cada {1 / regla(209, 1)}, hasta {regla(209, 99999)}             |
| Lo menos que se puede mandar         | {regla(171)}                                                             |

## Palabras

- **Motín:** cuando la tropa de una ciudad se levanta porque no le pagan.
- **Feria:** los días en que una ciudad cambia mejor.

## De dónde sale

Son cosas que pasaron en esos años: el «gran seco» de 1827 a 1832 en Buenos Aires y Santa Fe, la escarlatina en Valparaíso y Santiago, y motines de tropa en San Juan en 1820 y en La Paz en 1827. Cuándo y dónde le toca a cada una en el juego lo decide el azar.
