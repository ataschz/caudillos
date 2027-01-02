# El temporal

Cada tanto llueve durante horas sobre una provincia entera. Los caminos se embarran, los ríos crecen y quien sale de un pueblo tarda más. El campo, en cambio, da más. Es la segunda parte del clima: la primera, la lluvia que solo se ve, está en [lluvia.md](lluvia.md).

Las reglas están en [reglas/lluvia.blood](../reglas/lluvia.blood), quién decide cuándo cae en [servidor/src/temporales.ts](../servidor/src/temporales.ts), y lo que ve el jugador en [juego/src/temporal.js](../juego/src/temporal.js).

## Criterio

- **El tiempo que se ve antes de mandar ya lo cuenta**, y al lado dice por qué.
- **Lo que ya salió no cambia**, y lo que vuelve tampoco. Si a una tropa que salió con barro le cambian el destino, sigue con el mismo barro: desviarla no es un atajo.
- Vale igual para todos los que salen de un pueblo o cruzan esa provincia: tropa, carretas, ayuda a un amigo y expediciones. Los malones no cambian.
- Hay un temporal por vez en todo el país, y nunca donde hay [sequía](sequias.md) ni donde está anunciada. Cae solo en provincias con algún pueblo de jugador. Nadie sabe cuándo ni dónde cae el próximo.
- Nada queda aislado: el viaje más frenado tarda un cuarto más.
- No se pierde nada guardado, no se rompen obras y no muere nadie por el clima.

## Los números

| Qué                                    | Cuánto                                          |
| -------------------------------------- | ----------------------------------------------- |
| Cuánto dura                            | 18 horas                                        |
| Entre el final de uno y el que sigue   | de 20 a 48 horas, al azar                       |
| Parte del tiempo con uno en algún lado | 35 %                                            |
| Por provincia, en 90 días              | Corrientes 5, Buenos Aires 3 o 4, Cuyo y Puna 0 |
| Carretas y expediciones                | hasta 20 % más                                  |
| Tropa a pie                            | hasta 10 % más                                  |
| A caballo                              | hasta 5 % más                                   |
| Con cañones                            | hasta 25 % más                                  |
| Chasquis                               | igual que siempre                               |
| Cada vado crecido                      | como 8 casillas más de barro, sin pasar el 25 % |
| Chacras y vaquerías                    | 10 % más de alimento                            |

En el mundo rápido las horas son la mitad.

Se cuenta un vado por cada río grande que el viaje cruza. Los ríos grandes se cruzan solo por un paso: ver [caminos.md](caminos.md).

Un ejército va al paso del más lento, así que cuenta el barro del más pesado. El porcentaje es solo sobre la parte del camino que está bajo el temporal: en un viaje largo se nota menos.

| Viaje que sale de la provincia | Carretas | A pie | A caballo | Con cañones |
| ------------------------------ | -------- | ----- | --------- | ----------- |
| 8 casillas                     | 20 %     | 10 %  | 5 %       | 25 %        |
| 20 casillas                    | 18 %     | 9 %   | 5 %       | 23 %        |
| 45 casillas                    | 8 %      | 4 %   | 2 %       | 10 %        |
| 90 casillas                    | 4 %      | 2 %   | 1 %       | 5 %         |

Es el viaje del medio de muchos al azar. En minutos son entre 1 y 3 para carretas y tropa a pie, y hasta 12 con cañones.

## Qué medimos

- **Defenderse y ayudar.** Si la ayuda llegaba antes que el ataque, sigue llegando casi siempre. En el caso más justo, con un ataque a 30 casillas y un amigo a 25, llegaba el 83 % de las veces y ahora el 79 %. Con el amigo a 12 y saliendo media hora tarde, sube de 60 a 66 %, porque el barro también frena al que ataca.
- **Provisiones.** La comida se calcula con la ida embarrada y la vuelta normal. De punta a punta del mapa, cien soldados a pie llevan 2.731 de alimento en vez de 2.720 y las mismas 39 mulas. Con cinco cañones, 4.037 en vez de 3.998 y una mula más. De 154 destinos medidos, 3 pasan de ir con lo puesto a necesitar comida.
- **Avisos de ataque.** Dicen la hora de llegada real, que ya cuenta el barro.

**Los números son una decisión del juego.** Las fuentes cuentan que el barro frenaba y qué quedaba parado, no cuánto.

## De dónde sale

- **Carretas en el pantano.** Juan Agustín García describe «las carretas y bueyes atollados» en los alrededores de Buenos Aires. Es de antes de 1810. Lo cita [La Nación](https://www.lanacion.com.ar/economia/campo/aventuras-e-incomodidades-de-los-viajes-en-carreta-nid16042022/).
- **Un ejército entre ríos crecidos.** La marcha de Belgrano al Paraguay, a fines de 1810, cruzó ríos anchos y pantanos en temporada de lluvias. Lo cuenta un historiador del Archivo de Corrientes en [Infobae](https://www.infobae.com/sociedad/2020/02/27/el-archivo-historico-de-corrientes-que-custodia-cartas-ineditas-de-manuel-belgrano/).
- **La época de cada zona** es la misma de la lluvia, con sus fuentes en [lluvia.md](lluvia.md).
- **Que el campo dé más** y que los chasquis no se atrasen son decisiones del juego, sin una fuente propia.
