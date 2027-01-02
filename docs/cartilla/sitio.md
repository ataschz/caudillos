---
titulo: El sitio
grupo: guerra
orden: 40
resumen: Rodear un pueblo hasta que se rinda o se subleve, y cómo resistir cuando te rodean.
buscar: sitio, sitiar, sitiado, asedio, asediar, cerco, cercar, rodear, rendir, rendición, campamento, asalto, refuerzos, socorrer, socorro, levantar el sitio, capitular, rescate, pagar para que se vayan
rige: pelea
---

## Qué es

Un ejército acampa alrededor de un pueblo y no deja pasar nada. La [lealtad](lealtad) de adentro baja y, si llega a {fijo 0}, el pueblo **se subleva** y puede [cambiar de dueño](conquista).

Solo un **cerco cerrado** por {regla(550, 24) | horas fijos}, con soldados para rodear todo, o un asalto ganado tumban un pueblo sitiado. Tu capital no se pierde por no entrar al juego: hay que sitiarla.

Se puede sitiar desde {regla(530) | horas fijos} después de que empezaron los [pactos](pactos). No se sitia a quien recién empieza, a quien tiene un pacto con vos ni a las [metrópolis](metropolis). Cuando termina la guerra se levantan todos los sitios.

## Cómo hago

### Cómo sitiar un pueblo

1. Tocalo en el mapa, elegí **Atacar** y después **Sitiar**. {ir mapa}
2. Mandá {regla(550, 0)} soldados o más, y toda la comida que puedas.
3. Abrí **Ver el sitio**: dice cuántos faltan para cerrar el cerco.
4. Mandales comida y refuerzos. Comen el alimento y después el tasajo, también el que capturen. Sin nada, se van.
5. Si querés apurarlo, asaltá. Si querés cobrar e irte, pedí la rendición.

### Cómo resistir un sitio

1. Pedí ayuda desde **Ver el sitio**. A quien se la pidas puede mandarte tropa mientras dure, aunque no tenga un pacto con vos.
2. Cuidá el alimento y el [tasajo](generos) del galpón: cuando no queda nada, la lealtad cae más rápido. {ir galpon}
3. Salí a pelear si los de afuera son menos.
4. Ofrecé un trato: una parte de tu producción, un pago, o las {fijo dos} cosas.
5. Si te vas, dejá dicho si tu guarnición aguanta o sale.

### Cómo ayudar a un sitiado

1. Tocá el pueblo en el mapa y elegí **Atacar el cerco**. {ir mapa}
2. Marcá si tu tropa entra después a defender o se vuelve. El botín va siempre a tu pueblo.
3. Es atacar a los que acampan: si tenés un pacto con alguno no podés, y si recién empezás perdés la protección.
4. Si el cerco está abierto, también podés [mandarle](ayuda) tropa y carretas.
5. También podés [salir al cruce](cruce) de las carretas y los refuerzos que van al campamento, o cerrarles un [paso](pasos) tuyo.

### Cómo ayudar al que sitia

1. Con un [pacto](pactos), elegí **Atacar** y **Reforzar el campamento de un pactado**. Podés mandar los soldados que quieras. {ir mapa}
2. Cuentan para el cerco, comen de ahí y pelean con ellos. Decide el dueño del campamento, y el pueblo es para él.
3. Los hacés volver cuando quieras. Si termina el pacto, vuelven solos.

## Números

| Para cerrar el cerco, lo que dé más | Cuánto                        |
| ----------------------------------- | ----------------------------- |
| Nunca menos de                      | {regla(550, 0)} soldados      |
| Por los vecinos                     | {fijo 1} cada {regla(565, 0)} |
| En una [ciudad histórica](ciudades) | {fijo 1} cada {regla(565, 1)} |
| Por cada soldado de adentro         | {regla(565, 2)}               |
| Un cañón cuenta por                 | {regla(550, 1)}               |

| Qué cambia           | Con el cerco abierto                                                       | Con el cerco cerrado                                                                |
| -------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| El campo             | Rinde menos, según cuánto esté rodeado                                     | No entra nada                                                                       |
| Refuerzos            | Pasan                                                                      | Pelean para entrar                                                                  |
| Carretas             | Pasan                                                                      | Las tuyas van a otro pueblo tuyo. Si no hay, las capturan, igual que a las de otros |
| La lealtad, por hora | Baja hasta {regla(565, 4) \| por hora fija}, y se frena en {regla(565, 5)} | Baja {regla(565, 3) \| por hora fija}, hasta {fijo 0}                               |

