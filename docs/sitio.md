# Sitio, capitulación y conquista

Un pueblo ya se puede perder, pero solo en un sitio: un ejército acampa alrededor, le corta todo y espera a que se rinda o se subleve. Lleva días reales, así que siempre hay tiempo para pedir ayuda, salir a pelear o negociar. Nadie pierde un pueblo por no entrar al juego.

Las cuentas están en [reglas/sitio.blood](../reglas/sitio.blood) (reglas 550 a 565). Lo que se guarda, en [servidor/src/sitio.ts](../servidor/src/sitio.ts). El cerco, en [servidor/src/asedio.ts](../servidor/src/asedio.ts); las peleas, en [asalto.ts](../servidor/src/asalto.ts); los tratos, en [parlamento.ts](../servidor/src/parlamento.ts), y el cambio de dueño y la capital, en [conquista.ts](../servidor/src/conquista.ts). Las pantallas están en [juego/src/sitio.js](../juego/src/sitio.js). Se apoya en la [lealtad](lealtad.md) y en los [pactos](pactos.md).

**Los números son una decisión del juego.** No salen de ninguna fuente de la época.

## Cuándo empieza

72 horas después de la fecha de la revisión (`DOMINIOS_REVISION`, regla 530), junto con el fin del escudo de la facción. Sin fecha, todo sigue como antes: no se sitia y las ciudades históricas se ganan en una batalla. Desde que se abre, un ataque común saquea y nada más, también en las ciudades.

Las horas de este documento son reales en cualquier mundo, porque son el tiempo que alguien tarda en enterarse y contestar. Lo que se come, lo que se produce y lo que se viaja sigue el ritmo del mundo.

## A quién se puede sitiar

A cualquier pueblo de otro caudillo y a 22 ciudades históricas. No a quien tiene la protección de bienvenida, ni a quien tiene un pacto o una tregua con quien manda el ejército, ni a las 14 capitales de región (regla 562).

## El cerco

Para acampar hacen falta 30 soldados. Para cerrar el cerco, el mayor de tres números (regla 551): 30, un soldado cada 3 vecinos (cada 2 en una ciudad) o una vez y media los que hay adentro. Un cañón cuenta por 6. Los campamentos con pacto suman. Otra pieza puede pedir más soldados para un pueblo con `Conquest.moreFor(town)`.

|                        | Cerco abierto                             | Cerco cerrado                                    |
| ---------------------- | ----------------------------------------- | ------------------------------------------------ |
| Las obras del campo    | Rinden menos, en proporción a lo cubierto | No dan nada                                      |
| Carretas               | Pasan                                     | Las del dueño se vuelven. Las de otro se pierden |
| Tropa que va al pueblo | Entra                                     | Pelea contra el campamento para entrar           |
| Lealtad                | Baja hasta 0,5 por hora, y se frena en 30 | Baja 1,5 por hora, hasta 0                       |
| Ofertas del mercado    | Siguen                                    | Se suspenden                                     |
| Chasquis               | Pasan                                     | El que pide ayuda pasa la mitad de las veces     |

- **El campamento junta** la mitad del alimento que pierde el campo, y nunca más de lo que come.
- **Las carretas de otro** que llegan a un pueblo cerrado quedan para el campamento: la comida a la comida, y el resto al botín.
- **El chasqui atrapado** le muestra al que sitia lo que llevaba, y hay que esperar una hora para mandar otro.
- **Mientras se pelea** afuera, el cerco queda abierto.

### Cuánto aguanta

La lealtad nunca baja más rápido que 1,25 puntos por hora desde que empezó el sitio, pase lo que pase. Con 60 son 48 horas; con 100, 80; con 30, 24. Un pueblo tomado hace menos de 3 días aguanta 48. Una ciudad arranca en 80 y aguanta 64, o 96 si tiene puerto (regla 563). Si el sitio se levanta, el próximo empieza la cuenta de nuevo.

Con tropa prestada adentro la lealtad cae un 25 % más lento, con cada vicio guardado un 10 % más lento, y sin comida, el doble de rápido. Por debajo de 25 se va el 4 % de los soldados por hora.

### Adentro

Los negocios, los edificios y el Cabildo siguen. Los envíos programados hacia el pueblo se frenan y no le tocan malones. Con dos cañones o más afuera, la zanja pierde un nivel cada 24 horas.

El dueño deja dicho qué hace su guarnición cuando no está (aguantar, o salir si los de afuera son menos) y qué hace la tropa suya que vuelve (pelear para entrar o ir a otro pueblo).

### Afuera

