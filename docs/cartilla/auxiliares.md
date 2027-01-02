---
titulo: Jinetes auxiliares
grupo: pueblos
orden: 30
resumen: Una nación con la que tenés tratado te manda jinetes por un tiempo.
buscar: tratado, aliados, jinetes, refuerzos, guerreros, lanza
---

## Qué es

Con un tratado y buen trato, algunas naciones te mandan jinetes. **No son tuyos**: no cobran, comen como cualquier jinete y se vuelven por motivos que se ven de antemano.

Son pocos y salen junto a tropa tuya. Atacan y defienden, pero nunca contra su nación ni contra una amiga.

## Cómo hago

### Cómo pedir auxiliares

1. Firmá un [tratado](naciones) y llegá al trato que piden.
2. En la ficha de la nación, tocá **Pedir auxiliares**. {ir mapa}
3. Al armar un ejército, sumalos. Tienen que ir al menos tantos soldados tuyos como ellos.

## Números

| Qué                    | Cuánto                                                        |
| ---------------------- | ------------------------------------------------------------- |
| Trato que hace falta   | {regla(108, 3)}                                               |
| Cuántos vienen         | De {regla(105, 0, 0)} a {regla(105, 999, 0)}, según tu pueblo |
| Cuestan                | {regla(105, 0, 1) / regla(105, 0, 0)} de alimento cada uno    |
| Comen                  | {regla(7, jinete)} por hora                                   |
| Entre un pedido y otro | {regla(106, 6) \| horas}                                      |
| Cada uno que cae       | {0 - regla(402, 1)} menos de trato                            |

**Se vuelven** si vence o se rompe el tratado, si falta comida o si queda {regla(401, 100) / 100 | parte} de los que vinieron.

## Palabras

- **Auxiliares:** jinetes que te manda una nación con tratado. No son tuyos.

## De dónde sale

En 1836 pelearon pampas junto a la tropa y los milicianos de Azul, y cada cacique decidía por su cuenta. En 1813 Cumbay ofreció flecheros al ejército patriota en el Alto Perú. Los números los decidió el juego.
