# Pactos, tributo y pelear dentro de la facción

La facción es la causa y el pacto es la alianza. Un pacto es entre dos caudillos, de cualquier facción, y se puede romper cuando uno quiera: el juego no castiga, pero los demás se enteran de quién no cumple.

Las reglas están en [reglas/pactos.blood](../reglas/pactos.blood), lo que se guarda en [servidor/src/pactos.ts](../servidor/src/pactos.ts) y [servidor/src/tributo.ts](../servidor/src/tributo.ts), lo que pasa en el mundo en [servidor/src/embajada.ts](../servidor/src/embajada.ts) y las pantallas en [juego/src/pactos.js](../juego/src/pactos.js). Cómo lo usan las demás piezas está en [pactos-interfaz.md](pactos-interfaz.md).

**Los números son una decisión del juego.** No salen de ninguna fuente de la época.

## Cuándo empieza

La revisión arranca en la fecha de `DOMINIOS_REVISION` ([servidor/wrangler.jsonc](../servidor/wrangler.jsonc)). Vacía, el juego sigue como antes: no hay pactos y dentro de la facción no se pelea.

| Momento                     | Qué cambia                                                                                           |
| --------------------------- | ---------------------------------------------------------------------------------------------------- |
| La fecha                    | Se pueden firmar pactos y pedir protección                                                           |
| 72 horas después, regla 530 | La facción deja de ser un escudo: se ataca, se saquea, se espía y se le saca una ciudad a cualquiera |

Las horas de este documento son reales también en el mundo rápido, porque son el tiempo que alguien tarda en entrar a contestar. La protección de bienvenida sigue igual.

Antes de las 72 horas no se puede mandar un ataque a un compañero, tampoco a un pueblo que uno recuerda y ya no ve. Así nadie sale antes para llegar después.

## Qué queda por facción

| Sigue por facción                                     | Pasa a pacto                                   | Se libera a las 72 horas        |
| ----------------------------------------------------- | ---------------------------------------------- | ------------------------------- |
| Tierra de arranque                                    | Visitar por defecto                            | Atacar y saquear a un compañero |
| Charla y pedidos de ayuda en los grupos               | Aviso cuando al otro lo atacan                 | Espiarlo                        |
| Ofertas del mercado solo para la facción y su alcance | Prestar tropa y mandar ayuda a otra facción    | Sacarle una ciudad histórica    |
| Marcador, puntos y ventajas de las ciudades           | Peaje gratis por defecto, además de la facción | Pelearle un puesto o una veta   |
| Prestar tropa y mandar ayuda a un compañero           |                                                |                                 |
| Peaje gratis por defecto                              |                                                |                                 |

La Coalición contra el Restaurador es aparte: los que están adentro no se atacan, tengan pacto o no.

## El pacto

| Qué                                        | Cuánto                            | Regla  |
| ------------------------------------------ | --------------------------------- | ------ |
| Pactos a la vez                            | 12                                | 531, 0 |
| Plazo para contestar, desde que llega      | 48 horas                          | 531, 1 |
| Espera para insistir con quien dijo que no | 24 horas                          | 531, 2 |
| Propuestas propias sin contestar a la vez  | 5                                 | 531, 3 |
| Hasta dónde va un chasqui con la propuesta | 70 leguas, como cualquier chasqui | 59, 5  |

