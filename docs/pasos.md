# Quién tiene un paso

Las reglas están en `reglas/pasos.blood` (610 a 616) y en `reglas/caminos.blood`. En el servidor, en `servidor/src/pasos.ts`, `servidor/src/peaje.ts` y las funciones de puestos de `servidor/src/mundo.ts`. La página del jugador es [pasos](cartilla/pasos.md). El mapa y las rutas están en [caminos.md](caminos.md).

## A quién para

**En un paso, solo a quien lo cruza.** Se mira qué escalón de la ruta pasa el río o la cordillera, y si ese escalón toca el paso. Quien viene de la misma orilla entra y sale de un pueblo o de una ciudad pegados al paso como si no hubiera nadie, sea tropa, carretas, víveres o lo que sea (`reached` en `pasos.ts`). Antes se paraba a todo el que entraba en el cuadrado de 2 leguas: con una guardia de 4 quedaban sin entrada 54 de los 831 pueblos, 5 ciudades y 1.732 celdas donde se puede fundar.

**Los puentes sobre arroyos y el Cruce del Plata** no tienen alrededor un río que frene. Ahí cruza quien pisa la celda del puente, y quien no quiere pagar pasa por al lado (regla 615).

Un puesto que no está sobre un paso, aunque lo tenga al lado, para a todo el que entra en su cuadrado, como siempre.

Para buscar camino, un paso cerrado que se conoce no cerca las celdas de alrededor: encarece solo los escalones que lo cruzan (`held` en `caminos.blood`). Si alguien pide «Pasar por» ese paso, no lo esquiva.

## Tenerlo

Un paso sin dueño está abierto y es gratis. Lo tiene el primero que llega, de una de estas maneras:

| Cómo               | Soldados | Cuesta                                 | Come                      | Cuenta como puesto |
| ------------------ | -------- | -------------------------------------- | ------------------------- | ------------------ |
| Puesto de avanzada | 8 a 45   | 500 de madera, 100 de oro y 350 piedra | Lo que lleva y le mandan  | Sí                 |
| Guardia            | 4 a 45   | Nada                                   | Lo que lleva, hasta 3.000 | Sí                 |
| Guardia de al lado | 4 a 45   | Nada                                   | Del galpón de su pueblo   | No                 |

- **La guardia** es un puesto de clase 4. Si el pueblo no toca el paso, pide **comandancia 4 y mercado**, y estar a 45 leguas o menos. El mercado es porque la comida sale en carretas. No se le puede mandar más comida. Cuando se le acaba, vuelve a su pueblo y no queda nada en el paso.
- **La de al lado** sale de un pueblo que toca el paso. No pide comandancia ni mercado, sale con comida para un día y cada vez que se le termina toma otro día del galpón. Si el galpón no alcanza, se vuelve.
- **El límite es el de los puestos:** uno cada 4 niveles de comandancia, sumando guardias y puestos. Las de al lado no suman, porque ya las limita tener un pueblo ahí.
- **Con un mangrullo encima del paso no se puede apostar.** Dos no entran en la misma celda. El juego rechaza la orden y dice de quién es: si es tuyo, hay que desarmarlo; si es de otro, atacarlo. Antes la tropa iba y volvía con un parte que no era cierto.
- Un puesto de avanzada ahora también se puede levantar sobre un paso, aunque no haya camino. Conserva sus distancias a pueblos, ciudades y otros puestos. La guardia no las tiene.

## Sacárselo a otro

Una guardia que llega a un paso que ya tiene alguien, a 2 leguas o menos, pelea con quien lo tiene y, si gana, se queda. Si tienen un pacto o están juntos en la Coalición, o si es de su facción y todavía no pasaron las 72 horas de la revisión, no pelea y vuelve. Lo mismo vale para un puesto vacío de alguien a quien no se puede atacar: nadie se lo saca. El que lo tiene recibe el mismo aviso que con un ataque y puede dirigir la defensa.

**La protección de los recién llegados cubre los pueblos, no la guardia de un paso.** A la de un protegido se la puede forzar y sacar como a cualquiera, esté sobre el paso o al lado. La pelea no le saca nada más a nadie ni da respeto, y el protegido sigue protegido en sus pueblos. Al revés, el protegido que manda una guardia a un paso que sabe ocupado pierde la protección al salir, como en cualquier ataque. Si no sabía que había alguien, la pierde al llegar.

**Un puesto que tiene el paso desde al lado** vale igual que uno de encima: recibe el aviso, puede elegir cómo defenderse y la batalla es en el terreno del paso. Quien va a sacárselo no es frenado por ese mismo puesto.