El campamento come de lo que llevó y de lo que le manden su dueño o quienes tienen pacto con él. Sin comida se va el 10 % por hora. Se cansa: 2 % menos de fuerza cada 12 horas, hasta 20 %, y la mitad si hay vicios.

Puede asaltar cuando quiera, con todas las defensas del pueblo de siempre. Si los vence, la lealtad baja 25, sin pasar del mínimo de horas. Si pierde, los que quedan vuelven al campamento. A una ciudad no la asalta la caballería sola.

Si el sitiado o un tercero vencen al campamento, el sitio termina y la lealtad sube 10.

## Varios ejércitos

Solo sitian juntos quienes tienen un pacto. Quien manda la tropa deja dicho qué hace si encuentra a otro: proponerle un pacto y volverse si no quiere, proponerlo y pelear si no quiere, o pelear directamente. Espera hasta 2 horas.

Lo que arreglen entre ellos es de palabra. El juego solo hace cumplir quién entra.

## Negociar

Cada lado puede hacer una oferta cada 3 horas: una parte de la producción (hasta la mitad), un pago de una vez, o las dos cosas, por hasta 14 días. El que sitia también puede empezar, intimando la rendición.

La oferta llega en el momento, porque el campamento está en la puerta del pueblo. Si el otro acepta, se levanta el sitio, la parte se descuenta sola cada hora con las mismas cuentas del [tributo](pactos.md) y ninguno puede atacar al otro mientras dure.

## Cuando se subleva

Con la lealtad en 0 el pueblo deja de obedecer por 24 horas. Sus soldados y el caudillo salen hacia otro pueblo del dueño. Si era el último, esperan afuera, y es su última oportunidad. La tropa prestada vuelve a su casa.

- **Si vencen al campamento** o se va, el pueblo vuelve a su dueño con lealtad 30.
- **Si no,** entra el que sitia. Hace falta un obsequio (4 horas de la producción del pueblo, que tiene que salir entero de un solo pueblo suyo) y una guarnición (un soldado cada 6 vecinos, nunca menos de 15).
- **Si sitian varios,** tienen 12 horas más para que uno ceda o para pelear.
- **Si nadie puede entrar,** queda libre: en gris, defendido por sus vecinos con lanza (uno cada 8, entre 10 y 60). Cualquiera lo puede saquear, o tomarlo con el obsequio y la guarnición. A los 14 días es una ruina.

### Qué pasa de una mano a la otra

| Queda en el pueblo                                                  | Se pierde                                                                               | Se va con el que perdió                |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------- |
| Edificios, negocios, afueras, lo que hay en el galpón y los cañones | Obras a medio hacer, mejoras de la herrería, heridos, la capilla y la mitad de la gente | Los soldados, el caudillo y su partida |

El pueblo tomado arranca con lealtad 30 y rinde como un pueblo de más, igual que uno fundado. Sin su guarnición pierde 20 de lealtad. Tomarlo no pide comandancia, pero después cuenta para el límite de fundar.

## Quedar afuera

Quien pierde su último pueblo queda afuera, aunque gobierne una ciudad. Sus sitios se levantan, su tropa se desarma, sus pactos y tributos terminan, sus puestos quedan vacíos y sus ciudades vuelven a su milicia. Los puntos que dio a su facción quedan.

Con la misma cuenta puede fundar de nuevo: elige facción, tiene la protección de bienvenida y arranca a 30 leguas o más de donde estaba y de quien lo sacó.

## La capital

Es el pueblo que rinde entero, y ahí se reúne el Cabildo. Al principio es el primero. Si se pierde, pasa a serlo el más viejo que quede. Se puede mudar una vez cada 7 días al pueblo donde está el caudillo, si ya echó raíces y ninguno de los dos está sitiado.

## Las ciudades históricas

Siguen estas mismas reglas. Son más difíciles: lealtad de base 80, un soldado cada 2 vecinos, milicia que no deserta y no se asaltan solo con caballería. Las 8 con puerto aguantan la mitad más: Montevideo y las demás de la lista `PORTS`. A quien toma una que nadie gobernaba se le suman voluntarios, como antes. No cuenta como pueblo de más para la lealtad de los otros.

## Avisos

En partes, y al celular si los tiene prendidos: cuando empieza un sitio, cuando se cierra el cerco, con la lealtad en 50 y en 25, cuando llega una oferta, en la sublevación y en la toma. A quien tiene pacto con el sitiado le llega el primero.

La visión del mapa nunca se comparte: el que ayuda sabe lo que dice el parte y nada más.

