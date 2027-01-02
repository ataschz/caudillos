---
titulo: El respeto
grupo: guerra
orden: 60
resumen: Lo que se dice de tu caudillo. Con más respeto lo sigue una partida.
buscar: partida, reputación, fama, bandoleros, jinetes, caudillo, honor
---

## Qué es

Va de {fijo 0} a {fijo 100}. No hace que pegues más fuerte: hace que **lo sigan**. Con respeto, tu caudillo tiene una partida, gente que solo sale con él.

Primero se suman bandoleros que vencés. Más arriba, jinetes de una nación con la que tenés tratado.

## Cómo hago

### Cómo ganar respeto

1. Mandá a tu caudillo a batallas parejas: una paliza no cuenta. {ir mapa}
2. Rechazá malones.
3. Firmá tratados, mandá obsequios, hacé trueques y dejá limosnas.
4. Ayudá a [las ciudades en problemas](crisis).

### Cómo armar la partida

1. Llegá a {regla(231, 1)} de respeto.
2. Ganale a un campamento de [bandoleros](bandoleros) con tu caudillo al frente.
3. En la ficha de tu caudillo ves quiénes lo siguen. {ir caudillo}

## Números

| Qué                                   | Respeto                                                                                                         |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Una batalla pareja con tu caudillo    | {regla(233, 4)}                                                                                                 |
| Rechazar un malón                     | {regla(233, 5)}                                                                                                 |
| Firmar un tratado                     | {regla(233, 1)}                                                                                                 |
| Un obsequio, un trueque o una limosna | {regla(233, 0)}                                                                                                 |
| Ayudar a una ciudad                   | Hasta {regla(234, 9999)}                                                                                        |
| Romper un tratado                     | {0 - regla(233, 6)} menos                                                                                       |
| Saquear un pueblo con capilla         | {0 - regla(233, 8)} menos                                                                                       |
| Llamar a los muchachos                | {0 - regla(233, 7)} menos                                                                                       |
| Lo más que se gana                    | {codigo(reglas/respeto, QUOTA, 0) \| por día} por día, y peleando {codigo(reglas/respeto, QUOTA, 1) \| por día} |

| Desde                      | La partida es de                                       |
| -------------------------- | ------------------------------------------------------ |
| {regla(231, 1)} de respeto | {regla(232, 1)}                                        |
| {regla(231, 2)}            | {regla(232, 2)}, y ya pueden ser jinetes de una nación |
| {regla(231, 3)}            | {regla(232, 3)}                                        |

La partida come y cobra como los demás.

{rige revision} **La comandancia.** Del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} son [obras mayores](obras-mayores), que tardan días y piden [géneros de otras regiones](obras-mayores-tabla). Suman lugares a la partida de tu caudillo:

::: niveles 1 5

| {rige revision} Nivel               | Lugares más en la partida       |
| ------------------- | ------------------------------- |
| {regla(725, 2) + n} | {regla(724, comandancia, n, 0)} |

:::

## Palabras

- **Partida:** los hombres que siguen a tu caudillo y solo salen con él.
