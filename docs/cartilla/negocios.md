---
titulo: Los negocios
grupo: pueblo
orden: 50
resumen: Dejan oro solos. Ninguno se repite, y cada uno conviene en un pueblo distinto.
buscar: pulpería, fonda, tahona, saladero, curtiembre, platería, almacén, comercio, oro, tienda
---

## Qué es

Van entre las casas. Dan trabajo a pocos vecinos y dejan oro solos, según quién compre: tu gente, los que pasan por el camino o lo que sobra de la cosecha. No se repiten.

{hasta revision} Los lugares no alcanzan para todos: siempre quedan algunos afuera.

El saladero y la curtiembre compran **lo que sobra de la cosecha de esa hora**. Nunca tocan lo que tenés guardado.

{rige revision} En las tierras de ganado, el saladero es el [oficio de la tierra](generos): tiene su propio lugar y no ocupa uno de negocio. Como ninguno se repite, ahí entran hasta {codigo(reglas/negocios, PITCHES) + regla(724, mercado, 5, 0) - 1} negocios con las [obras mayores](obras-mayores) del mercado. Ahí también puede **guardar tasajo** en vez de vender la carne, y entonces no deja oro.

## Cómo hago

### Cómo abrir un negocio

1. Subí el {pide mercado codigo(reglas/negocios, STEP)}. Ahí se abre el primer lugar. {ir mercado}
2. Tocá un lugar vacío entre las casas y elegí cuál poner.

### Cómo cambiar un negocio por otro

1. Tocalo. Podés **cerrarlo** un tiempo, y su gente vuelve al campo. {ir pueblo}
2. Si querés poner otro ahí, dejalo. Lo que gastaste no vuelve.

## Números

Por hora y por cada nivel:

| Negocio                | Deja                                                                                                                         | Cuándo conviene                                               |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Pulpería               | {codigo(reglas/negocios, DRINK) \| por hora} de oro por vecino                                                               | Con mucha gente                                               |
| {hasta revision} Fonda | Hasta {codigo(reglas/negocios, LODGE) \| por hora} de oro                                                                    | Junto a un camino o cerca de una ciudad                       |
| {rige revision} Fonda  | Hasta {codigo(reglas/negocios, LODGE) \| por hora} de oro                                                                    | Junto a un camino, a un [paso](pasos) o cerca de una ciudad   |
| Tahona                 | {codigo(reglas/negocios, LOAF) \| por hora} de oro por vecino, y el pueblo come {codigo(reglas/negocios, MILLED) \| %} menos | Si el alimento viene justo                                    |
| Saladero               | Compra hasta {codigo(reglas/negocios, SALTED) \| por hora} de alimento, a {codigo(reglas/negocios, TASAJO)} de oro           | Con muchas chacras o vaquerías                                |
| Curtiembre             | Compra hasta {codigo(reglas/negocios, TANNED) \| por hora} de cueros, a {codigo(reglas/negocios, SOLES)} de oro              | Con vaquerías                                                 |
| Platería               | {codigo(reglas/negocios, SILVER) \| por hora} de oro por cada vecino que pase de {regla(309)}                                | En un pueblo grande. Pide la {pide comandancia regla(304, 6)} |
| Almacén                | {codigo(reglas/negocios, GOODS) \| por hora} de oro, un cambio mejor en el mercado y tratos más lejos                        | Si comerciás mucho                                            |

| Qué                                                                | Cuánto                                                                                                                                               |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lugares                                                            | Uno cada {codigo(reglas/negocios, STEP)} niveles de mercado, hasta {codigo(reglas/negocios, PITCHES)}.                                               |
| {rige revision} Con las [obras mayores](obras-mayores) del mercado | Hasta {codigo(reglas/negocios, PITCHES) + regla(724, mercado, 5, 0)}                                                                                 |
| El primer nivel cuesta                                             | {codigo(reglas/negocios, PREMISES, 0)} de alimento, {codigo(reglas/negocios, PREMISES, 1)} de madera y {codigo(reglas/negocios, PREMISES, 2)} de oro |
| Vecinos que ocupa                                                  | {regla(307)} por nivel                                                                                                                               |
| Oro que deja de esconder el [galpón](galpon)                       | {1 - regla(306, 1) \| %} por nivel                                                                                                                   |

{rige revision} Del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} son [obras mayores](obras-mayores), que tardan días y piden [géneros de otras regiones](obras-mayores-tabla). Con la misma gente adentro:

::: niveles 1 5

| {rige revision} Nivel | Cualquier negocio rinde más | Si es una platería          |
| --------------------- | --------------------------- | --------------------------- |
| {regla(725, 2) + n}   | {regla(724, 30, n, 0) \| %} | {regla(724, 30, n, 1) \| %} |

:::

{rige revision} Los lugares que abren las obras mayores del [mercado](mercado) quedan **a trasmano**: cada nivel vende hasta {regla(728) | por hora} de oro por hora, sea el negocio que sea. Te conviene dejar ahí los que menos venden, y los mejores en los primeros {codigo(reglas/negocios, PITCHES) | letras}.

## Palabras

- **Pulpería:** el almacén donde se compraba, se tomaba algo y se jugaba a la taba.
- **Saladero:** donde se salaba la carne para venderla lejos.
- **Platería:** el taller de quien trabajaba la plata.

## De dónde sale

En 1813 Buenos Aires registró cientos de pulperías, y pocas fondas. La tahona molía con animales y vendía el pan al lado. La carne salada de los saladeros iba a Brasil y a Cuba. Cada región curtía con lo suyo: en Tucumán con cebil, en el Litoral con quebracho. Cuánto deja cada negocio lo decidió el juego.
