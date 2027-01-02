# La lealtad de cada pueblo

Cada pueblo de un caudillo tiene una lealtad de 0 a 100. Si lo cuidás, trabaja con ganas; si lo descuidás, rinde menos y sale menos gente a defenderlo. La capital no se pierde solo por esto; [los otros pueblos](#los-pueblos-que-no-son-la-capital), sí. Las reglas están en [reglas/lealtad.blood](../reglas/lealtad.blood), lo que recuerda el servidor en [servidor/src/lealtad.ts](../servidor/src/lealtad.ts) y lo que se lee en el juego en [juego/src/lealtad.js](../juego/src/lealtad.js). Cómo engancharle otra mecánica está en [lealtad-interfaz.md](lealtad-interfaz.md).

**Los números son una decisión del juego.** No salen de una fuente histórica.

**Empieza el día de la revisión**, la fecha de `DOMINIOS_REVISION`. Hasta entonces no corre, no se ve y no se guarda nada: los pueblos rinden, reciben gente y se defienden como siempre.

## Criterio

- Siempre se mueve de a poco, un punto por hora, hacia un valor: 60 más sus causas. Así ninguna cosa suelta cambia un pueblo de golpe.
- No tiene que castigar a quien hoy juega bien. Con comida y sueldos al día ya son 80.
- Cada causa se ve con su signo, para que se entienda qué hacer.
- Atendés un pueblo cuando hacés algo en él. Entrar a mirar no alcanza.
- Cada causa cuenta desde que empieza, nunca para las horas de antes.

## Las causas

| Causa                                                                    | Cambia                                      |
| ------------------------------------------------------------------------ | ------------------------------------------- |
| Hay comida, o entra más de la que se come                                | +10                                         |
| Hambre: no queda comida y se gasta más de la que entra                   | −30                                         |
| Cobran todos, la tropa y los peones                                      | +10                                         |
| Hay sueldos sin pagar                                                    | −20                                         |
| Falta leña                                                               | −5                                          |
| Capilla terminada                                                        | +5                                          |
| Esa capilla ya es una iglesia, por sus [obras mayores](obras-mayores.md) | De +4 a +12, además de lo anterior          |
| El caudillo vive ahí                                                     | +5, y +1 cada 10 de respeto                 |
| Un soldado propio cada 20 vecinos, en el pueblo                          | +5                                          |
| Tropa prestada por otro caudillo, en el pueblo                           | +5                                          |
| Rechazó un ataque serio en las últimas 24 horas, o un malón              | +5                                          |
| Perdió una defensa en las últimas 24 horas                               | −10                                         |
| Leva de muchachos, mientras no viene gente por ella                      | −10                                         |
| Sequía en la provincia                                                   | −5                                          |
| Es el segundo, tercero, cuarto o quinto pueblo de su caudillo, o más     | −10, −20, −30, −40                          |
| Nadie hace nada en él                                                    | −3 por cada 24 horas reales, hasta −30      |
| Cada vicio que no falta                                                  | +5, hasta +15. Ver [generos.md](generos.md) |
| Fue tomado y tiene menos de un soldado cada 6 vecinos                    | −20. Todavía no se puede tomar un pueblo    |

El orden de los pueblos es el de sus expediciones, y si empatan, el más viejo va primero. Las ciudades históricas no cuentan como pueblo de más. Su lealtad empieza cuando se abren los sitios, en el valor que les toca ese día, y las metrópolis no tienen.

**Un ataque es serio** si trajo por lo menos 10 soldados y por lo menos uno cada 10 vecinos del pueblo. Cuentan los auxiliares y no los cañones ni el caudillo. Así, un amigo de otra facción que manda un lancero por día no le regala nada a nadie. Los malones cuentan siempre. El saqueo resta con cualquier tamaño: si entraron con pocos, es que nadie cuidaba el pueblo.

**Atendés un pueblo cuando hacés algo en él:** gastar, empezar, mover o cambiar algo. Una obra, tropa, un envío, un trato, un chasqui, conchabar o despedir peones, abrir o cerrar un negocio, pausar una mina. Un asunto del Cabildo atiende al primer pueblo. No cuentan:

- Una orden que deja todo igual, como conchabar los mismos peones que ya había, pausar una mina que ya estaba en pausa o repetir el plan de cría.
- Una orden que no es de un pueblo, como elegir quién puede visitarte o cerrar la tranquera, aunque la hayas dado con ese pueblo abierto.
- Cambiarle el nombre, elegir si los vecinos salen con lanza o sacar una obra de la espera.
- Un envío programado que sale solo.

### Desde cuándo cuenta cada una

Una causa nueva no cambia las horas que ya pasaron. Para eso, todo lo que cambia una causa pone al día antes la cuenta del pueblo:

- **Lo que pasa por algo que hizo alguien:** el caudillo llega, sale, vuelve herido o escapa; gana o pierde respeto; llega o se va la tropa prestada; se funda, se deja o se pierde un pueblo; empieza o termina una sequía; cambia lo que piensa la Iglesia.
- **Lo que pasa solo:** la capilla se termina y el respeto se va apagando sin que nadie haga nada. Ahí la cuenta se parte en ese momento exacto, la mire quien la mire y cuando la mire.

## Qué hace

| Lealtad | Obras y negocios | Vecinos que salen con lanza | Gente que llega |
| ------- | ---------------- | --------------------------- | --------------- |
| 100     | +20 %            | Todos                       | Toda            |
| 80      | +10 %            | Todos                       | Toda            |
| 60      | Lo normal        | Todos                       | Toda            |
| 30      | −25 %            | La mitad                    | Toda            |
| 29      | −26 %            | Casi la mitad               | La mitad        |
| 0       | −50 %            | Ninguno                     | La mitad        |

- Por encima de 60, cada punto es medio por ciento más. Por debajo, baja en línea recta hasta la mitad.
- Multiplica lo que dan las obras del campo, con su carne, y lo que dejan los negocios. También lo que el saladero y la curtiembre alcanzan a comprar. No toca los impuestos, lo que come y cobra la gente, la leña, la cría ni lo que traen los campamentos.
- Los que nacen no cambian: la mitad es de los que llegan de afuera.

## Los pueblos que no son la capital

Tener muchos pueblos no costaba nada. En el [mundo de prueba](mundo-de-prueba.md), los diez que más juntan llegaban a 5,7 pueblos en una temporada de 24 días, y quien tenía tres o más producía un 68 % más cuidándolos y un 72 % más sin cuidarlos. Por eso, en cada pueblo que no es la capital:

- **Rinde según su lealtad.** La madera, el oro, la piedra, los cueros y los géneros de su tierra salen en esa proporción: con 60, el 60 %; con 100, lo normal (regla 511). Reemplaza a la tabla de arriba, no se suma.
- **El alimento, la carne y los negocios siguen la tabla de arriba.** Si también bajara el alimento, el hambre bajaría la lealtad y el pueblo se sublevaría por culpa del propio freno: se probó, y pasaba el doble de veces.
- **Se subleva solo** si pasa 48 horas seguidas con menos de 30 de lealtad y sin su guarnición, que es la misma del sitio: un soldado propio cada 6 vecinos, nunca menos de 15 (regla 560). No cuentan los prestados, los auxiliares ni los vecinos con lanza.

La capital y las ciudades históricas nunca cambian. La capital es el pueblo que rinde entero, y se puede [mudar](sitio.md).

### Las 48 horas

- Son horas reales, también en un mundo más rápido, como las de un sitio. Se miran cuando da la hora, igual que la lealtad, y salen de la misma cuenta: da lo mismo que alguien mire el pueblo o no.
- Si al dar la hora la lealtad llegó a 30 o está la guarnición, la cuenta se borra. La próxima empieza de cero.
- Con un sitio encima no corre: el sitio ya dice qué pasa con el pueblo. Tampoco mientras el equipo tiene apartado al caudillo, ni cuando ya terminó la guerra de la temporada.
- Empieza a contar cuando se abren los sitios, 72 horas después de la revisión. Hasta ahí nadie pierde un pueblo.
- Si se cumple en medio de una batalla en el pueblo, espera a que termine.

Al cumplirse queda como cualquier pueblo al que nadie entró después de sublevarse: [libre](sitio.md), sin dueño y defendido por sus vecinos. La tropa propia que había y el caudillo se van a otro pueblo suyo.

### Cómo se entera su dueño

- En el panel del pueblo: cuánto rinde de menos, cuánto falta para que se subleve, cuántos soldados hacen falta y cuántos hay.
- Un parte y un aviso al celular cada vez que empieza la cuenta, y otros si lo pierde.
- Al preparar una expedición, antes de fundar.

### Cuánto frena

De las formas que se probaron en temporadas de 24 días, es la que mejor midió:

|                                                       | Sin freno | Con freno     |
| ----------------------------------------------------- | --------- | ------------- |
| Pueblos de los diez que más juntan                    | 5,7       | 4,7           |
| Producción con dos pueblos cuidados, contra tener uno | +56 %     | +40 %         |
| Con tres o más, cuidados                              | +68 %     | +58 %         |
| Con tres o más, sin cuidar                            | +72 %     | +44 %         |
| Pueblos de más que se sublevan en la temporada        | 0         | 37,5 de 144,5 |

## Dónde se ve

- En el panel del pueblo y en el de la gente: el número, la palabra (baja, media o alta), el color, qué cambia, a dónde va y cuándo llega. Al desplegar, cada causa con su signo.
- Al tocar un recurso, un renglón aparte dice cuánto suma o resta.
- Quien visita un pueblo la trae exacta. Quien lo espía sin que lo descubran trae solo si es baja (menos de 30), media (30 a 59) o alta.

## Lo que ya estaba en marcha

El día de la revisión, el servidor cierra la cuenta de cada pueblo con las reglas de antes, hasta ese momento exacto, y lo hace arrancar directamente en el valor que le toca, sin subir ni bajar de a poco. Da igual cuándo se publicó el código o cuándo entre alguien a mirar. La desatención empieza a contarse ahí, así que nadie arranca castigado por haber faltado. Tampoco cuentan una leva, un saqueo ni una defensa de antes de ese día. Una sequía que siga ese día sí resta, mientras dure. Las obras, los entrenamientos, los viajes, los tratos y las batallas siguen igual y terminan a la misma hora.

Un pueblo recién fundado también arranca en el valor que le toca.

## Cuánto cuesta

No hay un reloj por pueblo. Una vez por hora del mundo, el servidor pone al día solo los pueblos que no son la capital de nadie y que ya pueden estar por debajo de 30. La lealtad se calcula hora por hora en la misma cuenta que la producción, cuando alguien mira el pueblo o le pasa algo, y da lo mismo mirarlo una vez o mil. El navegador hace las mismas cuentas con lo que le manda el servidor.

## Cómo se midió

Con una copia del mundo del 1 de enero de 2027, el servidor de verdad y solo totales. Activo es quien entró en las 48 horas anteriores.

| Pueblos                                 | Cuántos | Por debajo de 60 | Por debajo de 30 | Promedio | Rinden  |
| --------------------------------------- | ------- | ---------------- | ---------------- | -------- | ------- |
| De caudillos activos                    | 517     | 5 (1,0 %)        | 0                | 83       | +11,6 % |
| De activos, sin contar a los protegidos | 259     | 5 (1,9 %)        | 0                | 82       | +10,9 % |
| Todos                                   | 831     | 5 (0,6 %)        | 0                | 84       | +11,7 % |

- Los cinco son pueblos de más, de cuatro caudillos.
- A la mayoría le bajaba la sequía. Sin ella, el promedio sería unos 4 puntos más alto.
- **El mundo entero pasa a producir cerca de un 12 % más** que antes, porque casi todos están por encima de 60.
- El arranque de los 831 pueblos tardó 4 segundos en una máquina ocupada.
