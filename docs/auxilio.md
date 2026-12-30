# La tropa prestada

Hay dos maneras de defender el pueblo de otro: mandarle la tropa que pidió, o mandarla [sin que la pida](#la-que-nadie-pidió). Lo que sigue vale para las dos, salvo donde esa parte dice otra cosa.

Desde un grupo de la charla se pueden pedir soldados para defender un pueblo, igual que se piden recursos. Quien los manda los presta: siguen siendo suyos. Las reglas están en [reglas/auxilio.blood](../reglas/auxilio.blood), el servidor en [auxilio.ts](../servidor/src/auxilio.ts) y [apoyo.ts](../servidor/src/apoyo.ts), y lo que se ve en [auxilio.js](../juego/src/auxilio.js).

## Cómo funciona

| Qué                | Cómo                                                                                                                                                                                   |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Quién              | Caudillos de la misma facción, en el mismo mundo y en el mismo grupo. Con la protección de principiante se puede pedir, pero no mandar.                                                |
| A quién se manda   | Lanceros, fusileros y jinetes con su caballo. Ni el caudillo, ni su partida, ni cañones, ni caballos sueltos.                                                                          |
| Quién los dirige   | El dueño del pueblo, en la batalla. No puede atacar con ellos, mandarlos a otro lado ni despedirlos.                                                                                   |
| Quién los mantiene | Comen del galpón que defienden. El sueldo lo paga el pueblo que los mandó, y ahí siguen ocupando su lugar.                                                                             |
| Cuánto se quedan   | 48 horas. Un pedido nuevo de ese pueblo las renueva. Quien los mandó los llama cuando quiere, y quien los tiene los puede mandar de vuelta. En medio de una batalla no se mueve nadie. |
| Qué ve cada uno    | Quien los manda sabe dónde están y cómo les fue. No ve el pueblo, ni lo que hay cerca, ni quién viene.                                                                                 |

Se van solos si el pueblo se queda sin comida, si no hay oro para pagarles o si alguno cambia de facción. No pasan hambre ni desertan.

## En la batalla

- En la defensa pelean 110 a la vez. Si entre todos son más, el resto espera atrás y va entrando a medida que caen los de adelante ([reservas.md](reservas.md)).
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
| Cuántos          | Hasta 110 por pueblo, sumando los de todos y los que vienen. Es una defensa completa. No cuentan para los 55 que se pueden pedir. Al que no entra, el servidor no le dice cuántos hay.                 |
| Qué comen        | Solo los víveres que les dio su pueblo al salir, en el camino y allá. Quien los recibe no gasta nada. El panel propone ida, vuelta y un día allá, y no deja salir sin lo que hace falta para llegar.   |
| Cuánto se quedan | Mientras les dure la comida. Quien los mandó ve hasta cuándo puede llamarlos sin que se muera nadie.                                                                                                   |
| Si se termina    | Salen de vuelta. Aguantan 2 horas del mundo sin comer; después muere por hora el 10 % de los que eran, y a las 12 horas no queda nadie. Llega un parte con los que murieron.                           |
| Cómo vuelven     | Quien los mandó los llama cuando quiere. Quien los tiene los manda de vuelta cuando quiere, también si todavía están en camino. Se llevan lo que les queda. En medio de una batalla no se mueve nadie. |
| Contra el abuso  | Hasta 3 envíos por día de cada caudillo a cada pueblo. Si el dueño los devuelve, hay que esperar un día para mandarle otra vez.                                                                        |
| Cómo se cortan   | En la Comandancia, **Tropa que no pediste**. Viene abierto. Al cerrarlo se vuelven los que ya estaban y los que venían. Los pedidos siguen igual.                                                      |
| Qué se avisa     | Al dueño, cuando salen y cuando llegan, con la aclaración de que no los pidió. A quien los manda, lo mismo que con la prestada: cómo les fue y nada de lo que hay en el pueblo ni de quién viene.      |

También se van si no hay oro para el sueldo en su pueblo o si alguno de los dos cambia de facción. En el camino no pelean: en un puesto con peaje, pagan o lo rodean.

**Por qué 110.** Sin tope, cada soldado de más adentro le costaba al que ataca cerca de uno y medio. La tropa afuera come lo mismo que en su casa, así que la comida no frenaba a una facción organizada. Lo simulamos con batallas que se resuelven solas, 2.000 series por renglón, ataques seguidos de 90 y tropa en partes iguales. Los caídos son los del que ataca hasta vaciar el pueblo:

| Sin pedir adentro | Pueblo de nivel 5, 54 propios | Pueblo de nivel 8, 90 propios |
| ----------------- | ----------------------------- | ----------------------------- |
| 0                 | 1 ataque, 33 caídos           | 2 ataques, 101 caídos         |
| **110, el tope**  | 3 ataques, 200 caídos         | 4 ataques, 261 caídos         |
| 110 y 55 pedidos  | 4 ataques, 284 caídos         | 5 ataques, 342 caídos         |
| 300               | 6 ataques, 485 caídos         | 7 ataques, 542 caídos         |
| 600               | 12 ataques, 929 caídos        | 12 ataques, 986 caídos        |

**Los relevos** no tienen una regla aparte: los que vienen ya ocupan su lugar, así que con el pueblo lleno hay que esperar a que se vayan algunos.

Los números están al final de [reglas/auxilio.blood](../reglas/auxilio.blood) y los límites en [arrimo.ts](../servidor/src/arrimo.ts).

## El tope

Vale para la tropa que se pide desde un grupo.

Un pueblo puede tener **55 soldados prestados**, sumando los que están, los que vienen y los que esperan adentro. Son la mitad de una defensa completa. Sin contar a los que esperan, una facción grande podría dejar cientos en un pueblo y no habría forma de tomarlo.

Está en un solo lugar, `LENT` en [reglas/auxilio.blood](../reglas/auxilio.blood), y las horas en `LOAN`, al lado.

Lo medimos con las cuentas del juego, 3.000 veces por renglón. Ataca un ejército de 110 con partes iguales de cada tropa, una y otra vez, hasta que el pueblo cae:

| Tropa propia | Prestada | Frena el primer ataque | Ataques que aguanta | Bajas del atacante |
| ------------ | -------- | ---------------------- | ------------------- | ------------------ |
| 30           | 0        | 0 %                    | 0                   | 11                 |
| 30           | 55       | 10 %                   | 0,1                 | 52                 |
| 30           | 165      | 69 %                   | 1,2                 | 167                |
| 60           | 0        | 0 %                    | 0                   | 28                 |
| 60           | 55       | 73 %                   | 0,7                 | 105                |
| 60           | 165      | 70 %                   | 1,3                 | 183                |
| 110          | 0        | 76 %                   | 0,8                 | 104                |
| 110          | 55       | 70 %                   | 1,0                 | 142                |
| 110          | 165      | 70 %                   | 1,6                 | 216                |

Con 55 prestados, un pueblo a medio defender se vuelve difícil. Uno casi vacío sigue cayendo, y a uno lleno le agrega poco. Las diferencias de unos pocos puntos entre renglones son azar.
