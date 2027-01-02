---
titulo: La Iglesia
grupo: pueblos
orden: 40
resumen: Conventos, santuarios y misiones del mapa, y la capilla de tu pueblo.
buscar: capilla, misión, convento, limosna, parroquia, santuario, fe, curar, trato
---

## Qué es

Hay {regla(140)} lugares en el mapa: conventos, santuarios, parroquias y misiones. No tienen tropa, no dan puntos y no se atacan. Con buen trato te dejan levantar una **capilla** en cada pueblo, que salva heridos, cura a tu caudillo y avisa antes de un malón.

## Cómo hago

### Cómo levantar una capilla

1. Visitá un lugar con un chasqui, o dejá una limosna. Lo ves en el mapa. {ir mapa}
2. Cuando el trato alcance, ofrecé una parcela de tu pueblo.
3. Pagá la obra y esperá.

## Números

| Qué                           | Cuánto                                                              |
| ----------------------------- | ------------------------------------------------------------------- |
| El trato empieza en           | {regla(145)}, y va de {fijo 0} a {fijo 100}                         |
| Una visita                    | {regla(142, 50, 0) - 50} más, una vez cada {regla(149, 0) \| horas} |
| Una limosna                   | {regla(142, 50, 1) - 50} más, una vez cada {regla(149, 1) \| horas} |
| Para la capilla hace falta    | {regla(146, 0)}                                                     |
| Si baja de                    | {regla(146, 1)}, las capillas dejan de ayudar                       |
| Saquear un pueblo con capilla | {50 - regla(142, 50, 4)} menos                                      |
| Llamar a los muchachos        | {50 - regla(142, 50, 5)} menos                                      |

| La capilla               |                                                                                                                               |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Cuesta                   | {regla(148, alimento)} de alimento, {regla(148, madera)} de madera, {regla(148, oro)} de oro y {regla(148, piedra)} de piedra |
| Tarda                    | {regla(149, 2) \| horas}                                                                                                      |
| Salva                    | {regla(150, 1) \| %} más de los que caen defendiendo ese pueblo                                                               |
| Tu caudillo se repone en | {regla(150, 0) \| parte} del tiempo                                                                                           |
| Los malones se ven       | {regla(150, 2) \| horas} antes                                                                                                |
| Llega más gente          | {codigo(reglas/poblacion, DRAW, 1) \| %}                                                                                      |

{rige revision} **Misión cercana.** Si tu pueblo está a {regla(654, 1)} leguas o menos de Itatí o de Yaguarón, pueblos guaraníes, la gente llega un {regla(654) | %} más rápido, tengas el trato que tengas.

{rige revision} **La iglesia.** Una capilla terminada puede crecer con [obras mayores](obras-mayores), que tardan días y piden [géneros de otras regiones](obras-mayores-tabla). Sigue ayudando como capilla y además sube la [lealtad](lealtad):

::: niveles 1 5

| {rige revision} Obra mayor | Lealtad de más         |
| -------------------------- | ---------------------- |
| {n}                        | {regla(724, 31, n, 0)} |

:::

## Palabras

- **Limosna:** lo que se le da a una misión para ayudarla.
- **Capilla:** una iglesia chica, adentro de tu pueblo.

## De dónde sale

Los lugares existieron, y alguno sirvió de hospital después de un combate, como el refectorio del convento de San Carlos. Los jesuitas no estaban: el rey los había expulsado en 1767, y por eso sus pueblos aparecen en ruinas o con otros curas. Que una capilla avise de un malón es una licencia del juego.
