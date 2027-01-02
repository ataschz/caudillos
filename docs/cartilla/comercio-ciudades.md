---
titulo: Comerciar con las ciudades
grupo: comercio
orden: 40
resumen: Cada ciudad vende algo suyo y te trata mejor cuanto más te conoce.
buscar: reputación, casa de comercio, corrientes, salta, potosí, caballos, mulas, vender, impuestos
---

## Qué es

Cada ciudad histórica vende lo que la hizo conocida y compra lo que le falta. Tu **reputación** en cada una va de {fijo 0} a {fijo 100}: cuanto más alta, mejor te pagan.

{rige revision} En las [metrópolis](metropolis), además, se compran y se venden [géneros](generos), y tu reputación ayuda a que favorezcan a tu facción.

Cuando te tienen confianza, podés abrir una **casa de comercio**, que junta sola el producto de esa ciudad.

## Cómo hago

### Cómo comerciar con una ciudad

1. Tocá la ciudad en el mapa. {ir mapa}
2. Su ficha dice qué compra, qué vende y cuánto te da hoy.
3. Elegí qué mandás. Las carretas van, cambian y vuelven.

### Cómo abrir una casa de comercio

1. Llegá a {regla(204, 2)} de reputación en esa ciudad.
2. Tené el {pide mercado regla(217, 1)}. {ir mercado}
3. En la ficha de la ciudad, abrí la casa. Después retirás lo que junta.

### Cómo comprar caballos o mulas

1. Caballos, en Corrientes. {ir mapa}
2. {hasta revision} Mulas, en Salta. Potosí compra los que te sobren.
3. {rige revision} Mulas, en Salta, pero solo en los años en que hay feria. Potosí compra los que te sobren mientras no esté cerrada. Cómo están hoy lo dicen [sus fichas](arbol-metropolis).

## Números

| Reputación      | Te conocen como | Por cada {fijo 100} te dan |
| --------------- | --------------- | -------------------------- |
| Desde {fijo 0}  | Desconocido     | {100 * regla(205, 0)}      |
| {regla(204, 1)} | Conocido        | {100 * regla(205, 25)}     |
| {regla(204, 2)} | De confianza    | {100 * regla(205, 60)}     |
| {regla(204, 3)} | Vecino ilustre  | {100 * regla(205, 85)}     |

Empezás en {regla(202)}. Sube hasta {codigo(reglas/comercio, WELCOME) | por día} por día en cada ciudad. Atacarla baja {regla(210, 0)}, y saquear un pueblo de al lado, {regla(210, 1)}.

| Casa de comercio                                  | Cuánto                                                                                                                                |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| La primera cuesta                                 | {regla(213, 1, madera)} de madera, {regla(213, 1, oro)} de oro, {regla(213, 1, piedra)} de piedra y {regla(213, 1, cueros)} de cueros |
| Junta por hora                                    | {regla(214, 60) \| por hora}, o {regla(214, 85) \| por hora} si sos vecino ilustre                                                    |
| Guarda lo de                                      | {regla(216, 1) \| horas}                                                                                                              |
| Mercado para {fijo una}, {fijo dos} y {fijo tres} | Nivel {regla(217, 1)}, {regla(217, 2)} y {regla(217, 3)}                                                                              |

| Animales                         | Precio en oro, de desconocido a vecino ilustre |
| -------------------------------- | ---------------------------------------------- |
| Comprar un caballo en Corrientes | {regla(335, 5, 10)} a {regla(335, 5, 100)}     |
| Comprar una mula en Salta        | {regla(335, 6, 10)} a {regla(335, 6, 100)}     |
| Vender una mula en Potosí        | {regla(336, 6, 10)} a {regla(336, 6, 100)}     |
| Vender un caballo en Potosí      | {regla(336, 5, 10)} a {regla(336, 5, 100)}     |

Venden y compran hasta {regla(337) | por día} animales por día a cada uno. Atacar una ciudad te cierra la casa.

## Palabras

- **Casa de comercio:** un local tuyo en una ciudad, que junta lo típico de ahí.
- **Reputación:** cuánto te conocen en una ciudad. Es una por ciudad.

## De dónde sale

Cada producto sale de lo que esa ciudad vendía: la cal de Paraná, la plata de Potosí, la harina de Mendoza. Potosí le compraba mulas y caballos al norte argentino. Los precios los decidió el juego.