La guardia sale con las armas y la ropa de la herrería de su pueblo, como cualquier tropa que puede pelear.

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
- Quien vuelve a su casa y los chasquis. **También las carretas que vuelven**, lleven lo que lleven: las que no pudieron entregar, las que compraron en una ciudad y las que se hicieron volver. Antes, desde un paso cerrado, se las paraba.
- Las carretas vacías. Antes, un puesto cerrado las paraba.
- **Una carga sin pueblo al que volver:** la de una casa de comercio que cerró, lo cobrado en un puesto que ya se levantó, o la que salió de un pueblo que se perdió. Antes se daba por perdida. Ahora pasa gratis y llega.

### El trato de salida

Lo que pide cada puesto de la ruta se anota cuando la tropa o las carretas salen (`agreed`). **Si el dueño lo endurece después, vale lo anotado. Si lo afloja, vale lo nuevo.** Si en el camino toman otra ruta, se anotan los puestos que se suman. Un puesto que se levantó después de la salida no tiene trato anotado: pide lo que diga.

**Un cruce ya hecho no se cobra nunca después.** A quien la guardia ya dejó pasar no se le pide nada más en ese viaje, aunque cambien las reglas, termine un pacto o vuelva una cuenta suspendida. Quien cruzó mientras la guardia estaba peleando tampoco paga cuando vuelve.

**Las carretas que un sitio desvía a otro pueblo pagan como cualquiera,** salvo en los pasos que ya pagaron en ese viaje. Si el pueblo adonde siguen es el mismo del que salieron, están volviendo y cruzan gratis. Si todo está cerrado y no hay otro camino, llegan igual: esa carga nunca se pierde.

**Quien va a encontrarse con alguien justo en la celda del puesto también lo cruza.** Una carreta de víveres, una tropa que sale al cruce o una que persigue un malón pagan como cualquiera, y si está cerrado se vuelven sin entregar ni pelear. Solo no se le cobra a quien va al puesto mismo: a atacarlo, a tomarlo o a llevarle gente o comida.

### Cuánto puede dejarle una cuenta a otra

Un peaje también pasa recursos de una cuenta a otra. Por eso cuenta dentro del tope de ayuda que ya existía: 6 horas de lo que producen los pueblos del que cobra, y 1.500 como mínimo, cada 24 horas.

- Se cuenta entre **las dos cuentas**: lo que una le dejó a la otra en peajes más lo que le mandó de ayuda. Así un dueño con mucho tránsito sigue cobrándoles a todos los demás, y cobrar no le saca lugar para pedir ayuda.
- El último peaje cobra justo lo que entra, hasta la última bolsa. Pasado el tope, **ese pagador cruza gratis** hasta que pasen las 24 horas. En la lista del puesto dice «hoy ya te dejó todo lo que puede en un día».
- Tampoco puede mandarle más ayuda que lo que falta para ese tope.
- La comida que se manda al campamento de un amigo en un [sitio](sitio.md) cuenta igual. Lo que no llega deja lugar otra vez, una sola vez por viaje y solo a quien lo mandó.
- **La ayuda mandada antes de la fecha no cuenta para esto:** ni hace cruzar gratis ni saca lugar. Solo cuenta la que sale desde ese momento.
- El equipo lo lee en el panel, en «Peajes que llegan al tope»: quién, a quién, cuánto y qué días, durante 30 días. Se anota apenas se llega al tope, sea con un peaje o con una ayuda y aunque no se cruce más, una vez por día para cada dos personas. Si después hacen volver la ayuda, queda anotado igual. Lo de más de 30 días se borra. Nadie se sanciona solo.

Está en `servidor/src/cobros.ts`.

### Cuentas suspendidas y cambios de facción

- **Mientras una cuenta está suspendida, sus guardias no cierran ni cobran.** Cuando vuelve, sus reglas siguen como las dejó. Quien salió durante la suspensión cruza gratis en ese viaje, aunque la cuenta vuelva antes de que llegue: es el trato de salida, y vale como cualquier otro. Quien ya venía en camino cruza gratis si pasa mientras dura.
- **Quien cambia de facción** abre el paso a la nueva. Antes, el puesto seguía tratando como propia a la facción de cuando se guardaron las reglas.

**Los pasos de las metrópolis nunca se cierran.** Son los que están a 10 celdas o menos de una de 14 ciudades. Tampoco puede cerrar un puesto que los alcance desde al lado. Sí se puede cobrar. Uno que ya estaba cerrado ahí pasa a cobrar el máximo.

