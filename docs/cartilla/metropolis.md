---
titulo: Las metrópolis
grupo: ciudades
orden: 20
resumen: Las ciudades más grandes no se atacan. Se ganan comerciando.
buscar: buenos aires, montevideo, córdoba, tucumán, salta, mendoza, corrientes, asunción, potosí, la paz, cochabamba, chuquisaca, santiago, valparaíso, favor, reputación, puerto, época, épocas de las ciudades, atacar buenos aires, conquistar buenos aires
rige: revision
---

## Qué es

Buenos Aires, Montevideo, Córdoba, Tucumán, Salta, Mendoza, Corrientes, Asunción, Potosí, La Paz, Cochabamba, Chuquisaca, Santiago de Chile y Valparaíso. **Nadie las ataca ni las gobierna.** Sirven para otra cosa:

- **Compran y venden** los [géneros](generos) de cada región.
- **Ayudan a los pueblos de cerca**, cada una con algo suyo.
- **Favorecen a una facción**, y le dan sus puntos.

Cada una pasa por distintas épocas, con la Crónica: cambia lo que vende, lo que compra y con qué ayuda. Su ficha dice siempre cómo está hoy. La guerra puede cerrar alguna por un tiempo: mientras está cerrada no compra, no vende ni deja abrir casas de comercio.

## Cómo hago

### Cómo comerciar con una metrópoli

1. Tocala en el mapa. {ir mapa}
2. Mirá qué vende y qué compra hoy, y a cuánto.
3. Elegí qué hacer y mandá las carretas. Necesitás el {pide mercado 1}.
4. El precio queda arreglado cuando salen. Si en el camino cambia la época y ya no lo quieren, la carga vuelve entera.

### Cómo vender mejor un género

1. Buscá una metrópoli lejos de donde se hace: cuanto más lejos, mejor lo pagan. {ir mapa}
2. Subí tu [reputación](comercio-ciudades) ahí, comerciando seguido.

### Cómo ganar el favor de una metrópoli

1. Comerciá ahí: sube tu reputación. {ir mapa}
2. Cuentan las mejores reputaciones de cada facción, desde {regla(657)}. Conviene que varios comercien en la misma. Con la [protección de bienvenida](empezar) todavía no cuenta la tuya.
3. Si ya son muchos en una, probá en otra.

### Cómo aprovechar que tengo una cerca

1. Abrí su ficha: dice con qué ayuda a tu pueblo y cuánto. {ir mapa}
2. Solo cuenta la que te queda más cerca, en línea recta. Con más reputación, ayuda más.

## Números

| Qué                                   | Cuánto                                                             |
| ------------------------------------- | ------------------------------------------------------------------ |
| Reputaciones que se suman por facción | Las {regla(651)} mejores                                           |
| Desde qué reputación cuenta cada una  | {regla(657)}                                                       |
| Los puntos de la ciudad               | Van a esa facción, repartidos entre esos caudillos                 |
| La ayuda llega entera hasta           | {regla(652, 1)} leguas en línea recta                              |
| Y se termina a                        | {regla(652)} leguas                                                |
| Sin nada de reputación, ayuda         | {regla(643, 1, 0, 0) \| parte} de lo que puede                     |
| Lo que viene de lejos se paga         | Hasta {1 + codigo(reglas/metropolis, FAR_TIMES)} veces lo que vale |
| Le vendés por día a una, de un vicio  | Hasta {codigo(reglas/metropolis, BOUGHT_DAILY, 0) \| por día}      |
| Le comprás por día, de un vicio       | Hasta {codigo(reglas/metropolis, SOLD_DAILY, 0) \| por día}        |
| De efectos de ultramar, por día       | Hasta {codigo(reglas/metropolis, SOLD_DAILY, 6) \| por día}        |

En una época floja compran y venden menos que eso.

| Con qué puede ayudar                 | En una época buena    |
| ------------------------------------ | --------------------- |
| Mejor cambio en tu mercado           | {regla(644, 1) \| %}  |
| El Cabildo y la herrería, más rápido | {regla(644, 2) \| %}  |
| Más carga en tus carretas            | {regla(644, 3) \| %}  |
| Mulas más baratas                    | {regla(644, 4) \| %}  |
| Tratos que llegan más lejos          | {regla(644, 5) \| %}  |
| Más oro por lo que vendés            | {regla(644, 6) \| %}  |
| Un hospital que cura antes           | {regla(644, 7) \| %}  |
| Jinetes más baratos                  | {regla(644, 8) \| %}  |
| Fusileros y cañones más baratos      | {regla(644, 9) \| %}  |
| Cañones y mulas más baratos          | {regla(644, 10) \| %} |

Comprar en una para vender en otra nunca deja oro: siempre piden más de lo que otra paga.

::: tuyo
{mis_ciudades}

:::

## Palabras

- **Metrópoli:** ciudad grande que vive del comercio. No se conquista.
- **Favor:** a qué facción prefiere una metrópoli. Le da sus puntos.

## De dónde sale

Las épocas salen de la historia de cada ciudad. Qué vende y qué compra cada una también. Cuánto paga, hasta dónde ayuda y que no se pueda conquistar lo decidió el juego.