## Salir al cruce

La tropa que va a un sitio es una columna como cualquier otra: se le puede salir al cruce, y si gana sigue a hacer lo que le mandaron. También a las carretas con comida para un campamento. Quien pierde un pueblo pierde la guardia de chasquis que tenía ahí, y quien entra la prende de nuevo si quiere. El pedido de ayuda lo puede detener el cerco al salir y, después, la guardia de cualquiera por donde pase.

## Cuando termina la guerra

Después de Caseros nadie ataca a nadie: no se empieza ningún sitio y los que había se levantan, también los de las ciudades sin dueño. La tropa vuelve con lo que llevaba.

## Lo que ya estaba en marcha

Nada de esto cambia hasta que se abren los sitios, tres días después de la fecha. Las obras, los entrenamientos, los viajes, los tratos y las batallas siguen igual. Un pueblo que ya existe no arranca sitiado ni con tropa de menos, y su capital es el primero que fundó. Las ciudades con dueño lo conservan, y su lealtad empieza en el valor que le toca cuando se abren los sitios. Un ejército que salió a atacar una ciudad antes de ese momento y llega después, la saquea.

## Cuidado con las cuentas propias

Un pueblo que va y viene entre las mismas dos personas aparece en el panel del equipo, en «Pueblos que van y vienen». Nadie se sanciona solo.

## Cómo se midió

Con una copia del mundo del 1 de enero de 2027, el servidor de verdad y solo totales. Activo es quien entró en las 48 horas anteriores: 456 caudillos con 538 pueblos.

| En los pueblos de activos  | La mitad tiene menos de | Nueve de cada diez, menos de |
| -------------------------- | ----------------------- | ---------------------------- |
| Gente                      | 230                     | 541                          |
| Soldados adentro           | 8                       | 89                           |
| Soldados para cerrar       | 77                      | 190                          |
| Guarnición para quedárselo | 20                      | 45                           |

- **Quién puede sitiar hoy.** 186 pueblos tienen 30 soldados o más. Con toda su tropa, los activos podrían cerrar el cerco de 732 pueblos a 30 leguas o menos, 418 de ellos de activos. Con la mitad de la tropa, 575 y 269.
- **Las mulas frenan más que los soldados.** La mitad de los que tienen tropa no llega a 5 mulas. De esos 732 sitios, 454 no podrían llevar comida ni para 6 horas además del viaje, y ninguno para 24. Viven del campo que sitian (156 no necesitan nada más) y de carretas, que cargan 600 cada una.
- **La peor semana,** si todos los que tienen ejército sitiaran dos veces y nadie ayudara ni saliera a pelear: caen 250 pueblos y quedan afuera 215 caudillos, 149 activos. Si sitia uno de cada cuatro, quedan afuera 63, 44 activos.

Eso es un techo y no un pronóstico: la cuenta no tiene ayudas, salidas, tratos ni a nadie que se arme porque lo van a sitiar. La simulación del plan, que sí los tiene, da unos 8 por semana y 18 en la peor. **Conviene volver a medirlo** la primera semana.

## Qué lo prueba

- [servidor/tests/sitio.test.mjs](../servidor/tests/sitio.test.mjs): acampar, cerrar, la sublevación y la toma.
- [servidor/tests/batallas-sitio.test.mjs](../servidor/tests/batallas-sitio.test.mjs): asaltos, salidas, quien ataca el cerco y quien vuelve a su pueblo.
- [servidor/tests/capitulacion.test.mjs](../servidor/tests/capitulacion.test.mjs): ofertas, tregua y tributo.
- [servidor/tests/conquista.test.mjs](../servidor/tests/conquista.test.mjs): quedar afuera, el pueblo libre, el reparto, la capital y los pueblos que van y vienen.
- [servidor/tests/ciudad-sitiada.test.mjs](../servidor/tests/ciudad-sitiada.test.mjs): las ciudades, los amigos, los chasquis y las carretas.
- [servidor/tests/pueblo-libre.test.mjs](../servidor/tests/pueblo-libre.test.mjs): el saqueo, la ruina y las cuentas que se borran.
- [servidor/tests/sitio-caminos.test.mjs](../servidor/tests/sitio-caminos.test.mjs): un sitio entero con un río en el medio.
- [servidor/tests/sitio-cruce.test.mjs](../servidor/tests/sitio-cruce.test.mjs): la tropa que pelea en el camino, la guardia de un pueblo que cae y el fin de la temporada.
- [juego/tests/sitio.test.js](../juego/tests/sitio.test.js): las pantallas.