| Horas con el cerco cerrado       | Con lealtad {fijo 30}                          | Con {fijo 60}                                  | Con {fijo 100}                                  |
| -------------------------------- | ---------------------------------------------- | ---------------------------------------------- | ----------------------------------------------- |
| Con comida                       | {30 / regla(565, 3) \| horas fijos}            | {60 / regla(565, 3) \| horas fijos}            | {100 / regla(565, 3) \| horas fijos}            |
| Lo mínimo, sin comida o asaltado | {30 / (60 - regla(506, 60, 1)) \| horas fijos} | {60 / (60 - regla(506, 60, 1)) \| horas fijos} | {100 / (60 - regla(506, 60, 1)) \| horas fijos} |

| Adentro                                            | Cuánto                                                                                                     |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Sin comida ni tasajo, la lealtad cae               | {regla(565, 8)} veces más rápido                                                                           |
| Con tropa prestada adentro, cae                    | {1 - regla(565, 6) \| %} más lento                                                                         |
| Con menos de {regla(550, 21)} de lealtad se van    | {regla(558, 0) \| % por hora fija} de los soldados por hora                                                |
| Si pierden contra un asalto                        | −{regla(550, 14)} de lealtad                                                                               |
| Cada [vicio](generos) que no falta la frena        | {regla(565, 7) \| %}, hasta {fijo tres} vicios                                                             |
| Con [muralla](obras-mayores), para cerrar el cerco | Hasta {regla(724, 21, 5, 0) \| %} más soldados                                                             |
| Si vencen a los que sitian                         | +{regla(550, 13)} de lealtad                                                                               |
| La zanja, contra {regla(550, 2)} cañones o más     | Pierde {fijo 1} nivel cada {regla(550, 3) \| horas fijos}. Si hay muralla, antes se abren [brechas](zanja) |
| Un chasqui que sale con el cerco cerrado           | Pasa {regla(550, 12) \| %} de las veces. Si no, esperás {regla(550, 22) \| horas fijos}                    |

| Afuera                        | Cuánto                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------- |
| Juntan del campo              | {regla(565, 9) \| parte} del alimento que pierde el pueblo                                              |
| Se cansan                     | {regla(565, 10) \| %} menos de fuerza cada {regla(565, 11) \| horas fijos}, hasta {regla(565, 12) \| %} |
| Sin comida se van             | {regla(559) \| % por hora fija} por hora                                                                |
| Un trato dura                 | Hasta {regla(550, 5) \| dias fijos}                                                                     |
| Un pago de una vez            | Hasta lo que quien cobra produce en {fijo un día}, y uno cada {regla(550, 23) \| dias fijos}            |
| Entre una oferta y otra       | {regla(550, 4) \| horas fijos}                                                                          |
| Una oferta sin respuesta      | Vence en {regla(550, 25) \| horas fijos}, y se puede retirar antes                                      |
| Otro ejército espera un pacto | Hasta {regla(550, 6) \| horas fijos}                                                                    |

Cuando tus carretas van a otro pueblo porque el tuyo está cerrado, lo que ahí no entra en el galpón se pierde.

Con un trato esa tropa se va, y no se pueden atacar mientras dure. Si hay otros acampados, se quedan y el sitio sigue. Con ejércitos de varios, sitian juntos solo los que tienen un pacto.

## Palabras

- **Cerco:** los soldados que rodean un pueblo. Cerrado, no pasa nada.
- **Capitular:** rendirse con condiciones, para que se levante el sitio.
- **Intimar:** exigirle a un pueblo que se rinda.
- **Asalto:** entrar a pelear sin esperar a que se rinda. Ahí se recuperan armas de los caídos; en las peleas de afuera, no.

## De dónde sale

Montevideo pasó varios sitios. Uno terminó en 1814, cuando la plaza capituló ante Alvear, con hambre y escorbuto adentro. El otro empezó en 1843 y duró más de ocho años, porque la comida entraba por el puerto. Los plazos y los números los decidió el juego.
