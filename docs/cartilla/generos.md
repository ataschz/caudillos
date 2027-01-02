---
titulo: Los géneros de cada región
grupo: comercio
orden: 15
resumen: Lo que se hace en cada tierra, para qué sirve y cómo se consigue lo de las demás.
buscar: tabaco, aguardiente, yerba, coca, tejidos, tasajo, efectos de ultramar, oficio, tabacal, telar, bodega, yerbal, cocal, vicios, región, provincia, qué da cada región, qué se hace en cada provincia, corrientes, catamarca, entre ríos, san luis, san juan, litoral, cuyo, alto perú, paraguay, ponchos, charque
rige: revision
---

## Qué es

Además de los recursos de siempre hay **géneros**. Cada tierra sabe hacer uno, y ninguna los hace todos: los demás se compran, se cambian o se ganan peleando. Cuál hace cada una está en el mapa, más abajo.

- **Vicios:** tabaco, aguardiente, yerba y, en el Alto Perú, coca. Ponen contenta a la gente.
- **Tejidos:** visten a la tropa y a los reclutas. La [milicia](unidades) trae su ropa.
- **Tasajo:** comida que no se pudre, para viajar o para vender lejos.
- **Efectos de ultramar:** las armas que llegan por mar. Nadie los hace acá.

Ninguno es obligatorio. Sin vicios no baja nada. Sin ropa o sin efectos se paga con oro: cuánto está en [ropa y armas](armas).

## Cómo hago

### Cómo producir el género de mi tierra

1. Tené la {pide comandancia regla(19, oficio)}.
2. Levantá el oficio de la tierra. Se llama según lo que da: tabacal, bodega, yerbal, cocal, telar o saladero. {ir oficio}
3. El [saladero](negocios) es el de las tierras de ganado. Vende la carne que sobra o la guarda como tasajo: lo elegís en su panel.

### Cómo conseguir los que no se hacen acá

1. Comprá en una [metrópoli](metropolis): su ficha dice qué vende hoy.
2. O hacé un [trato](tratos) con alguien de otra región. {ir mercado}
3. Peleando también: un saqueo se lleva géneros, y quien gana se queda con parte de las armas del vencido.

## Números

::: regiones
:::

::: niveles 1 10

| Nivel del oficio | Da por hora                         | Si es telar                          | Ocupa vecinos    |
| ---------------- | ----------------------------------- | ------------------------------------ | ---------------- |
| {n}              | {regla(631, n, tabaco) \| por hora} | {regla(631, n, tejidos) \| por hora} | {n * regla(307)} |

:::

El saladero es distinto: hace tasajo con el alimento que sobra en esa hora.

El primer nivel cuesta {precio(oficio, 1)}. Como todo lo demás, rinde según la [lealtad](lealtad).

| Qué se gasta                                      | Cuánto                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------- |
| De cada vicio, por hora, cada {fijo cien} vecinos | {100 / regla(639, 0) \| por hora}                                   |
| Un tasajo                                         | Sale de {regla(639, 3)} de alimento y alimenta como {regla(639, 4)} |

Los vicios suman a la [lealtad](lealtad), {regla(500, 11, 1)} por cada uno que no falta, y cuentan hasta {codigo(reglas/generos, ENOUGH) | letras} distintos. El galpón guarda de cada género lo mismo que de cada recurso. Viajan en las [carretas](envios).

::: tuyo
{mis_generos}

:::

## Palabras

- **Género:** mercadería que se hace en una región y se vende en otra.
- **Vicios:** así se llamaba al tabaco, la yerba y el aguardiente que se repartían.
- **Tasajo:** carne salada y seca, que aguanta meses.

## De dónde sale

Antes del ferrocarril cada región vivía de lo que hacía bien: el tabaco y la yerba del Paraguay y Corrientes, los ponchos y bayetas de Córdoba, el aguardiente de Cuyo y Catamarca, la coca de las Yungas, el tasajo del Litoral. A la tropa le repartían «vicios». Cuánto rinde, cuánto se gasta y cuánto cuesta cada cosa lo decidió el juego.
