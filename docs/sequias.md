# La sequía

Cada tanto deja de llover dos días en una provincia entera. Las chacras rinden la mitad y las vaquerías dan menos carne. Se ve venir un día antes, y quien cava pozos salva casi toda la cosecha.

Las reglas están en [reglas/sequias.blood](../reglas/sequias.blood), quién la manda y cuándo en [servidor/src/sequias.ts](../servidor/src/sequias.ts), y la cuenta de este documento en [servidor/tools/sequias.js](../servidor/tools/sequias.js).

## Qué pasaba antes

Cada jugador sorteaba algo cada 16 a 32 horas, y una de cada cuatro veces era una sequía de 24 horas para toda su provincia. Donde jugaba mucha gente, siempre había alguien a quien le tocaba: las provincias más pobladas vivían secas. Es el issue 297.

## Cómo es desde la revisión

Vale desde la fecha de `DOMINIOS_REVISION`. Hasta ese día las sequías, los temporales y el sorteo de cada jugador siguen como antes.

- **La manda el cielo y no la suerte de nadie.** Se sortea para todo el país, como [el temporal](temporal.md). Una provincia con doscientos pueblos tiene las mismas que una con dos.
- Cae solo donde algún jugador tiene un pueblo. Gobernar la ciudad histórica de una provincia no alcanza. Con los temporales pasa lo mismo.
- **Pesan el clima y la estación** de [la lluvia](lluvia.md). En verano caen más seguido que en invierno, y a Mendoza o a Potosí les tocan un poco más que a Corrientes.
- **Se avisa 24 horas antes** a los que viven ahí, con un parte y una tarjeta en el pueblo. En el mapa la ve todo el mundo.
- **Los pozos se cavan desde el aviso** y sirven hasta que vuelve a llover. Antes de que empiece no cambian nada.
- Nunca hay temporal donde hay sequía, ni donde está anunciada.
- En la ciudad de una provincia con sequía la hambruna sigue siendo cuatro veces más probable. El aviso solo no cuenta.
- No toca los oficios de la tierra.

## Los números

| Qué                             | Cuánto                        | Regla  |
| ------------------------------- | ----------------------------- | ------ |
| Cuánto dura                     | 48 horas                      | 520, 0 |
| Con cuánto se avisa             | 24 horas                      | 520, 1 |
| Descanso de una provincia       | 8 días como mínimo            | 520, 2 |
| En cuántas provincias a la vez  | 3                             | 521, 0 |
| Por provincia, en una temporada | 4 o 5, nunca más de 5         | 521, 1 |
| Chacras y vaquerías             | la mitad, o el 85 % con pozos | 37     |
| Cuánto cuestan los pozos        | según el nivel de la chacra   | 38     |

En un mundo rápido las horas y los días se acortan igual que todo lo demás.

## Cómo se sortea

Cada 4 a 8 horas el servidor mira el cielo. Lleva la cuenta de cuántas sequías «debe»: crece con las horas, con la estación y con la cantidad de provincias pobladas, a razón de 4,6 por provincia y por temporada. Cuanto más debe, más probable es que anuncie una. Si ya va a haber tres, no anuncia y sigue debiendo, hasta dos.

Después elige la provincia. Las que descansan o ya tuvieron cinco no entran. De las demás, pesa lo seco que es su clima en esa estación y, más que nada, hace cuánto que no tienen una. Por eso todas terminan con 4 o 5, y nadie sabe qué día.

## La cuenta de 90 días

300 temporadas enteras con las reglas y el código del servidor, con los jugadores activos de cada provincia el 1 de enero de 2027, redondeados. «Antes» son 20 temporadas con el sorteo viejo y los mismos jugadores todo el tiempo, todos sin protección. Es un modelo, no una medición del mundo real. Se repite con `node servidor/tools/sequias.js`.

