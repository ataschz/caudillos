---
titulo: Los géneros de cada región
grupo: comercio
orden: 15
resumen: Lo que se hace en cada tierra, para qué sirve y cómo se consigue lo de las demás.
buscar: tabaco, aguardiente, yerba, coca, tejidos, tasajo, efectos de ultramar, oficio, tabacal, telar, bodega, yerbal, cocal, vicios, ropa, fusiles, puerto, recargo, región, provincia, qué da cada región, qué se hace en cada provincia, litoral, cuyo, alto perú, paraguay, ponchos, charque, vestir a la tropa, fusileros más caros, cañones más caros, recluta sin ropa, soldado sin ropa, cuánto cuesta sin ropa
rige: revision
---

## Qué es

Además de los recursos de siempre hay **géneros**. Cada tierra sabe hacer uno, y ninguna los hace todos: los demás se compran, se cambian o se ganan peleando.

- **Vicios:** tabaco, aguardiente, yerba y, en el Alto Perú, coca. Ponen contenta a la gente.
- **Tejidos:** visten a la tropa y a los reclutas. La [milicia](unidades) trae su ropa.
- **Tasajo:** comida que no se pudre, para viajar o para vender lejos.
- **Efectos de ultramar:** las armas que llegan por mar. Nadie los hace acá.

Ninguno es obligatorio. Sin vicios no baja nada. Sin ropa o sin efectos se paga con oro: por cada recluta sin tejidos, {regla(635, 0) | parte} de todo su precio.

## Cómo hago

### Cómo producir el género de mi tierra

1. Tené la {pide comandancia regla(19, oficio)}.
2. Levantá el oficio de la tierra. Se llama según lo que da: tabacal, bodega, yerbal, cocal, telar o saladero. {ir oficio}
3. El [saladero](negocios) es el de las tierras de ganado. Vende la carne que sobra o la guarda como tasajo: lo elegís en su panel.

### Cómo conseguir los que no se hacen acá

1. Comprá en una [metrópoli](metropolis): su ficha dice qué vende hoy.
2. O hacé un [trato](tratos) con alguien de otra región. {ir mercado}
3. Peleando también: un saqueo se lleva géneros, y quien gana se queda con parte de las armas del vencido.

### Cómo pagar menos por la tropa con fusil y los cañones

1. Abrí el galpón: dice qué puerto te queda a mano y cuánto más caras salen las armas. {ir galpon}
2. Tené efectos de ultramar guardados. Se usan solos cuando te conviene.
3. Subí la [herrería](herreria): recompone armas de los caídos. No hace armas nuevas.

### Cómo vestir a la tropa

1. Guardá tejidos en el pueblo de donde salió. Se gastan solos.
2. Si faltan, la tropa pelea igual, pero pide más sueldo.

## Números

::: niveles 1 10

| Nivel del oficio | Da por hora                         | Si es telar                          | Ocupa vecinos    |
| ---------------- | ----------------------------------- | ------------------------------------ | ---------------- |
| {n}              | {regla(631, n, tabaco) \| por hora} | {regla(631, n, tejidos) \| por hora} | {n * regla(307)} |

:::

El primer nivel cuesta {precio(oficio, 1)}. Como todo lo demás, rinde según la [lealtad](lealtad).

| Qué se gasta                                      | Cuánto                                                                         |
| ------------------------------------------------- | ------------------------------------------------------------------------------ |
| De cada vicio, por hora, cada {fijo cien} vecinos | {100 / regla(639, 0) \| por hora}                                              |
| Un tejido le dura a un soldado                    | {regla(639, 1) \| horas}                                                       |
| Sueldo de más sin ropa                            | {regla(639, 2) \| %}                                                           |
| Un recluta de línea sin tejidos suma, en oro      | {regla(635, 0) \| %} de todo su precio, no solo del oro                        |
| Un fusilero, un cañón                             | {regla(636, fusilero)} y {regla(636, canon)} de efectos                        |
| Cada nivel de una mejora de la herrería           | {regla(637, 1)}, {regla(637, 2)}, {regla(637, 3)} y {regla(637, 4)} de efectos |
| Un tasajo                                         | Sale de {regla(639, 3)} de alimento y alimenta como {regla(639, 4)}            |

Los efectos para armas y mejoras solo se gastan lejos de un puerto abierto:

