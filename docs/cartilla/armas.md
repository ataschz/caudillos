---
titulo: Ropa y armas para la tropa
grupo: comercio
orden: 16
resumen: Cuánto más cuesta la tropa sin tejidos o lejos de un puerto, y cómo pagar menos.
buscar: ropa, vestir, tejidos, fusiles, armas, puerto, bloqueo, bloqueado, recargo, fusileros más caros, cañones más caros, fusiles más baratos
rige: revision
---

## Qué es

Los soldados de línea gastan ropa, y la tropa con fusil y los cañones necesitan armas que llegan por mar. Si tenés los [géneros](generos), los ponés vos. Si no, **se paga con oro**: nunca te impide reclutar.

Cuanto más lejos estás de un puerto, más caras salen las armas. Si la guerra bloquea tu puerto, suben todavía más.

La [milicia](unidades) trae lo suyo.

## Cómo hago

### Cómo pagar menos por la tropa con fusil y los cañones

1. Abrí el galpón: dice qué puerto te queda a mano y cuánto más caras salen las armas. {ir galpon}
2. Tené efectos de ultramar guardados. Se usan solos cuando te conviene.
3. Subí la [herrería](herreria): recompone armas de los caídos. No hace armas nuevas.

### Cómo vestir a la tropa

1. Guardá tejidos en el pueblo de donde salió. Se gastan solos. {ir galpon}
2. Si faltan, la tropa pelea igual, pero pide más sueldo.

## Números

| Qué                                          | Cuánto                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------ |
| Un tejido le dura a un soldado               | {regla(639, 1) \| horas}                                                       |
| Sueldo de más sin ropa                       | {regla(639, 2) \| %}                                                           |
| Un recluta de línea sin tejidos suma, en oro | {regla(635, 0) \| %} de todo su precio, no solo del oro                        |
| Un fusilero, un cañón                        | {regla(636, fusilero)} y {regla(636, canon)} de efectos                        |
| Cada nivel de una mejora de la herrería      | {regla(637, 1)}, {regla(637, 2)}, {regla(637, 3)} y {regla(637, 4)} de efectos |

| Qué                                                                                 | Cuánto                                                                                                         |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Armas sin efectos, a menos de {codigo(reglas/generos, AT_HAND)} leguas de un puerto | Al precio de siempre                                                                                           |
| A {(codigo(reglas/generos, AT_HAND) + codigo(reglas/generos, REMOTE)) / 2} leguas   | {regla(634, (codigo(reglas/generos, AT_HAND) + codigo(reglas/generos, REMOTE)) / 2) \| %} más caras            |
| Desde {codigo(reglas/generos, REMOTE)} leguas                                       | {regla(634, 999) \| %} más caras, y ahí se queda                                                               |
| Si tu puerto está bloqueado                                                         | {codigo(reglas/generos, CUT_OFF) \| %} más                                                                     |
| Armas del vencido que se queda quien gana                                           | {regla(639, 6) \| %}                                                                                           |
| Lo que recompone la herrería, por nivel                                             | {regla(638, 1) \| %} de las de tus caídos                                                                      |
| Plazo en que nadie te pide ropa ni efectos                                          | {24 * regla(639, 5) \| horas} desde que empiezan los géneros o desde que llegás al mundo, lo que sea más tarde |

En oro, lo que termina costando cada soldado:

| Soldado  | Con tejidos y cerca de un puerto | Sin tejidos                                                                                                                                                       | Sin tejidos y a {codigo(reglas/generos, REMOTE)} leguas                                                                                                                               | Y con bloqueo                                                                                                                                                                            |
| -------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lancero  | {regla(8, lancero, 2)}           | {regla(8, lancero, 2) + regla(635, 0) * (regla(8, lancero, 0) + regla(8, lancero, 1) + regla(8, lancero, 2) + regla(8, lancero, 3) + regla(8, lancero, 4))}       | {regla(8, lancero, 2) + regla(635, 0) * (regla(8, lancero, 0) + regla(8, lancero, 1) + regla(8, lancero, 2) + regla(8, lancero, 3) + regla(8, lancero, 4))}                           | {regla(8, lancero, 2) + regla(635, 1) * (regla(8, lancero, 0) + regla(8, lancero, 1) + regla(8, lancero, 2) + regla(8, lancero, 3) + regla(8, lancero, 4))}                              |
| Fusilero | Nada                             | {regla(8, fusilero, 2) + regla(635, 0) * (regla(8, fusilero, 0) + regla(8, fusilero, 1) + regla(8, fusilero, 2) + regla(8, fusilero, 3) + regla(8, fusilero, 4))} | {regla(8, fusilero, 2) + (regla(635, 0) + regla(634, 999)) * (regla(8, fusilero, 0) + regla(8, fusilero, 1) + regla(8, fusilero, 2) + regla(8, fusilero, 3) + regla(8, fusilero, 4))} | {regla(8, fusilero, 2) + (regla(635, 1) + regla(634, 999, 1)) * (regla(8, fusilero, 0) + regla(8, fusilero, 1) + regla(8, fusilero, 2) + regla(8, fusilero, 3) + regla(8, fusilero, 4))} |
| Jinete   | {regla(8, jinete, 2)}            | {regla(8, jinete, 2) + regla(635, 0) * (regla(8, jinete, 0) + regla(8, jinete, 1) + regla(8, jinete, 2) + regla(8, jinete, 3) + regla(8, jinete, 4))}             | {regla(8, jinete, 2) + regla(635, 0) * (regla(8, jinete, 0) + regla(8, jinete, 1) + regla(8, jinete, 2) + regla(8, jinete, 3) + regla(8, jinete, 4))}                                 | {regla(8, jinete, 2) + regla(635, 1) * (regla(8, jinete, 0) + regla(8, jinete, 1) + regla(8, jinete, 2) + regla(8, jinete, 3) + regla(8, jinete, 4))}                                    |

Los demás recursos no cambian. El cuartel te muestra cada recargo, y el total, antes de reclutar.

::: tuyo
{mis_generos}

:::

## Palabras

- **Efectos de ultramar:** lo que llegaba en barco: fusiles, herramientas, telas finas.

## De dónde sale

Los fusiles llegaban casi todos por mar, y la falta de ropa era motivo de deserción. Cuánto cuesta cada cosa lo decidió el juego.
