# Sitio, capitulación y conquista

Un pueblo ya se puede perder en un sitio: un ejército acampa alrededor, le corta todo y espera a que se rinda o se subleve. Lleva días reales, así que siempre hay tiempo para pedir ayuda, salir a pelear o negociar. Nadie pierde su capital por no entrar al juego. Los otros pueblos se pueden sublevar solos si nadie los cuida: ver [lealtad.md](lealtad.md#los-pueblos-que-no-son-la-capital).

Las cuentas están en [reglas/sitio.blood](../reglas/sitio.blood) (reglas 550 a 565). Lo que se guarda, en [servidor/src/sitio.ts](../servidor/src/sitio.ts). El cerco, en [servidor/src/asedio.ts](../servidor/src/asedio.ts); las peleas, en [asalto.ts](../servidor/src/asalto.ts); los tratos, en [parlamento.ts](../servidor/src/parlamento.ts), y el cambio de dueño y la capital, en [conquista.ts](../servidor/src/conquista.ts). Las pantallas están en [juego/src/sitio.js](../juego/src/sitio.js). Se apoya en la [lealtad](lealtad.md) y en los [pactos](pactos.md).

**Los números son una decisión del juego.** No salen de ninguna fuente de la época.

## Cuándo empieza

72 horas después de la fecha de la revisión (`DOMINIOS_REVISION`, regla 530), junto con el fin del escudo de la facción. Sin fecha, todo sigue como antes: no se sitia y las ciudades históricas se ganan en una batalla. Desde que se abre, un ataque común saquea y nada más, también en las ciudades.

Las horas de este documento son reales en cualquier mundo, porque son el tiempo que alguien tarda en enterarse y contestar. Lo que se come, lo que se produce y lo que se viaja sigue el ritmo del mundo.

## A quién se puede sitiar

A cualquier pueblo de otro caudillo y a 22 ciudades históricas. No a quien tiene la protección de bienvenida, ni a quien tiene un pacto o una tregua con quien manda el ejército, ni a las 14 [metrópolis](generos.md) (regla 640): ahí la orden se niega, y el ejército que ya iba en camino se vuelve.

## El cerco

Para acampar hacen falta 30 soldados. Para cerrar el cerco, el mayor de tres números (regla 551): 30, un soldado cada 3 vecinos (cada 2 en una ciudad) o una vez y media los que hay adentro. Un cañón cuenta por 6. Los campamentos con pacto suman. La muralla de adobe, que es la [obra mayor](obras-mayores.md) de la zanja, pide del 20 al 60 % más, un nivel menos por cada brecha, y deja de contar cuando no le queda ninguno.

|                        | Cerco abierto                             | Cerco cerrado                                                |
| ---------------------- | ----------------------------------------- | ------------------------------------------------------------ |
| Las obras del campo    | Rinden menos, en proporción a lo cubierto | No dan nada                                                  |
| Carretas               | Pasan                                     | Las del dueño van a otro pueblo suyo. Las de otro se pierden |
| Tropa que va al pueblo | Entra                                     | Pelea contra el campamento para entrar                       |
| Lealtad                | Baja hasta 0,5 por hora, y se frena en 30 | Baja 1 por hora, hasta 0                                     |
| Ofertas del mercado    | Siguen                                    | Se suspenden                                                 |
| Chasquis               | Pasan                                     | El que pide ayuda pasa la mitad de las veces                 |

- **El tasajo es comida.** El pueblo pasa hambre cuando no le queda ni alimento ni tasajo.
- **El oficio** del pueblo trabaja en proporción a lo que no está rodeado, y con el cerco cerrado para. Los negocios siguen.
- **El campamento junta** la mitad del alimento que pierde el campo, y nunca más de lo que come.
- **Las carretas del dueño** que vuelven y lo encuentran cerrado siguen con toda la carga a otro pueblo suyo sin cerco, primero al que las mandó. Si no tiene ninguno, las captura el campamento. En los dos casos le llega un parte con lo que llevaban. Al llegar al otro pueblo, lo que pasa el tope del galpón se pierde, como con cualquier carreta.
- **La tropa del dueño** que vuelve con carga y rompe el cerco entra con todo lo que traía.
- **La tropa de otro** que rompe el cerco y se queda a defender manda el botín a su propio pueblo, en carreta o con quienes llevan los animales. No pasa por el galpón del sitiado.
- **Las carretas de otro** que llegan a un pueblo cerrado quedan para el campamento: la comida a la comida, y el resto, con los animales y los [géneros](generos.md), al botín.
- **El chasqui atrapado** le muestra al que sitia lo que llevaba, y hay que esperar una hora para mandar otro. Vale para un pedido de ayuda, una denuncia o la propuesta de un pacto: lo que llevaba se pierde, y las dos partes se enteran.
- **El sorteo del chasqui se puede fijar solo en las pruebas,** con `DOMINIOS_CHASQUI` en `pasa` o `cae`. No hace nada sin `DOMINIOS_SUERTE`. Ninguna de las dos va a producción, y una prueba mira que no estén en la configuración.
- **A un amigo se le pide ayuda** una vez cada 3 horas. Mientras dure el sitio, quien recibió el pedido puede mandar tropa a defender el pueblo aunque no tenga pacto ni sea de la misma facción. Cuando el sitio termina, esa tropa se vuelve sola.
- **El tributo** que cobra el dueño no entra a un pueblo cerrado. Va a otro suyo y, si no tiene, se queda con quien paga.
- **El cerco queda abierto** solo cuando pelean entre ellos los que sitian. Una salida del pueblo o alguien que llega de afuera no lo abren hasta que ganan.
- **Cada orden del juego** dice en la lista `ORDERS` de `asedio.ts` si se puede dar con el cerco cerrado. Una prueba falla si aparece una que no está.

### Cuánto aguanta

Depende de la lealtad con la que empezó el sitio y de lo que haya adentro. Son horas con el cerco cerrado desde el principio, hasta que se subleva. Después hay 24 más para recuperarlo.

| Lealtad al empezar             | 100 | 80  | 60  | 30  |
| ------------------------------ | --- | --- | --- | --- |
| Sin comida: el mínimo          | 80  | 64  | 48  | 24  |
| Con comida                     | 100 | 80  | 60  | 30  |
| Con comida y un vicio          | 111 | 89  | 67  | 33  |
| Con comida y tres vicios       | 143 | 114 | 86  | 43  |
| Con comida y tropa de un amigo | 133 | 107 | 80  | 40  |
| Con las tres cosas             | 190 | 152 | 114 | 57  |

**El mínimo no lo acorta nada.** La lealtad nunca baja más rápido que 1,25 puntos por hora desde que empezó el sitio, pase lo que pase. Un pueblo tomado hace menos de 3 días aguanta 48 horas aunque tenga menos lealtad. Una ciudad arranca en 80, y si tiene puerto (regla 563) aguanta 96 como mínimo. Si el sitio se levanta, el próximo empieza la cuenta de nuevo. La iglesia suma de 4 a 12 de lealtad, así que el sitio arranca de más arriba.

**Cuánta gente vive en el pueblo y la muralla no cambian las horas.** Solo cambian cuántos soldados hacen falta para cerrar el cerco.

Además de llegar a 0, hace falta que el cerco lleve 12 horas cerrado, seguidas o no. O que hayan vencido a los defensores en un asalto y el sitio haya empezado hace 12 horas. Un pueblo que ya estaba en 0 tampoco cae antes.

Con tropa prestada adentro la lealtad cae un 25 % más lento, con cada vicio que no falta (tabaco, aguardiente, yerba o coca) un 10 % más lento, hasta tres, y sin comida, el doble de rápido. Por debajo de 25 se va el 4 % de los soldados por hora.

Los vicios no cuentan dos veces: durante el sitio la lealtad va a donde la lleva el cerco, y las causas de siempre, también la de los vicios, no la mueven. Solo frenan la caída.

### Adentro

Los negocios, los edificios y el Cabildo siguen. El Cabildo no ofrece familias nuevas. Los sueldos y la leña se siguen gastando. Los envíos programados hacia el pueblo se frenan y no le tocan malones. Con el cerco abierto, los malones y los ataques de otros siguen como siempre. Con dos cañones o más afuera, la zanja pierde un nivel cada 24 horas. Si tiene muralla de adobe, primero se abren brechas en ella, una cada 24 horas, y la zanja baja recién cuando la muralla no cuenta más. Las brechas no se cierran hasta que se levanta el sitio.

El dueño deja dicho qué hace su guarnición cuando no está (aguantar, o salir si los de afuera son menos) y qué hace la tropa suya que vuelve (pelear para entrar o ir a otro pueblo).

### Afuera

El campamento come primero su alimento y después el tasajo, el que llevó y el que capturó. El tasajo que sobra vuelve como tasajo. También come de lo que le manden su dueño o quienes tienen pacto con él. Lo que manda otro cuenta en el tope diario de la [ayuda](auxilio.md), igual que lo que quien sitia ya pidió y todavía espera. Esa comida llega solo al campamento al que se la mandaron: si ya no está o el pacto terminó en el camino, las carretas vuelven con todo. Cuenta solo lo que llega: lo que vuelve, lo que capturan y lo que se queda en un peaje dejan lugar en el tope de ese día. Sin comida se va el 10 % por hora. Se cansa: 2 % menos de fuerza cada 12 horas, hasta 20 %, y la mitad si no faltan vicios en su pueblo o si los capturó. La coca capturada cuenta solo donde le contaría a un pueblo.

Puede asaltar cuando quiera, con todas las defensas del pueblo de siempre. Si los vence, la lealtad baja 25, sin pasar del mínimo de horas: cuanto más tarde, más adelanta la caída. Un pueblo de 60 con comida, vencido a las 40 horas, cae a las 50 y no a las 60; vencido a las 12, a las 57. Si pierde, los que quedan vuelven al campamento. Las armas de los caídos se recuperan en un asalto, y no en las peleas a campo abierto. Un asalto o una salida se anuncian y esperan a que alguien los dirija: hasta que empiezan, la tropa sigue en su lugar y pelea ahí si llega alguien. Cada campamento tiene una pelea por vez, y cada lado, una sola en espera. Lo que se anuncia después de que se cumplió el plazo de una sublevación no lo posterga. A una ciudad no la asalta la caballería sola.

Si el sitiado o un tercero vencen al campamento, el sitio termina y la lealtad sube 10.

**Atacar el cerco es atacar a los que acampan.** No se puede si hay un pacto o una tregua con alguno, o si son de la misma coalición. Con pacto se puede traicionar, igual que con cualquier ataque. Quien tenía la protección de bienvenida la pierde, salvo que el pueblo sea suyo. Si el pacto llega con la tropa en camino, se vuelve sin pelear.

## Varios ejércitos

Solo sitian juntos quienes tienen un pacto. Quien manda la tropa deja dicho qué hace si encuentra a otro: proponerle un pacto y volverse si no quiere, proponerlo y pelear si no quiere, o pelear directamente. Espera hasta 2 horas.

Lo que arreglen entre ellos es de palabra. El juego solo hace cumplir quién entra.

### Reforzar el campamento de un pactado

En vez de armar el suyo, quien tiene un pacto con el que sitia puede mandarle tropa (`hace: "reforzar"`). Es como la tropa prestada a un pueblo:

- Sigue siendo de quien la mandó. La hace volver cuando quiere, y vuelve sola si el pacto termina o si ese campamento se va.
- No hace falta mandar 30. No van el caudillo, los cañones, los caballos ni los auxiliares. Si un ejército que salió a otra cosa llega con ellos, vuelve entero.
- Come de la comida del campamento, y con hambre se va igual que los demás. Lo que llevó para el viaje queda para la vuelta.
- Cuenta para cerrar el cerco, para no deshacerse por pocos y en todas las peleas, también en los asaltos. Cada uno tiene sus caídos, y sus heridos van a su pueblo.
- No decide nada: no asalta, no negocia y no entra en el reparto. El pueblo es del dueño del campamento, que tiene que poner la guarnición con soldados propios.
- Si después manda a sitiar por su cuenta y entre todos llegan a 30, pasa a tener su campamento.

## Negociar

Cada lado puede hacer una oferta cada 3 horas: una parte de la producción (hasta la mitad), un pago de una vez, o las dos cosas, por hasta 14 días. El que sitia también puede empezar, intimando la rendición. Una oferta vale 6 horas, y quien la hizo la puede retirar antes. Quien contesta dice cuál vio: si en el medio llegó otra, no se acepta nada y hay que mirar la nueva.

La oferta llega en el momento, porque el campamento está en la puerta del pueblo. Si el otro acepta, su campamento se va, la parte se descuenta sola cada hora con las mismas cuentas del [tributo](pactos.md) y ninguno puede atacar al otro mientras dure, ni mandarle comida a los que lo sitian.

- **Si hay otros acampados, se quedan** y el sitio sigue. Se avisa antes de aceptar y en el parte.
- **Si los mismos dos tenían otro sitio,** termina también. Un acuerdo nuevo no acorta uno más largo.
- **El pago de una vez tiene tope:** lo que carga esa tropa, y nunca más que lo que los pueblos de quien cobra producen en 24 horas (la regla 537, la misma de los tributos). Puede pagar con lo que guarda el depósito real: es su elección.
- **Entre las mismas dos cuentas** hay un pago cada 7 días, en cualquiera de los dos sentidos. Quien tiene la protección de bienvenida no paga.
- **Son recursos.** Ni el pago ni la parte incluyen géneros.
- **Nadie da más de la mitad** de su producción entre todos sus tributos, sean de un pacto o de una rendición.

### Lo que termina un sitio sin pelea

Además de un trato: un pacto o una tregua entre los dos, menos de 30 soldados afuera, el final de la guerra, que uno de los dos borre la cuenta, o que al sitiado lo suspenda el equipo. La tropa vuelve con lo que tenía.

## Cuando se subleva

Con la lealtad en 0 el pueblo deja de obedecer por 24 horas. Sus soldados y el caudillo salen hacia otro pueblo del dueño. Si era el último, esperan afuera, y es su última oportunidad. La tropa prestada vuelve a su casa, y también la que llega después a defenderlo.

- **Si vencen al campamento** o se va, el pueblo vuelve a su dueño con lealtad 30.
- **Si no,** entra el que sitia. Hace falta un obsequio (4 horas de la producción del pueblo, que tiene que salir entero de un solo pueblo suyo) y una guarnición (un soldado cada 6 vecinos, nunca menos de 15).
- **Si sitian varios,** tienen 12 horas más para que uno ceda o para pelear.
- **Si nadie puede entrar,** queda libre: en gris, defendido por sus vecinos con lanza (uno cada 8, entre 10 y 60). Cualquiera lo puede saquear peleando contra ellos, o tomarlo sin pelea con el obsequio y la guarnición, y recibe a toda la gente que quedó. A los 14 días es una ruina.

### Qué pasa de una mano a la otra

| Queda en el pueblo                                                                                                                  | Se pierde                                                                   | Se va con el que perdió                |
| ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------- |
| Edificios, obras mayores, la capilla con su iglesia, negocios, afueras, lo que hay en el galpón, también los géneros, y los cañones | Obras a medio hacer, mejoras de la herrería, heridos y la mitad de la gente | Los soldados, el caudillo y su partida |

El tributo que alguien le pagaba al que perdió para que protegiera ese pueblo termina, también si el pueblo queda libre.

Lo que llevaba la tropa que entra, también los animales y el botín, se vuelve con los que se vuelven. Si se quedan todos, queda en el pueblo.

El pueblo tomado arranca con lealtad 30 y rinde como un pueblo de más, igual que uno fundado. Sin su guarnición pierde 20 de lealtad. Tomarlo no pide comandancia, pero después cuenta para el límite de fundar.

## Quedar afuera

Quien pierde su último pueblo queda afuera, aunque gobierne una ciudad. Sus sitios se levantan, su tropa se desarma, sus pactos y tributos terminan, sus puestos quedan vacíos y sus ciudades vuelven a su milicia. Los puntos que dio a su facción quedan.

Con la misma cuenta puede fundar de nuevo: elige facción, tiene la protección de bienvenida y arranca a 30 leguas o más de donde estaba y de quien lo sacó.

## La capital

Es el pueblo que rinde entero, y ahí se reúne el Cabildo. Al principio es el primero. Si se pierde, pasa a serlo el más viejo que quede. Se puede mudar una vez cada 7 días al pueblo donde está el caudillo, si ya echó raíces y ninguno de los dos está sitiado. Hasta que se abren los sitios, el botón no aparece.

## Las ciudades históricas

Siguen estas mismas reglas. Son más difíciles: lealtad de base 80, un soldado cada 2 vecinos, milicia que no deserta y no se asaltan solo con caballería. Los soldados prestados cuentan. Se vuelve a mirar cuando empieza el asalto: si para entonces quedó solo caballería, no hay asalto, siguen acampados y los dos lados se enteran. Las 8 con puerto aguantan la mitad más.

La lista `PORTS` de `reglas/sitio.blood` es la única de puertos (regla 563). Marca con 2 los tres por donde llegan los efectos de ultramar, que son metrópolis, y con 1 los otros ocho. Un puerto de ultramar está «bloqueado» cuando el capítulo de la temporada lo dice, y entonces las armas salen más caras: ver [generos.md](generos.md). Ningún sitio lo bloquea, porque las metrópolis no se sitian.

Una ciudad sin dueño que se salvó de un sitio recupera 1 de lealtad por hora, hasta su base. Su milicia vuelve entera 12 horas después de la última pelea, y no mientras tenga el cerco cerrado. Si nadie la ataca, está completa. La ficha dice cuántos quedan y cuándo vuelven.

A quien toma una que nadie gobernaba se le suman voluntarios, como antes. No cuenta como pueblo de más para la lealtad de los otros.

## Avisos

En partes, y al celular si los tiene prendidos: cuando empieza un sitio, cuando se cierra el cerco, con la lealtad en 50 y en 25, cuando llega una oferta, en la sublevación y en la toma. A quien pierde un pueblo le suena siempre, también si queda libre o si era el último. A quien tiene pacto con el sitiado le llega el primero.

La visión del mapa nunca se comparte. Cada uno sabe esto de un sitio:

| Quién                                                 | Qué ve                                                                                                           |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| El dueño del pueblo                                   | La lealtad justa, la hora más temprana en que puede caer y cada campamento                                       |
| El que sitia                                          | Si la lealtad es alta, media o baja, y si el pueblo puede caer antes de un día, o aguanta por lo menos uno o dos |
| El que tiene pacto con el sitiado, o tropa adentro    | Que hay un sitio, quién sitia, cuántos son en total y si el cerco está cerrado                                   |
| El que tiene pacto con el que sitia, y cualquier otro | Lo que ve en su mapa, y nada más                                                                                 |

Los que sitian juntos se cuentan entre ellos. El sitiado sabe cuántos son, pero de qué tropa solo lo sabe si un mangrullo suyo los ve. Los demás ven en el mapa quién sitia, y cuántos son solo con un mangrullo.

Una orden que se niega tampoco cuenta lo que no se ve: contra un pueblo del que solo hay memoria, la respuesta es la misma esté sitiado o no.

## Salir al cruce

La tropa que va a un sitio es una columna como cualquier otra: se le puede salir al cruce, y si gana sigue a hacer lo que le mandaron. También a las carretas con comida para un campamento. Quien pierde un pueblo pierde la guardia de chasquis que tenía ahí, y quien entra la prende de nuevo si quiere. El pedido de ayuda lo puede detener el cerco al salir y, después, la guardia de cualquiera por donde pase.

## Los pasos con dueño

Un [paso](pasos.md) que tiene dueño vale para el sitio como para cualquier viaje: libre, se cruza; con peaje, se paga; cerrado, los refuerzos y la comida buscan otro camino o se vuelven enteros, y el campamento sigue donde estaba. El parte dice qué no llegó al sitio y por qué. Quien lo fuerza y gana sigue a sitiar. **El chasqui que pide ayuda y los que vuelven a casa pasan siempre,** así que cerrar un paso no deja a nadie sin poder volver.

## Cuando termina la guerra

Después de Caseros nadie ataca a nadie: no se empieza ningún sitio y los que había se levantan, también los de las ciudades sin dueño. La tropa vuelve con lo que llevaba.

## Lo que ya estaba en marcha

Nada de esto cambia hasta que se abren los sitios, tres días después de la fecha. Las obras, los entrenamientos, los viajes, los tratos y las batallas siguen igual. Un pueblo que ya existe no arranca sitiado ni con tropa de menos, y su capital es el primero que fundó. Las ciudades con dueño lo conservan, y su lealtad empieza en el valor que le toca cuando se abren los sitios. Un ejército que salió a atacar una ciudad antes de ese momento y llega después, la saquea.

## Cuidado con las cuentas propias

Un pueblo que va y viene entre las mismas dos personas aparece en el panel del equipo, en «Pueblos que van y vienen», aunque en el medio haya estado libre. También los que dan la vuelta entre tres, y los tratos de un sitio entre cuentas que parecen la misma. Nadie se sanciona solo.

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
- [servidor/tests/sitio-cuentas.test.mjs](../servidor/tests/sitio-cuentas.test.mjs): lo que comen, cobran y ocupan los soldados mientras pelean, y los refuerzos que llegan a un campamento en ese momento.
- [servidor/tests/sitio-bocas.test.mjs](../servidor/tests/sitio-bocas.test.mjs): la comida que se paga hasta el momento en que alguien llega, se va o cae, con la parte del campo que le toca a cada campamento.
- [servidor/tests/sitio-caminos.test.mjs](../servidor/tests/sitio-caminos.test.mjs): un sitio entero con un río en el medio, y con el paso libre, con peaje, cerrado y a la fuerza.
- [servidor/tests/sitio-cancelado.test.mjs](../servidor/tests/sitio-cancelado.test.mjs): las peleas que terminan sin ganador o en el medio de un cambio, y que cada soldado, también el prestado, vuelva una sola vez y a su dueño.
- [servidor/tests/sitio-cruce.test.mjs](../servidor/tests/sitio-cruce.test.mjs): la tropa que pelea en el camino, la guardia de un pueblo que cae y el fin de la temporada.
- [servidor/tests/sitio-tratos.test.mjs](../servidor/tests/sitio-tratos.test.mjs): pagos con tope, pactos, treguas, protección y lo que ve cada uno.
- [servidor/tests/sitio-firme.test.mjs](../servidor/tests/sitio-firme.test.mjs): las órdenes, las peleas en espera, el plazo, las metrópolis, los géneros y las obras mayores.
- [servidor/tests/sitio-ayuda.test.mjs](../servidor/tests/sitio-ayuda.test.mjs): a quién se le pide ayuda, los chasquis atrapados y cuántos se ven.
- [servidor/tests/sitio-plazos.test.mjs](../servidor/tests/sitio-plazos.test.mjs): las ofertas que vencen, las cuentas suspendidas, el tributo y el final de la guerra.
- [servidor/tests/sitio-adentro.test.mjs](../servidor/tests/sitio-adentro.test.mjs): sueldos, leña, negocios, Cabildo, vetas y malones.
- [servidor/tests/sitio-detalles.test.mjs](../servidor/tests/sitio-detalles.test.mjs): el caudillo herido, las ciudades, lo que lleva la tropa, los asaltos y la capital.
- [servidor/tests/sitio-comida.test.mjs](../servidor/tests/sitio-comida.test.mjs): el alimento y el tasajo de la tropa, del campamento y del pueblo.
- [servidor/tests/sitio-refuerzo.test.mjs](../servidor/tests/sitio-refuerzo.test.mjs): la tropa que refuerza el campamento de un pactado.
- [servidor/tests/sitio-prestados.test.mjs](../servidor/tests/sitio-prestados.test.mjs): el caudillo que no se presta, el asalto que se queda sin infantería, la ayuda que llega tarde y la carga que entra.
- [servidor/tests/sitio-cupo.test.mjs](../servidor/tests/sitio-cupo.test.mjs): la comida para un campamento y el tope diario de la ayuda.
- [servidor/tests/ciudad-suelta.test.mjs](../servidor/tests/ciudad-suelta.test.mjs): la milicia de una ciudad sin dueño.
- [servidor/tests/sitio-muralla.test.mjs](../servidor/tests/sitio-muralla.test.mjs): los cañones contra la muralla, la zanja y las brechas que esperan a que se vayan.
- [juego/tests/sitio.test.js](../juego/tests/sitio.test.js): las pantallas.
