# Quién tiene un paso

Las reglas están en `reglas/pasos.blood` (610 a 614) y en `reglas/caminos.blood`. En el servidor, en `servidor/src/pasos.ts`, `servidor/src/peaje.ts` y las funciones de puestos de `servidor/src/mundo.ts`. La página del jugador es [pasos](cartilla/pasos.md). El mapa y las rutas están en [caminos.md](caminos.md).

## Tenerlo

Un paso sin dueño está abierto y es gratis. Lo tiene el primero que llega, de una de estas maneras:

| Cómo               | Soldados | Cuesta                                 | Come                      | Cuenta como puesto |
| ------------------ | -------- | -------------------------------------- | ------------------------- | ------------------ |
| Puesto de avanzada | 8 a 45   | 500 de madera, 100 de oro y 350 piedra | Lo que lleva y le mandan  | Sí                 |
| Guardia            | 4 a 45   | Nada                                   | Lo que lleva, hasta 3.000 | Sí                 |
| Guardia de al lado | 4 a 45   | Nada                                   | Del galpón de su pueblo   | No                 |

- **La guardia** es un puesto de clase 4. Pide comandancia 4, mercado y estar a 45 leguas o menos. No se le puede mandar más comida. Cuando se le acaba, vuelve a su pueblo y no queda nada en el paso.
- **La de al lado** sale de un pueblo que toca el paso. No pide comandancia ni mercado, sale con comida para un día y cada vez que se le termina toma otro día del galpón. Si el galpón no alcanza, se vuelve.
- **El límite es el de los puestos:** uno cada 4 niveles de comandancia, sumando guardias y puestos. Las de al lado no suman, porque ya las limita tener un pueblo ahí.
- Un puesto de avanzada ahora también se puede levantar sobre un paso, aunque no haya camino. Conserva sus distancias a pueblos, ciudades y otros puestos. La guardia no las tiene.

## Sacárselo a otro

Una guardia que llega a un paso que ya tiene alguien, a 2 leguas o menos, pelea con quien lo tiene y, si gana, se queda. Si tienen un pacto o están juntos en la Coalición, si el otro tiene la protección de los recién llegados, o si es de su facción y todavía no pasaron las 72 horas de la revisión, no pelea y vuelve. Lo mismo vale para un puesto vacío de alguien a quien no se puede atacar: nadie se lo saca. El que lo tiene recibe el mismo aviso que con un ataque y puede dirigir la defensa. Quien ataca con esa protección la pierde, como en cualquier ataque.

También sirve atacarlo como siempre: la guardia se va y la tropa vuelve a su pueblo. Y quien va de paso con la orden de pelear sigue viaje si gana.

### La batalla

Por un paso de río se pelea en el campo del río que ya existía, con la marca **640** en el suelo. La mitad de los que atacan empieza del otro lado, junto al puente, y la otra mitad bien atrás, sin cruzar. En un paso de montaña se pelea en el campo de siempre.

Medido con lugartenientes, 64 cruces de ejércitos distintos por renglón, 20 soldados de defensa:

| Ataca con  | Gana en el campo del río | Gana forzando el paso |
| ---------- | ------------------------ | --------------------- |
| Los mismos | 25 de 64                 | 11 de 64              |
| 25 % más   | 45 de 64                 | 36 de 64              |
| 50 % más   | 60 de 64                 | 51 de 64              |
| El doble   | 63 de 64                 | 61 de 64              |

Con 30 y 60 soldados da parecido. Cuando nadie dirige, el ataque vale 10 % menos: así la cuenta rápida da lo mismo que la pelea (15, 37, 52 y 61 de 64).

Cada marca del suelo es un bit: se pregunta con `/640%2 == 1`, nunca con `>=`. La que sigue es 1280. El tope de `Game.restore` es 2560.

## Quién cruza

`feeFor` decide en este orden: trato con nombre propio, pacto, facción, los demás. Los topes son los de antes: 20 % de la carga, 4 de oro por soldado y dos peajes por viaje.

Los pactos salen de `embassy.pacts`, que consulta `feeOf` en `mundo.ts`. **Quien tiene un pacto con el dueño pasa gratis y aunque esté cerrado para los demás**, salvo que el dueño elija otra cosa en el renglón «Con pacto» o le ponga un trato con nombre propio. A quien tiene un pacto con vos no le podés mandar una guardia a sacarle un paso: `contested` la rechaza, salvo que elijas «Romper el pacto y atacar», y si el pacto se firma con la guardia en camino, se vuelve sin pelear.

Una carreta que lleva solo géneros cuenta como cargada: un paso cerrado la para, y donde se cobra paga en oro del pueblo de origen la parte que toca de lo que vale su carga, igual que los animales.

Siempre pasan, aunque esté cerrado:

- Los recién llegados con protección.
- Quien vuelve a su casa y los chasquis.
- Las carretas vacías. Antes, un puesto cerrado las paraba.

**Los pasos de las metrópolis nunca se cierran.** Son los que están a 10 celdas o menos de una de 14 ciudades. Tampoco puede cerrar un puesto que los alcance desde al lado. Sí se puede cobrar. Uno que ya estaba cerrado ahí pasa a cobrar el máximo.

Un paso cerrado para quien no tiene trato se ve en el mapa con un cartel: «Cerrado por» y el nombre. Lo ve cualquiera que esté viendo ese lugar, también a quien sí dejan pasar. Si lo dejó de ver, queda el recuerdo con su fecha.

## Lo que ya estaba

- Los puestos que había siguen iguales, con sus reglas. Los que están sobre un paso pasan a pelearse en el campo del río.
- Los pueblos pegados a un paso no lo tienen solos: tienen que mandar la guardia.
- Los viajes y los envíos programados no cambian. Un paso con dueño se comporta como un puesto: rodean, esperan, vuelven o pelean, según lo elegido.
