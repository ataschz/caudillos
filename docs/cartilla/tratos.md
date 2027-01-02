---
titulo: Tratos con otros jugadores
grupo: comercio
orden: 30
resumen: Vender o cambiar recursos, caballos y mulas con quienes estén cerca.
buscar: ofertas, géneros, yerba, tabaco, comerciar, jugador, intercambio, vender caballos, mulas, trueque
---

## Qué es

Ponés una oferta: doy esto, pido aquello. La ven los jugadores a los que llega tu mercado. Si alguien la acepta, salen las carretas de cada lado.

La podés dejar solo para tu facción, que se entera desde más lejos.

## Cómo hago

### Cómo hacer un trato

1. Necesitás el {pide mercado codigo(servidor/mundo, DEALER)}. {ir mercado}
2. En **Tratos**, elegí qué das y qué pedís.
3. {rige pelea} Al ofrecer o aceptar, podés tocar **Sumar escolta**. Si les [salen al cruce](cruce), cada uno arriesga lo que mandó.
4. Si nadie acepta la oferta, vuelve sola. También la podés retirar.

{rige pelea} Si ofrecés una escolta, guardá los soldados y su comida en el pueblo. Si faltan cuando aceptan, la oferta se cae y recuperás la carga.

### Cómo vender caballos o mulas

1. En **Tratos**, elegí animales en vez de recursos. {ir mercado}
2. Llegan más lejos que una oferta de recursos, y no ocupan carretas.

### {rige revision} Cómo cambiar géneros

1. En **Tratos**, elegí un [género](generos) en lo que das o en lo que pedís. {ir mercado}
2. Viajan en las carretas, como los recursos, pero la oferta llega tan lejos como una de animales.

## Números

| Qué                                                               | Cuánto                                                              |
| ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| Ofertas a la vez                                                  | {codigo(servidor/mundo, OFFERS)}                                    |
| Lo más que podés pedir                                            | {regla(50) \| veces} de lo que das                                  |
| {rige revision} Para ese tope, un vicio cuenta como               | {regla(639, 7)}                                                     |
| {rige revision} Un tejido, un tasajo y un efecto de ultramar      | {regla(633, tejidos)}, {regla(633, tasajo)} y {regla(633, efectos)} |
| Vence a las                                                       | {codigo(servidor/mundo, OPEN) \| ms}                                |
| Llega, con el mercado en nivel {fijo 3}                           | {regla(49, 3, 0)} leguas, y {regla(49, 3, 1)} a tu facción          |
| Con el mercado en nivel {fijo 10}                                 | {regla(49, 10, 0)} leguas, y {regla(49, 10, 1)}                     |
| {rige revision} Cada [obra mayor](obras-mayores) del mercado suma | {regla(724, mercado, 1, 1)} leguas                                  |
| Una oferta de animales llega                                      | {regla(332) \| letras} veces más lejos                              |
| {rige revision} Una oferta de [géneros](generos) llega            | {regla(332) \| letras} veces más lejos, igual que los animales      |
| Para ese tope, un caballo cuenta como                             | {regla(331, 5)}                                                     |
| Y una mula                                                        | {regla(331, 6)}                                                     |

Para regalar hay otra manera: [pedir ayuda](ayuda) en un grupo.

## Palabras

- **Trato:** un cambio entre jugadores: das una cosa y recibís otra.
