# La tropa prestada

Hay dos maneras de defender el pueblo de otro: mandarle la tropa que pidió, o mandarla [sin que la pida](#la-que-nadie-pidió). Lo que sigue vale para las dos, salvo donde esa parte dice otra cosa.

Desde un grupo de la charla se pueden pedir soldados para defender un pueblo, igual que se piden recursos. Quien los manda los presta: siguen siendo suyos. Las reglas están en [reglas/auxilio.blood](../reglas/auxilio.blood), el servidor en [auxilio.ts](../servidor/src/auxilio.ts) y [apoyo.ts](../servidor/src/apoyo.ts), y lo que se ve en [auxilio.js](../juego/src/auxilio.js).

## Cómo funciona

| Qué                | Cómo                                                                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Quién              | Caudillos de la misma facción, en el mismo mundo y en el mismo grupo. Con la protección de principiante se puede pedir, pero no mandar. |
| A quién se manda   | Lanceros, fusileros y jinetes con su caballo. Ni el caudillo, ni su partida, ni cañones, ni caballos sueltos.                           |
| Quién los dirige   | El dueño del pueblo, en la batalla. No puede atacar con ellos, mandarlos a otro lado ni despedirlos.                                    |
| Quién los mantiene | Comen del galpón que defienden. El sueldo lo paga el pueblo que los mandó, y ahí siguen ocupando su lugar.                              |
| Cuánto se quedan   | Hasta que quien los mandó los llame o quien los tiene los mande de vuelta. No hay plazo. En medio de una batalla no se mueve nadie.     |
| Qué ve cada uno    | Quien los manda sabe dónde están y cómo les fue. No ve el pueblo, ni lo que hay cerca, ni quién viene.                                  |

También se pueden mandar tropa y recursos dos caudillos de distinta facción que tengan un [pacto](pactos.md). Cuando termina, la tropa vuelve a casa.

Se van solos si el pueblo se queda sin comida, si no hay oro para pagarles o si alguno cambia de facción. No pasan hambre ni desertan.

## En la batalla

- En la defensa pelean todos a la vez, los propios y los prestados ([aforo.md](aforo.md)).
- Pelean con las armas del pueblo que defienden, porque un bando lleva un solo equipo. Los vecinos con lanza salen igual que antes.
- Si nadie dirige, la batalla se resuelve sola contando a todos.
- Las bajas se reparten en proporción a cuántos puso cada uno, por tipo de tropa.
- **Los heridos** se curan en el hospital de quien los mandó, con las cuentas de quien pelea lejos.
- **Los caballos** de los jinetes que caen: si la defensa gana, la mitad vuelve al pueblo que los mandó, como con la tropa propia. Si pierde, se los lleva el que ganó.
- Cada uno recibe su parte de la batalla.

## Si algo cambia

| Qué pasa                               | Qué hace la tropa                                                           |
| -------------------------------------- | --------------------------------------------------------------------------- |
| El amigo pierde el pueblo              | Los que quedaron vuelven a su casa.                                         |
| El pueblo cambia de dueño en el camino | Pegan la vuelta.                                                            |
| Quien los pidió borra la cuenta        | Vuelven a su casa.                                                          |
| Quien los mandó borra la cuenta        | Se van con su dueño.                                                        |
| Se pierde la ciudad que los mandó      | Pasan a otro pueblo de su dueño, que les paga y adonde vuelven.             |
| El pueblo está recién fundado          | Se puede pedir igual. No ocupan lugar, pero comen de lo poco que hay.       |
| Hay cañones, Cabildo o afueras         | No cambia nada: la tropa prestada no cuenta como gente ni tropa del pueblo. |

## La que nadie pidió

Al tocar un pueblo ajeno de la propia facción, el panel tiene **Mandar a defender**. Sirve cuando el dueño no está. El servidor la guarda junto con la prestada, y la reconoce porque tiene víveres propios.

| Qué              | Cómo                                                                                                                                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A qué pueblos    | Los de un caudillo de la misma facción que uno ya conoce. Si es enemigo, propio, está vacío o no se conoce, el servidor contesta lo mismo, para que el error no sirva para espiar.                     |
| Cuántos          | Los que se quieran. No cuentan para los que se pidieron.                                                                                                                                               |
| Qué comen        | Solo los víveres que les dio su pueblo al salir, en el camino y allá. Quien los recibe no gasta nada. El panel propone ida, vuelta y un día allá, y no deja salir sin lo que hace falta para llegar.   |
| Cuánto se quedan | Mientras les dure la comida. Quien los mandó ve hasta cuándo puede llamarlos sin que se muera nadie.                                                                                                   |
| Si se termina    | Salen de vuelta. Aguantan 2 horas del mundo sin comer; después muere por hora el 10 % de los que eran, y a las 12 horas no queda nadie. Llega un parte con los que murieron.                           |
| Cómo vuelven     | Quien los mandó los llama cuando quiere. Quien los tiene los manda de vuelta cuando quiere, también si todavía están en camino. Se llevan lo que les queda. En medio de una batalla no se mueve nadie. |
| Contra el abuso  | Hasta 3 envíos por día de cada caudillo a cada pueblo. Si el dueño los devuelve, hay que esperar un día para mandarle otra vez.                                                                        |
| Cómo se cortan   | En la Comandancia, **Tropa que no pediste**. Viene abierto. Al cerrarlo se vuelven los que ya estaban y los que venían. Los pedidos siguen igual.                                                      |
| Qué se avisa     | Al dueño, cuando salen y cuando llegan, con la aclaración de que no los pidió. A quien los manda, lo mismo que con la prestada: cómo les fue y nada de lo que hay en el pueblo ni de quién viene.      |

También se van si no hay oro para el sueldo en su pueblo o si alguno de los dos cambia de facción. En el camino no pelean: en un puesto con peaje, pagan o lo rodean.

**Por qué no hay tope.** Hubo uno de 110 por pueblo. Se sacó el 30 de diciembre de 2026: si alguien quiere mandar toda su tropa a defender a un aliado, la manda. Lo que frena es lo que cuesta. Esa tropa no está en su casa, come víveres que salieron de ahí y hay que seguir pagándole. Con batallas que se resuelven solas y ataques seguidos de 90, un pueblo de nivel 5 con 54 propios caía al primero; con 300 más adentro hacían falta 6 ataques, y con 600, 12.

Los números están al final de [reglas/auxilio.blood](../reglas/auxilio.blood) y los límites en [arrimo.ts](../servidor/src/arrimo.ts).

## Sin tope ni plazo

Un pueblo puede pedir los soldados que quiera. Al pedido le faltan los que se pidieron menos los que ya están y los que vienen. Hasta el 30 de diciembre de 2026 entraban 55 por pueblo y se iban solos a las 48 horas. A los que estaban ese día tampoco se les vence el plazo.

Como no se van solos, siguen comiendo del galpón que defienden y cobrando de su pueblo hasta que alguno de los dos los haga volver.