| Provincia           | Jugadores | Antes  | Ahora  | La peor temporada | Sequías por temporada | Con 4 o 5 | Temporales |
| ------------------- | --------- | ------ | ------ | ----------------- | --------------------- | --------- | ---------- |
| Buenos Aires        | 180       | 97,8 % | 9,9 %  | 11,1 %            | 4,5 (3 a 5)           | 99,7 %    | 3,5        |
| Santa Fe            | 50        | 92,6 % | 9,7 %  | 11,1 %            | 4,4 (4 a 5)           | 100,0 %   | 3,5        |
| Entre Ríos          | 45        | 91,9 % | 9,9 %  | 11,1 %            | 4,5 (4 a 5)           | 100,0 %   | 3,4        |
| Corrientes          | 25        | 86,8 % | 9,6 %  | 11,1 %            | 4,4 (3 a 5)           | 99,7 %    | 4,7        |
| Córdoba             | 60        | 93,9 % | 10,1 % | 11,1 %            | 4,6 (3 a 5)           | 99,7 %    | 1,5        |
| Santiago del Estero | 15        | 80,6 % | 10,1 % | 11,1 %            | 4,6 (3 a 5)           | 99,7 %    | 1,4        |
| Tucumán             | 10        | 72,8 % | 10,0 % | 11,1 %            | 4,6 (4 a 5)           | 100,0 %   | 2,0        |
| Salta               | 10        | 73,0 % | 9,9 %  | 11,1 %            | 4,5 (4 a 5)           | 100,0 %   | 1,9        |
| Catamarca           | 5         | 57,1 % | 10,4 % | 11,1 %            | 4,7 (4 a 5)           | 100,0 %   | 0,0        |
| La Rioja            | 15        | 79,7 % | 10,2 % | 11,1 %            | 4,7 (3 a 5)           | 99,7 %    | 0,0        |
| San Juan            | 10        | 73,5 % | 10,2 % | 11,1 %            | 4,7 (4 a 5)           | 100,0 %   | 0,0        |
| Mendoza             | 30        | 88,6 % | 10,4 % | 11,1 %            | 4,7 (4 a 5)           | 100,0 %   | 0,0        |
| San Luis            | 15        | 80,3 % | 10,2 % | 11,1 %            | 4,6 (4 a 5)           | 100,0 %   | 1,3        |
| Banda Oriental      | 25        | 87,0 % | 9,7 %  | 11,1 %            | 4,5 (3 a 5)           | 99,0 %    | 3,5        |
| Paraguay            | 5         | 58,3 % | 9,5 %  | 11,1 %            | 4,3 (3 a 5)           | 99,7 %    | 4,7        |
| La Paz              | 5         | 58,9 % | 10,1 % | 11,1 %            | 4,6 (4 a 5)           | 100,0 %   | 0,8        |
| Cochabamba          | 2         | 35,8 % | 10,1 % | 11,1 %            | 4,6 (4 a 5)           | 100,0 %   | 0,8        |
| Chuquisaca          | 2         | 34,9 % | 10,1 % | 11,1 %            | 4,6 (4 a 5)           | 100,0 %   | 0,8        |
| Potosí              | 5         | 59,7 % | 10,4 % | 11,1 %            | 4,7 (4 a 5)           | 100,0 %   | 0,0        |
| Santa Cruz          | 5         | 56,9 % | 9,8 %  | 11,1 %            | 4,4 (3 a 5)           | 99,3 %    | 2,6        |
| Santiago de Chile   | 5         | 59,6 % | 10,3 % | 11,1 %            | 4,7 (4 a 5)           | 100,0 %   | 1,4        |
| Concepción          | 5         | 57,4 % | 10,1 % | 11,1 %            | 4,6 (4 a 5)           | 100,0 %   | 3,3        |

- **Ninguna provincia pasa del 11,1 % en ninguna temporada.** No es suerte: son cinco como mucho, de 48 horas, sobre 90 días. El límite pedido era 15 %. Lo cuidan una prueba de las reglas y otra del servidor, que también prueba con una, dos y cinco provincias pobladas y con un mundo al doble.
- Por día caen 1,3 en verano, 1,2 en otoño, 0,9 en invierno y 1,1 en primavera.
- La columna de temporales es cuántos caen por temporada, ahora que solo caen donde vive alguien. Donde casi no llueve no hay ninguno, igual que antes.

## Lo que cambia alrededor

**El sorteo de cada jugador** pasa de 16 a 32 horas a 21 a 43, y da 60 % malón y 40 % contrabandistas. Los dos siguen cayendo lo mismo por día: 0,45 malones y 0,30 contrabandistas.

Hay una diferencia chica: antes, a quien le tocaba una sequía donde ya había una le llegaba un contrabandista en su lugar. Esos ya no vienen. En las provincias muy pobladas eran hasta 0,25 más por día.

**Lo que estaba en marcha** el día de la revisión termina a su hora, con sus pozos, y desde ahí esa provincia descansa sus 8 días. El cielo se empieza a mirar ese mismo día, así que la primera sequía nueva se anuncia al menos 4 horas después y empieza un día más tarde. Lo que cada jugador ya tenía sorteado le llega cuando le iba a llegar.

## Para otras mecánicas

`droughts.parches(pueblo)`, en el servidor, dice si en este momento hay sequía en la provincia de un pueblo. Cuando empieza y cuando termina, `settleLand` pone al día a todos los pueblos de la provincia antes de cambiar nada. La lealtad lo usa.