- **Se propone** con un chasqui libre, al pueblo conocido más cercano de ese caudillo. Hasta que llega, el otro no sabe nada. Si ahí ya no manda, la propuesta queda en nada. Si quien propuso llegó al tope de pactos, al otro se le dice solo que no se puede firmar en ese momento.
- **Se contesta** desde el parte, desde el panel o desde la ficha. Aceptar no necesita chasqui.
- **Mientras dura** ninguno puede dar contra el otro una orden hostil: atacar, saquear ni espiar. Otras piezas suman las suyas con `hostile`.
- **Cubre** todos los pueblos, ciudades, puestos, vetas y tropas de los dos, también un puesto sin nadie adentro. No cubre a los amigos: si A asalta un pueblo de C donde hay tropa prestada de B, pelean aunque A y B tengan pacto. El pacto no se rompe por eso.
- **Un ejército que ya iba** contra el otro cuando se firma se vuelve solo, también si esperaba en la puerta. Una batalla que ya empezó termina.
- **Los avisos** de ataque le llegan al otro al panel y al celular, a la vez que al atacado. Dicen quién, a qué lugar y a qué hora. No dicen cuántos ni por dónde vienen.
- **Los pedidos de ayuda** de alguien con quien hay pacto se ven en el panel, aunque no compartan grupo ni facción. La charla de los grupos no cambió: esa tarjeta la siguen leyendo los de la facción. La ayuda que llegó de otra facción figura ahí sin nombre, toda sumada: el nombre lo ven solo quien pidió y quien la dio.

## Cómo termina

**Avisando.** Un chasqui lleva la denuncia y el pacto termina cuando llega. Siempre se puede: si no hay chasqui libre va un vecino, y no hay límite de distancia. Hacerlo volver la cancela, y solo la de quien lo mandó. Si los dos denuncian, termina con la primera que llega. Hasta que llega no se puede atacar. Si quien denuncia no conoce ningún pueblo del otro, no sale nadie: el otro recibe el parte y el pacto termina en ese momento. Mandar un chasqui le mostraría dónde vive, y sin saberlo tampoco lo puede atacar.

**Traicionando.** Desde la ficha del lugar se elige «Romper el pacto y atacar». El pacto se rompe al dar la orden y el otro recibe el parte en ese momento, igual que hoy se avisa cualquier ataque a un jugador: cuando sale la tropa. Al desviar un ejército que ya estaba en camino, también al dar la orden. Si la orden no se puede cumplir, no se rompe nada.

En los dos casos la tropa prestada entre ellos vuelve a casa. Si está peleando, se va al terminar. Nadie ataca desde adentro. Lo mismo pasa sin pacto entre dos de la misma facción: cuando un ataque llega, vuelve la tropa que se habían prestado, en los dos sentidos.

Cada traición suma uno a la ficha del caudillo: «Rompió un pacto atacando». Lo ve todo el mundo y dura la temporada. No dice contra quién, porque delataría un pacto que era secreto.

## Secreto y espías

Un pacto lo ven solo los dos. Ni el mapa ni el marcador ni los errores del servidor dicen que existe. En el mapa, los pueblos de quien tiene un pacto conmigo llevan dos argollas que solo veo yo.

Un espía que no descubren ve cada pacto del dueño con una chance de la mitad (regla 536), cada uno por separado y en cada viaje. El parte avisa que puede haber otros. Las visitas no los cuentan. El tributo no lo ve nadie.

La visión del mapa nunca se comparte.

## Protección a cambio de tributo

Es un pacto con un tributo adentro y cuenta como uno de los 12. Lo ofrece quien propone.

| Qué                                     | Cuánto                                      | Regla  |
| --------------------------------------- | ------------------------------------------- | ------ |
| Cuánto se puede ofrecer                 | 10, 20 o 30 % de la producción              | 533    |
| Hasta dónde se buscan caudillos fuertes | 60 leguas desde un pueblo propio            | 532, 0 |
| Cuántos se muestran                     | 8, primero los de pueblo más grande         | 532, 1 |
| Lo más que pagan todos los tributos     | 50 % de la producción de quien paga         | 534    |
| Lo más que se recibe por día            | Lo que uno produce en 24 horas, entre todos | 537    |

