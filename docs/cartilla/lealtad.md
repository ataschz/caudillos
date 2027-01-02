---
titulo: La lealtad
grupo: pueblo
orden: 55
resumen: Si cuidás a tu gente, trabaja con ganas y sale a defenderte.
buscar: lealtad, ganas, descuido, atender, producción, contentos, hambre, sueldos
rige: revision
---

## Qué es

Cada pueblo tuyo tiene una lealtad de {fijo 0} a {fijo 100}. Arriba de {regla(509, 0)}, sus obras y negocios rinden más. Abajo, rinden menos y sale menos gente a defenderlo.

En los que no son tu capital, todo menos el alimento y los negocios rinde según su lealtad: con {regla(509, 0)}, el {regla(511, regla(509, 0)) | %}.

Se mueve de a poco hacia un valor: {regla(504, 0)} más todo lo que le pasa al pueblo.

{hasta pelea} Nadie pierde un pueblo por esto.

{rige pelea} Tu [capital](capital) solo se pierde si la [sitian](sitio). Tus otros pueblos, además, se sublevan solos si pasan {regla(509, 9) | horas fijos} con menos de {regla(509, 1)} de lealtad y sin su guarnición.

## Cómo hago

### Cómo subir la lealtad de un pueblo

1. En el panel del pueblo buscá **Lealtad**. {ir pueblo}
2. Tocá **¿Por qué está así y qué cambia?** Cada causa está con su signo.
3. Arreglá lo que resta más: casi siempre, la comida o los sueldos.
4. Conseguí tabaco, aguardiente o yerba.
5. Dejá tropa propia en el pueblo: alcanza con un soldado cada {regla(509, 3)} vecinos.

### Cómo evitar que baje por descuido

1. Hacé algo en él antes de que pasen {regla(509, 2) | horas fijos}: una obra, tropa, un envío o un asunto del [Cabildo](cabildo). {ir pueblo}
2. Hacelo en cada pueblo. Entrar a mirar no alcanza, y una orden que deja todo igual tampoco.

### {rige pelea} Cómo evitar que se subleve

1. Dejale su guarnición: un soldado tuyo cada {codigo(reglas/sitio, KEEPERS)} vecinos, nunca menos de {codigo(reglas/sitio, FEWEST)}. O subile la lealtad a {regla(509, 1)}. {ir pueblo}
2. Te llega un aviso cuando empieza la cuenta.

### Cómo saber la lealtad de un pueblo ajeno

1. Mandá un chasqui de visita: la trae exacta, si el dueño recibe visitas. {ir mapa}
2. Si lo espiás y no te descubren, sabés si es baja, media o alta.

## Números

| Qué                                                        | Cuánto                                                                        |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------- |
| No falta comida                                            | +{regla(500, 0, 1)}                                                           |
| Pasan hambre                                               | −{0 - regla(500, 0, 0)}                                                       |
| Cobran todos                                               | +{regla(500, 1, 1)}                                                           |
| Hay sueldos sin pagar                                      | −{0 - regla(500, 1, 0)}                                                       |
| Falta leña                                                 | −{0 - regla(500, 2, 1)}                                                       |
| Capilla                                                    | +{regla(500, 3, 1)}                                                           |
| Si ya es una iglesia, además                               | De +{regla(724, 31, 1, 0)} a +{regla(724, 31, 5, 0)}                          |
| Tu caudillo vive ahí                                       | +{regla(500, 4, 0)}, y +{fijo 1} cada {regla(509, 5)} de [respeto](respeto)   |
| Un soldado propio cada {regla(509, 3)} vecinos             | +{regla(500, 5, 1, 1)}                                                        |
| Tropa prestada por un amigo                                | +{regla(500, 6, 1)}                                                           |
| Rechazaron un malón o un ataque serio                      | +{regla(500, 7, 1)}, por {regla(507) \| horas}                                |
| Los atacaron y perdieron                                   | −{0 - regla(500, 8, 1)}, por {regla(507) \| horas}                            |
| Llamaste a los muchachos                                   | −{0 - regla(500, 9, 1)}, por {regla(128) \| horas}                            |
| Hay [sequía](sequias)                                      | −{0 - regla(500, 10, 1)}                                                      |
| Cada [vicio](generos) que no falta                         | +{regla(500, 11, 1)}, hasta +{regla(500, 11, codigo(reglas/generos, ENOUGH))} |
| {rige pelea} [Lo tomaste](conquista) y le falta guarnición | −{0 - regla(500, 14, 0, 60)}                                                  |
| Cada pueblo que tenés antes que ese                        | −{0 - regla(500, 12, 2)}, hasta −{0 - regla(500, 12, 99)}                     |
| Cada {regla(509, 2) \| horas fijos} sin atenderlo          | −{0 - regla(500, 13, regla(509, 2))}, hasta −{0 - regla(500, 13, 9999)}       |
| Cuánto se mueve                                            | {fijo 1} punto cada {1 / regla(508) \| horas}                                 |
| Con {fijo 100}, rinde                                      | {regla(501, 100) - 1 \| %} más                                                |
| Con {fijo 0}, rinde                                        | {1 - regla(501, 0) \| %} menos                                                |
| Con menos de {regla(509, 1)}, llega                        | {regla(503, 0) \| parte} de la gente                                          |

Un ataque es serio si trae al menos {regla(509, 7)} soldados y uno cada {regla(509, 8)} vecinos del pueblo.

Con menos de {regla(509, 0)}, los vecinos que salen con lanza bajan igual que la lealtad.

::: tuyo
{mi_lealtad}

:::

## Palabras

- **Lealtad:** cuánto quiere un pueblo a su caudillo.

## De dónde sale

Los caudillos dependían de que la gente los siguiera: un pueblo mal pago o con hambre dejaba de responder. Que eso sea un número, y cuánto pesa cada cosa, lo decidió el juego.