| Qué                                                                                 | Cuánto                                                                                              |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Armas sin efectos, a menos de {codigo(reglas/generos, AT_HAND)} leguas de un puerto | Al precio de siempre                                                                                |
| A {(codigo(reglas/generos, AT_HAND) + codigo(reglas/generos, REMOTE)) / 2} leguas   | {regla(634, (codigo(reglas/generos, AT_HAND) + codigo(reglas/generos, REMOTE)) / 2) \| %} más caras |
| Desde {codigo(reglas/generos, REMOTE)} leguas                                       | {regla(634, 999) \| %} más caras, y ahí se queda                                                    |
| Si tu puerto está bloqueado                                                         | {codigo(reglas/generos, CUT_OFF) \| %} más                                                          |
| Armas del vencido que se queda quien gana                                           | {regla(639, 6) \| %}                                                                                |
| Lo que recompone la herrería, por nivel                                             | {regla(638, 1) \| %} de las de tus caídos                                                           |
| Al empezar, nadie te pide ropa ni efectos por                                       | {24 * regla(639, 5) \| horas}                                                                       |

En oro, lo que termina costando cada soldado:

| Soldado  | Con tejidos y cerca de un puerto | Sin tejidos                                                                                                                                                       | Sin tejidos y a {codigo(reglas/generos, REMOTE)} leguas                                                                                                                               | Y si además bloquean tu puerto                                                                                                                                                           |
| -------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lancero  | {regla(8, lancero, 2)}           | {regla(8, lancero, 2) + regla(635, 0) * (regla(8, lancero, 0) + regla(8, lancero, 1) + regla(8, lancero, 2) + regla(8, lancero, 3) + regla(8, lancero, 4))}       | {regla(8, lancero, 2) + regla(635, 0) * (regla(8, lancero, 0) + regla(8, lancero, 1) + regla(8, lancero, 2) + regla(8, lancero, 3) + regla(8, lancero, 4))}                           | {regla(8, lancero, 2) + regla(635, 1) * (regla(8, lancero, 0) + regla(8, lancero, 1) + regla(8, lancero, 2) + regla(8, lancero, 3) + regla(8, lancero, 4))}                              |
| Fusilero | Nada                             | {regla(8, fusilero, 2) + regla(635, 0) * (regla(8, fusilero, 0) + regla(8, fusilero, 1) + regla(8, fusilero, 2) + regla(8, fusilero, 3) + regla(8, fusilero, 4))} | {regla(8, fusilero, 2) + (regla(635, 0) + regla(634, 999)) * (regla(8, fusilero, 0) + regla(8, fusilero, 1) + regla(8, fusilero, 2) + regla(8, fusilero, 3) + regla(8, fusilero, 4))} | {regla(8, fusilero, 2) + (regla(635, 1) + regla(634, 999, 1)) * (regla(8, fusilero, 0) + regla(8, fusilero, 1) + regla(8, fusilero, 2) + regla(8, fusilero, 3) + regla(8, fusilero, 4))} |
| Jinete   | {regla(8, jinete, 2)}            | {regla(8, jinete, 2) + regla(635, 0) * (regla(8, jinete, 0) + regla(8, jinete, 1) + regla(8, jinete, 2) + regla(8, jinete, 3) + regla(8, jinete, 4))}             | {regla(8, jinete, 2) + regla(635, 0) * (regla(8, jinete, 0) + regla(8, jinete, 1) + regla(8, jinete, 2) + regla(8, jinete, 3) + regla(8, jinete, 4))}                                 | {regla(8, jinete, 2) + regla(635, 1) * (regla(8, jinete, 0) + regla(8, jinete, 1) + regla(8, jinete, 2) + regla(8, jinete, 3) + regla(8, jinete, 4))}                                    |

Los demás recursos no cambian. El cuartel te muestra cada recargo, y el total, antes de reclutar.

Los vicios suman a la [lealtad](lealtad), {regla(500, 11, 1)} por cada uno que no falta, y cuentan hasta {codigo(reglas/generos, ENOUGH) | letras} distintos. El galpón guarda de cada género lo mismo que de cada recurso. Viajan en las [carretas](envios).

## Palabras

- **Género:** mercadería que se hace en una región y se vende en otra.
- **Vicios:** así se llamaba al tabaco, la yerba y el aguardiente que se repartían.
- **Efectos de ultramar:** lo que llegaba en barco: fusiles, herramientas, telas finas.
- **Tasajo:** carne salada y seca, que aguanta meses.

## De dónde sale

Antes del ferrocarril cada región vivía de lo que hacía bien: el tabaco y la yerba del Paraguay y Corrientes, los ponchos y bayetas de Córdoba, el aguardiente de Cuyo y Catamarca, la coca de las Yungas, el tasajo del Litoral. Los fusiles llegaban casi todos por mar. A la tropa le repartían «vicios», y la falta de ropa era motivo de deserción. Cuánto rinde, cuánto se gasta y cuánto cuesta cada cosa lo decidió el juego.