- **Fuerte** quiere decir que tiene un pueblo más grande que el mayor de los propios. La lista sale de lo que uno ya conoce en el mapa y no muestra nada nuevo.
- **Se cobra** una vez por hora del mundo, de lo que se produjo en esa hora.
- **Sale solo de lo que sobra** después de comer y pagar sueldos (regla 535). Nunca deja a nadie sin comida ni con sueldos impagos por el tributo.
- **No se cobra con protección de bienvenida.** Se puede firmar antes, y el cobro arranca cuando termina la protección de quien paga. El panel y el parte lo dicen.
- **Hay un tope a lo que se recibe:** entre todos los tributos, lo mismo que producen los pueblos de quien cobra (regla 537). Se mide en cada cobro, así que en un día nunca pasa de lo que uno produce en 24 horas. Si no alcanza para todos, a cada uno se le cobra la misma proporción. Lo que pasa del tope se queda con quien paga. Así, juntar cuentas que pagan no rinde más que los pueblos propios.
- **Pasa de un galpón al otro** sin carretas ni viaje. Va al primer pueblo con lugar. Lo que no entra se queda con quien paga: no se pierde ni se crea nada.
- **Son los cinco recursos, no los [géneros](generos.md).** Los géneros son lo que a cada tierra le falta: el protector los consigue comerciando. Con el galpón sin tabaco o sin tejidos, además, quien paga perdería lealtad y pagaría más sueldos por el tributo.
- **Con varios tributos** a la vez, cada uno cobra de lo que dejó el anterior. Entre todos nunca se llevan más del 50 % de lo que produce quien paga, sean por lo que sean (regla 534): si suman más, todos bajan en la misma proporción.
- **Defender es de palabra.** El juego no obliga a nadie.
- **Termina** si otro caudillo le gana un asalto en un pueblo o una ciudad a quien paga. El pacto sigue, sin tributo. Perder un puesto o una veta no lo termina. Un malón o unos bandoleros no lo terminan.

## Cuentas propias

Un pacto con una cuenta propia es un atajo. En el panel del equipo, «Cuentas que comparten» muestra primero los grupos con un pacto adentro, entre quiénes es, qué parte paga y cuánto pagó hasta ahora.

Además hay una alerta automática. Cada noche el servidor busca pactos y tributos, también los de una rendición, entre cuentas que comparten equipo o red, en todos los mundos abiertos. Cada uno aparece arriba en «Juego limpio» y cuenta en su número, hasta que alguien del equipo toca «Ya lo miré». Lo decidido queda en el historial.

- **Es solo para el equipo.** Los jugadores no reciben ningún aviso, no suma puntaje a ningún caso y nadie se suspende por esto: puede ser un pacto entre hermanos.
- **No mira** las redes con demasiadas cuentas, que son un proveedor o una escuela, ni las cuentas exentas.
- **No se repite.** El mismo pacto no vuelve a avisar después de mirado. Uno nuevo entre los dos, o un tributo que se suma después, sí.
- **Se borra** a los 90 días de que termina, o con cualquiera de las dos cuentas.

Está en [lazos.ts](../servidor/src/lazos.ts), y sin las reglas del vigía no hace nada.

## Dónde se apartó del plan

- **Cuándo se entera el traicionado.** El plan decía «como de cualquier ataque» y hablaba de los mangrullos, pero en el juego todo ataque entre jugadores se avisa cuando sale la tropa, la vean o no. La traición sigue esa misma regla.

## Qué lo prueba

- [servidor/tests/revision.test.mjs](../servidor/tests/revision.test.mjs): la fecha, las primeras 72 horas y lo que se abre después.
- [servidor/tests/pactos.test.mjs](../servidor/tests/pactos.test.mjs): proponer, contestar, vencer, denunciar y traicionar.
- [servidor/tests/tributo.test.mjs](../servidor/tests/tributo.test.mjs): que no se cree ni se pierda nada, los espías y los topes.
- [servidor/tests/lazos.test.mjs](../servidor/tests/lazos.test.mjs): la alerta sobre cuentas que comparten.
- [juego/tests/pactos.test.js](../juego/tests/pactos.test.js): las pantallas.