**La fonda de un pueblo pegado a un paso** tiene más gente: suma 0,35, igual que un camino, sin pasar de 1 (regla 616). En medio de la nada, la fonda pasa de la quinta parte de lo que puede dar a algo más de la mitad.

Un paso cerrado para quien no tiene trato se ve en el mapa con un cartel: «Cerrado por» y el nombre. Lo ve cualquiera que esté viendo ese lugar, también a quien sí dejan pasar. Si lo dejó de ver, queda el recuerdo con su fecha.

## Antes de la fecha de la revisión

Nada de esto existe hasta `DOMINIOS_REVISION`. Se publica antes y el juego sigue como en `main`:

- Los ríos se cruzan por cualquier lado y las rutas y los tiempos son los mismos. En `travel`, quien viaja es `ANYWHERE`. Comparadas 1.500 rutas al azar con el motor de `main`, ninguna cambia.
- No hay rezagados, ni rutas para elegir, ni aviso de «demora» en los envíos.
- Mandar una guardia se rechaza, y un puesto va solo sobre un camino.
- Un puesto cerrado al lado de una metrópolis sigue cerrado, y las carretas vacías lo rodean como cualquiera.
- Un temporal cuenta los 14 vados viejos.
- Las carretas que vuelven y las cargas sin pueblo pagan, no hay trato de salida ni tope de peajes, y la fonda no cuenta los pasos.
- El panel de un puesto dice lo de siempre: se puede cerrar también al lado de una metrópolis, uno ajeno solo se ataca, y no habla de topes, de pasos ni de quién lo cerró.
- Dos ataques que esperan frente al mismo campamento se llevan cada uno el botín entero.

El parte que cuenta por dónde van los envíos sale una sola vez, cuando empieza la revisión.

- Los 8 campamentos de bandoleros que están sobre un paso siguen ahí, se puede fundar o empezar encima de uno, y los malones y los contrabandistas salen de donde salían.
- El mapa y el buscador muestran las 71 paradas de siempre, con sus nombres. Un paso nuevo es una celda como cualquiera, y ningún puesto lleva el cartel de quién lo cerró. Lo que mira la fecha para eso está en `juego/src/lugares.js`.

Celda por celda, los campamentos, los lugares para fundar, las vetas y los escondites dan lo mismo que con las reglas de `main`.

**Tampoco se guarda nada nuevo.** Apenas la revisión tiene fecha, aunque todavía no haya llegado, se empiezan a anotar tres datos que nadie ve: quién mandó cada ayuda, qué carretas están volviendo y cuándo salió quien se abre paso peleando. Sirven para quien esté en camino ese día. Desde entonces, si dos personas mandaron la misma cantidad en el mismo momento y una hace volver sus carretas, se borra la suya y no la de la otra.

### Lo que ya está sobre un paso ese día

- **Un campamento de bandoleros** no está más: no se lo puede atacar de nuevo, y el paso se puede tomar. Las vetas del lugar no cambian.
- **Quien ya había salido a atacarlo** lo encuentra, pelea y se lleva su botín. Una batalla que empezó o que espera sigue hasta el final. Si en el medio llegó una guardia, no se pelea con ella, estén o no los bandoleros: la tropa vuelve entera con el parte de que no había nadie. Tomar otro camino o abrirse paso no cambia nada. Mandarla a otro lado después de la fecha, sí.
- **Un campamento se saquea una sola vez**, también en el resto del mapa. Desde la fecha se pelea de a una batalla por campamento, y cuando alguien gana, los demás que esperaban vuelven enteros. Si ya había dos batallas empezadas, las dos terminan, pero lo que daba el campamento es para la primera que gana: recursos, caballos, rendidos, bandoleros que se suman y respeto.
- **Un pueblo** se queda, también si las familias salieron antes y llegan después. Mientras esté, nadie puede tomar ese paso, así que se cruza gratis.
- **Un puesto** se queda con su gente y sus víveres, y desde ese día tiene el paso.
- **Un malón en marcha** sigue: su lugar de salida no importa más. Los próximos salen de otro lado.
- **Unos contrabandistas que esperan** se quedan hasta que se les vence el trato.
- **Las misiones** no se mueven nunca.

## Lo que ya estaba

- Los puestos que había siguen iguales, con sus reglas. Los que están sobre un paso pasan a pelearse en el campo del río.
- Los pueblos pegados a un paso no lo tienen solos: tienen que mandar la guardia.
- Los viajes y los envíos programados no cambian. Un paso con dueño se comporta como un puesto: rodean, esperan, vuelven o pelean, según lo elegido.
