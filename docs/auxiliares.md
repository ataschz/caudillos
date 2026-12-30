# Auxiliares por tratado

Jinetes que una nación manda a pelear con vos mientras dura un tratado. Qué se decidió, por qué y cómo se midió. Quién acompañó a quién, con sus fuentes, está en [pueblos.md](pueblos.md#quién-acompañó-a-quién).

## Criterio

- Son gente de una nación con intereses propios. No se compran, no se reclutan y no se pueden prestar. Se vuelven a su tierra, no "desertan".
- Todo lo que los haría volver se sabe antes de pedirlos y se ve mientras están. Nada depende de la suerte.
- Son pocos. Nunca conviene dejar de reclutar por ellos: atacan junto a tropa propia o no van.
- Pelean como cualquier jinete. No cambian qué tropa le gana a cuál.
- Sus muertos le pesan a su nación.

## Cómo se juega

Desde la ficha de una nación con la que tenés tratado y 50 de trato, **Pedir auxiliares**. Llegan en el momento.

| Qué            | Cuánto                                                                                                                      |
| -------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Cuántos vienen | De 2 a 8 según el tamaño del pueblo                                                                                         |
| Qué cuestan    | 25 de alimento cada uno, una sola vez                                                                                       |
| Qué gastan     | Comen como un jinete, 4 por hora. No cobran, no ocupan lugar ni cuentan en el límite de tropa                               |
| Cuántas veces  | Un grupo por caudillo, de una sola nación. Entre un pedido y otro a la misma, 72 horas                                      |
| Cómo salen     | Con cualquier ejército de ese pueblo, vaya o no el caudillo. Cuentan en los 90 que pelean a la vez y en la comida del viaje |
| Para atacar    | Al menos tantos soldados propios como auxiliares                                                                            |
| Defensa        | Defienden solos el pueblo donde están, menos contra su nación o contra una amiga de la suya                                 |
| Adónde no van  | A cuidar un puesto ni a perseguir un malón                                                                                  |

**Con la partida del caudillo** la diferencia es de quién son. La partida se queda, cuenta como tropa del pueblo, cobra y sale solo con el caudillo. Los auxiliares van con cualquiera, no cobran y se vuelven.

## Cuándo se vuelven

| Qué pasa                                   | Qué hacen                                                                                                   |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Se vence el tratado                        | Se van a esa hora. Si están afuera, terminan el viaje y se van al llegar. Si se renueva a tiempo, se quedan |
| Se rompe el tratado                        | Igual                                                                                                       |
| El pueblo se queda sin comida              | Se van. Es lo que se les prometió                                                                           |
| Queda la mitad o menos de los que vinieron | Dejan la batalla y salen por el borde del campo. Las bajas se suman de una batalla a otra                   |
| Se pierde el pueblo donde están            | Se van                                                                                                      |
| No queda nadie más del ejército            | Se van desde ahí                                                                                            |
| Los despedís                               | Se van, y el trato queda igual                                                                              |

Cada caído baja 2 el trato con su nación, se gane o se pierda. Los que se vuelven a mitad de una batalla no cuentan como caídos.

## En la batalla

- Van con poncho y lanza larga, al lado de los jinetes de uniforme. Mientras están, se los manda como a los demás.
- La máquina los usa como a los otros jinetes, de los dos lados. No persigue a los que se están yendo.
- Si nadie dirige, cuentan como jinetes en la cuenta. Con la mitad caída, el resto se salva y se va.

## Lo medido

180 batallas dirigidas por la máquina de los dos lados por cada casilla, en cuatro mapas, con ejércitos parejos de 20, 32 y 44. Al lado, 7.200 resueltas solas. Es la parte que gana el que lleva a los que se suman.

|                      | Sin nadie | 4 auxiliares | 8 auxiliares | 8 jinetes propios | 12 auxiliares |
| -------------------- | --------- | ------------ | ------------ | ----------------- | ------------- |
| Ataca en el campo    | 43 / 36 % | 84 / 75 %    | 98 / 93 %    | 99 / 93 %         | 100 / 99 %    |
| Ataca un pueblo      | 39 / 14 % | 78 / 48 %    | 95 / 81 %    | 98 / 83 %         | 99 / 94 %     |
| Defiende en el campo | 57 / 65 % | 86 / 92 %    | 99 / 99 %    | 99 / 99 %         | 100 / 100 %   |
| Defiende un pueblo   | 61 / 85 % | 88 / 98 %    | 98 / 100 %   | 100 / 100 %       | 100 / 100 %   |

En una batalla pareja, ocho jinetes de más deciden, sean de quien sean. Por eso el tope quedó en 8: con 12 no se pierde nunca. Pesan casi lo mismo que ocho jinetes propios.

Cada cuánto se vuelven en una sola batalla, dirigida y resuelta sola:

|                      | 4 auxiliares | 8 auxiliares |
| -------------------- | ------------ | ------------ |
| Ataca en el campo    | 42 / 29 %    | 8 / 7 %      |
| Ataca un pueblo      | 46 / 56 %    | 9 / 19 %     |
| Defiende en el campo | 73 / 14 %    | 31 / 1 %     |
| Defiende un pueblo   | 58 / 37 %    | 21 / 7 %     |

Un grupo de ocho dura dos o tres batallas parejas. Ocho jinetes propios salen 2.320 entre todos los recursos y se quedan; ocho auxiliares salen 200 de alimento, se piden cada tres días y se gastan.

## Dónde está

Las reglas, en [auxiliares.blood](../reglas/auxiliares.blood) (números 400 a 403). El servidor, en [auxiliares.ts](../servidor/src/auxiliares.ts). Las pantallas, en [auxiliares.js](../juego/src/auxiliares.js). Nunca están en la tropa de un pueblo ni de una marcha: van anotados aparte, y así no pueden terminar siendo soldados de nadie.
