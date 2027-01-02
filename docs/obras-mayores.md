# Las obras mayores

Cada edificio llega al nivel 10 como siempre. De ahí en más vienen cinco niveles, del 11 al 15, que son otra cosa: tardan días, piden géneros de otras regiones y no alcanza la temporada para hacerlos todos. Son para elegir en qué se destaca un pueblo, y para que dedicarse a una sola ciudad tenga sentido hasta el final.

## Cómo funcionan

- Empiezan con la fecha de la revisión general (`DOMINIOS_REVISION`). Antes, el servidor rechaza la orden, `grand` no viaja al navegador y el nivel 10 sigue siendo el último, también para el mercado y los negocios.
- Hace falta la comandancia en nivel 10 y ese edificio en nivel 10. La iglesia sale de una capilla terminada.
- **Se hace una a la vez en toda la cuenta**, aunque tengas varios pueblos. Así quien tiene una sola ciudad construye obras mayores al mismo ritmo que quien tiene cinco.
- Va aparte de las dos cuadrillas y de la obra en espera: mientras tanto el pueblo sigue construyendo lo demás.
- Se paga todo al empezar: los recursos del galpón del pueblo y los géneros de su depósito.
- El Cabildo no la apura, porque apura cuadrillas. El clima y la época sí cambian lo que tarda, como en cualquier obra.
- Cancelarla devuelve la mitad de todo, como las demás. De la mitad de los recursos, lo que no entra en el galpón se pierde. La mitad de los géneros vuelve siempre.
- Se puede [apurar](#apurar) cuando ya está en marcha, y dejar de apurarla cuando quieras.
- Lo que da cada nivel reemplaza a lo del anterior, no se suma.
- Las de una chacra, un aserradero, una mina, una cantera o una vaquería valen para **todas las iguales del pueblo**. Por eso se hacen en un solo lugar: el servidor no deja empezar otras en un segundo lote del mismo tipo, que no darían nada.
- El depósito del galpón es para los cinco recursos. De los géneros queda escondido lo mismo que con un galpón de nivel 10.
- Si el pueblo cambia de dueño, las obras mayores hechas quedan en pie para el nuevo. La que estaba en marcha se pierde, como las demás obras.
- Dejar un negocio o sacar una capilla borra sus obras mayores. Avisa antes.

## Apurar

> Espera el sí de Ata.

Es para quien tiene el galpón lleno y nada en qué gastarlo. Quien juega en serio pasa de perder 84 de cada 100 recursos que produce a perder 56, y hace 25,3 obras en la temporada. A quien entra una vez por día no le cambia nada. Se midió con `node simulacion/dedicado.mjs --revision --perfiles --por-hora 10 --apuro 2`, antes de escribir la regla.

- Se prende y se apaga en la obra mayor en curso. Al prenderla no se paga nada.
- **Cuando se cumple cada hora apurada**, el galpón del pueblo paga y la obra se adelanta una hora más. Así cada hora vale por dos (regla 729).
- Apurada de punta a punta termina en la mitad del tiempo y cuesta **10 veces** los recursos: uno es el que se pagó al empezar y los otros nueve se reparten entre sus horas. Del recurso que más pide, el nivel 11 gasta unos 3.470 por hora y el 15, unos 4.160.
- Los géneros no se vuelven a pagar. El alimento sí, en las obras que lo piden, y puede dejar el galpón en cero: la página lo avisa.
- **Si falta aunque sea uno de los recursos, esa hora no gasta nada** y la obra avanza a su ritmo. A la hora siguiente prueba de nuevo, sin que nadie toque nada.
- Una hora que no se cumplió no se cobra ni se gana. Por eso prender y apagar muchas veces no da nada. Pedir lo que ya está puesto no cambia nada.
- Sacar el apuro deja lo avanzado y no devuelve lo gastado. Cancelar la obra devuelve la mitad de lo que se pagó al empezar, apurada o no.
- Si al final queda menos de una hora por ganar, se paga solo esa parte.
- Si el pueblo cambia de dueño, el apuro se va con la obra.
- En un mundo al doble de velocidad, la hora dura la mitad del reloj, como todo.
- La orden es `{ op: "mayor", que: "apurar", obra, si }`. Pesa como cualquier otra: no busca caminos, así que no gasta de los [90 puntos por minuto](caminos.md#cuánto-le-cuesta-al-servidor).
- Al servidor le cuesta despertarse una vez por hora por cada obra apurada, y hay una sola por caudillo.

## Qué pide y qué da cada una

Una tabla por edificio. Las escribe `node juego/tools/mayores.mjs` a partir de las reglas, y una prueba avisa si quedaron viejas.

<!-- tablas -->

### Comandancia

| Nivel | Recursos                                                  | Géneros                        | Días | Qué da en total                             |
| ----- | --------------------------------------------------------- | ------------------------------ | ---- | ------------------------------------------- |
| 11    | 14.550 alimento, 18.500 madera, 10.550 oro, 17.200 piedra | 100 tejidos, 1.000 aguardiente | 4    | 4 lugares más en la partida de tu caudillo  |
| 12    | 17.450 alimento, 22.200 madera, 12.700 oro, 20.600 piedra | 150 tejidos, 1.500 aguardiente | 4,5  | 8 lugares más en la partida de tu caudillo  |
| 13    | 20.350 alimento, 25.900 madera, 14.800 oro, 24.050 piedra | 200 tejidos, 2.000 aguardiente | 5    | 12 lugares más en la partida de tu caudillo |
| 14    | 23.250 alimento, 29.600 madera, 16.900 oro, 27.500 piedra | 250 tejidos, 2.500 aguardiente | 5,5  | 16 lugares más en la partida de tu caudillo |
| 15    | 26.150 alimento, 33.300 madera, 19.050 oro, 30.900 piedra | 300 tejidos, 3.000 aguardiente | 6    | 20 lugares más en la partida de tu caudillo |

### Chacra

| Nivel | Recursos                                 | Géneros                         | Días | Qué da en total                                                                        |
| ----- | ---------------------------------------- | ------------------------------- | ---- | -------------------------------------------------------------------------------------- |
| 11    | 18.500 madera, 13.900 oro, 13.900 piedra | 1.000 tabaco, 1.000 aguardiente | 4    | Todas las chacras del pueblo rinden 6 % más, y con sequía el pueblo pierde 12 % menos  |
| 12    | 22.200 madera, 16.650 oro, 16.650 piedra | 1.500 tabaco, 1.500 aguardiente | 4,5  | Todas las chacras del pueblo rinden 12 % más, y con sequía el pueblo pierde 24 % menos |
| 13    | 25.900 madera, 19.450 oro, 19.450 piedra | 2.000 tabaco, 2.000 aguardiente | 5    | Todas las chacras del pueblo rinden 18 % más, y con sequía el pueblo pierde 36 % menos |
| 14    | 29.600 madera, 22.200 oro, 22.200 piedra | 2.500 tabaco, 2.500 aguardiente | 5,5  | Todas las chacras del pueblo rinden 24 % más, y con sequía el pueblo pierde 48 % menos |
| 15    | 33.300 madera, 25.000 oro, 25.000 piedra | 3.000 tabaco, 3.000 aguardiente | 6    | Todas las chacras del pueblo rinden 30 % más, y con sequía el pueblo pierde 60 % menos |

### Aserradero

| Nivel | Recursos                                   | Géneros                               | Días | Qué da en total                                                                  |
| ----- | ------------------------------------------ | ------------------------------------- | ---- | -------------------------------------------------------------------------------- |
| 11    | 18.500 alimento, 14.250 oro, 18.500 piedra | 40 efectos de ultramar, 1.000 tabaco  | 4    | Todos los aserraderos del pueblo rinden 6 % más, y las carretas cargan 8 % más   |
| 12    | 22.200 alimento, 17.100 oro, 22.200 piedra | 60 efectos de ultramar, 1.500 tabaco  | 4,5  | Todos los aserraderos del pueblo rinden 12 % más, y las carretas cargan 16 % más |
| 13    | 25.900 alimento, 19.900 oro, 25.900 piedra | 80 efectos de ultramar, 2.000 tabaco  | 5    | Todos los aserraderos del pueblo rinden 18 % más, y las carretas cargan 24 % más |
| 14    | 29.600 alimento, 22.750 oro, 29.600 piedra | 100 efectos de ultramar, 2.500 tabaco | 5,5  | Todos los aserraderos del pueblo rinden 24 % más, y las carretas cargan 32 % más |
| 15    | 33.300 alimento, 25.600 oro, 33.300 piedra | 120 efectos de ultramar, 3.000 tabaco | 6    | Todos los aserraderos del pueblo rinden 30 % más, y las carretas cargan 40 % más |

### Mina

| Nivel | Recursos                                      | Géneros                       | Días | Qué da en total                                                          |
| ----- | --------------------------------------------- | ----------------------------- | ---- | ------------------------------------------------------------------------ |
| 11    | 13.650 alimento, 18.500 madera, 18.500 piedra | 1.000 coca, 1.000 aguardiente | 4    | Todas las minas del pueblo rinden 6 % más, y agotadas no bajan del 52 %  |
| 12    | 16.350 alimento, 22.200 madera, 22.200 piedra | 1.500 coca, 1.500 aguardiente | 4,5  | Todas las minas del pueblo rinden 12 % más, y agotadas no bajan del 57 % |
| 13    | 19.100 alimento, 25.900 madera, 25.900 piedra | 2.000 coca, 2.000 aguardiente | 5    | Todas las minas del pueblo rinden 18 % más, y agotadas no bajan del 62 % |
| 14    | 21.800 alimento, 29.600 madera, 29.600 piedra | 2.500 coca, 2.500 aguardiente | 5,5  | Todas las minas del pueblo rinden 24 % más, y agotadas no bajan del 67 % |
| 15    | 24.550 alimento, 33.300 madera, 33.300 piedra | 3.000 coca, 3.000 aguardiente | 6    | Todas las minas del pueblo rinden 30 % más, y agotadas no bajan del 72 % |

### Cantera

| Nivel | Recursos                                   | Géneros                              | Días | Qué da en total                                                             |
| ----- | ------------------------------------------ | ------------------------------------ | ---- | --------------------------------------------------------------------------- |
| 11    | 11.300 alimento, 18.500 madera, 13.350 oro | 40 efectos de ultramar, 1.000 yerba  | 4    | Todas las canteras del pueblo rinden 6 % más, y agotadas no bajan del 52 %  |
| 12    | 13.550 alimento, 22.200 madera, 16.050 oro | 60 efectos de ultramar, 1.500 yerba  | 4,5  | Todas las canteras del pueblo rinden 12 % más, y agotadas no bajan del 57 % |
| 13    | 15.850 alimento, 25.900 madera, 18.700 oro | 80 efectos de ultramar, 2.000 yerba  | 5    | Todas las canteras del pueblo rinden 18 % más, y agotadas no bajan del 62 % |
| 14    | 18.100 alimento, 29.600 madera, 21.400 oro | 100 efectos de ultramar, 2.500 yerba | 5,5  | Todas las canteras del pueblo rinden 24 % más, y agotadas no bajan del 67 % |
| 15    | 20.350 alimento, 33.300 madera, 24.050 oro | 120 efectos de ultramar, 3.000 yerba | 6    | Todas las canteras del pueblo rinden 30 % más, y agotadas no bajan del 72 % |

### Galpón

| Nivel | Recursos                     | Géneros                               | Días | Qué da en total                                                                                                              |
| ----- | ---------------------------- | ------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------- |
| 11    | 17.200 madera, 18.500 piedra | 40 efectos de ultramar, 400 tasajo    | 4    | Un depósito con 8.000 de cada recurso que nadie puede saquear, además de lo que ya esconde el galpón. Los géneros no entran  |
| 12    | 20.600 madera, 22.200 piedra | 60 efectos de ultramar, 600 tasajo    | 4,5  | Un depósito con 12.000 de cada recurso que nadie puede saquear, además de lo que ya esconde el galpón. Los géneros no entran |
| 13    | 24.050 madera, 25.900 piedra | 80 efectos de ultramar, 800 tasajo    | 5    | Un depósito con 16.000 de cada recurso que nadie puede saquear, además de lo que ya esconde el galpón. Los géneros no entran |
| 14    | 27.500 madera, 29.600 piedra | 100 efectos de ultramar, 1.000 tasajo | 5,5  | Un depósito con 20.000 de cada recurso que nadie puede saquear, además de lo que ya esconde el galpón. Los géneros no entran |
| 15    | 30.900 madera, 33.300 piedra | 120 efectos de ultramar, 1.200 tasajo | 6    | Un depósito con 24.000 de cada recurso que nadie puede saquear, además de lo que ya esconde el galpón. Los géneros no entran |

### Casas

| Nivel | Recursos                       | Géneros                  | Días | Qué da en total                            |
| ----- | ------------------------------ | ------------------------ | ---- | ------------------------------------------ |
| 11    | 18.500 alimento, 18.500 madera | 100 tejidos, 1.000 yerba | 4    | Un arrabal con lugar para 40 personas más  |
| 12    | 22.200 alimento, 22.200 madera | 150 tejidos, 1.500 yerba | 4,5  | Un arrabal con lugar para 80 personas más  |
| 13    | 25.900 alimento, 25.900 madera | 200 tejidos, 2.000 yerba | 5    | Un arrabal con lugar para 120 personas más |
| 14    | 29.600 alimento, 29.600 madera | 250 tejidos, 2.500 yerba | 5,5  | Un arrabal con lugar para 160 personas más |
| 15    | 33.300 alimento, 33.300 madera | 300 tejidos, 3.000 yerba | 6    | Un arrabal con lugar para 200 personas más |

### Cuartel

| Nivel | Recursos                                   | Géneros                   | Días | Qué da en total                                        |
| ----- | ------------------------------------------ | ------------------------- | ---- | ------------------------------------------------------ |
| 11    | 11.100 alimento, 13.900 oro, 18.500 piedra | 100 tejidos, 400 tasajo   | 4    | Entrena 2 tandas a la vez, y cada una tarda 6 % menos  |
| 12    | 13.300 alimento, 16.650 oro, 22.200 piedra | 150 tejidos, 600 tasajo   | 4,5  | Entrena 2 tandas a la vez, y cada una tarda 12 % menos |
| 13    | 15.550 alimento, 19.450 oro, 25.900 piedra | 200 tejidos, 800 tasajo   | 5    | Entrena 2 tandas a la vez, y cada una tarda 18 % menos |
| 14    | 17.750 alimento, 22.200 oro, 29.600 piedra | 250 tejidos, 1.000 tasajo | 5,5  | Entrena 2 tandas a la vez, y cada una tarda 24 % menos |
| 15    | 20.000 alimento, 25.000 oro, 33.300 piedra | 300 tejidos, 1.200 tasajo | 6    | Entrena 2 tandas a la vez, y cada una tarda 30 % menos |

### Mangrullo

| Nivel | Recursos                     | Géneros                    | Días | Qué da en total                                |
| ----- | ---------------------------- | -------------------------- | ---- | ---------------------------------------------- |
| 11    | 18.500 madera, 16.650 piedra | 400 tasajo, 1.000 tabaco   | 4    | Ve 2 leguas más lejos y descubre a más espías  |
| 12    | 22.200 madera, 20.000 piedra | 600 tasajo, 1.500 tabaco   | 4,5  | Ve 4 leguas más lejos y descubre a más espías  |
| 13    | 25.900 madera, 23.300 piedra | 800 tasajo, 2.000 tabaco   | 5    | Ve 6 leguas más lejos y descubre a más espías  |
| 14    | 29.600 madera, 26.650 piedra | 1.000 tasajo, 2.500 tabaco | 5,5  | Ve 8 leguas más lejos y descubre a más espías  |
| 15    | 33.300 madera, 29.950 piedra | 1.200 tasajo, 3.000 tabaco | 6    | Ve 10 leguas más lejos y descubre a más espías |

### Mercado

| Nivel | Recursos                                   | Géneros                              | Días | Qué da en total                                                                                        |
| ----- | ------------------------------------------ | ------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------ |
| 11    | 12.700 alimento, 12.700 madera, 18.500 oro | 40 efectos de ultramar, 100 tejidos  | 4    | 1 lugar más para negocios, con menos clientela, tratos 3 leguas más lejos y carretas para 600 más      |
| 12    | 15.250 alimento, 15.250 madera, 22.200 oro | 60 efectos de ultramar, 150 tejidos  | 4,5  | 1 lugar más para negocios, con menos clientela, tratos 6 leguas más lejos y carretas para 1.200 más    |
| 13    | 17.800 alimento, 17.800 madera, 25.900 oro | 80 efectos de ultramar, 200 tejidos  | 5    | 2 lugares más para negocios, con menos clientela, tratos 9 leguas más lejos y carretas para 1.800 más  |
| 14    | 20.350 alimento, 20.350 madera, 29.600 oro | 100 efectos de ultramar, 250 tejidos | 5,5  | 2 lugares más para negocios, con menos clientela, tratos 12 leguas más lejos y carretas para 2.400 más |
| 15    | 22.900 alimento, 22.900 madera, 33.300 oro | 120 efectos de ultramar, 300 tejidos | 6    | 3 lugares más para negocios, con menos clientela, tratos 15 leguas más lejos y carretas para 3.000 más |

### Vaquería

| Nivel | Recursos                                   | Géneros                        | Días | Qué da en total                                                      |
| ----- | ------------------------------------------ | ------------------------------ | ---- | -------------------------------------------------------------------- |
| 11    | 11.550 alimento, 18.500 oro, 18.500 piedra | 1.000 yerba, 1.000 aguardiente | 4    | Todas las vaquerías del pueblo rinden 6 % más, en cueros y en carne  |
| 12    | 13.900 alimento, 22.200 oro, 22.200 piedra | 1.500 yerba, 1.500 aguardiente | 4,5  | Todas las vaquerías del pueblo rinden 12 % más, en cueros y en carne |
| 13    | 16.200 alimento, 25.900 oro, 25.900 piedra | 2.000 yerba, 2.000 aguardiente | 5    | Todas las vaquerías del pueblo rinden 18 % más, en cueros y en carne |
| 14    | 18.500 alimento, 29.600 oro, 29.600 piedra | 2.500 yerba, 2.500 aguardiente | 5,5  | Todas las vaquerías del pueblo rinden 24 % más, en cueros y en carne |
| 15    | 20.800 alimento, 33.300 oro, 33.300 piedra | 3.000 yerba, 3.000 aguardiente | 6    | Todas las vaquerías del pueblo rinden 30 % más, en cueros y en carne |

### Posta

| Nivel | Recursos                                      | Géneros                         | Días | Qué da en total                                            |
| ----- | --------------------------------------------- | ------------------------------- | ---- | ---------------------------------------------------------- |
| 11    | 18.500 alimento, 12.800 madera, 9.950 cueros  | 400 tasajo, 1.000 aguardiente   | 4    | Las carretas de este pueblo tardan 10 % menos en el camino |
| 12    | 22.200 alimento, 15.350 madera, 11.950 cueros | 600 tasajo, 1.500 aguardiente   | 4,5  | Las carretas de este pueblo tardan 15 % menos en el camino |
| 13    | 25.900 alimento, 17.950 madera, 13.950 cueros | 800 tasajo, 2.000 aguardiente   | 5    | Las carretas de este pueblo tardan 20 % menos en el camino |
| 14    | 29.600 alimento, 20.500 madera, 15.950 cueros | 1.000 tasajo, 2.500 aguardiente | 5,5  | Las carretas de este pueblo tardan 25 % menos en el camino |
| 15    | 33.300 alimento, 23.050 madera, 17.950 cueros | 1.200 tasajo, 3.000 aguardiente | 6    | Las carretas de este pueblo tardan 30 % menos en el camino |

### Herrería

| Nivel | Recursos                                 | Géneros                              | Días | Qué da en total                    |
| ----- | ---------------------------------------- | ------------------------------------ | ---- | ---------------------------------- |
| 11    | 14.550 madera, 15.850 oro, 18.500 piedra | 40 efectos de ultramar, 1.000 yerba  | 4    | 1 mejora puede llegar al nivel 4   |
| 12    | 17.450 madera, 19.050 oro, 22.200 piedra | 60 efectos de ultramar, 1.500 yerba  | 4,5  | 2 mejoras pueden llegar al nivel 4 |
| 13    | 20.350 madera, 22.200 oro, 25.900 piedra | 80 efectos de ultramar, 2.000 yerba  | 5    | 3 mejoras pueden llegar al nivel 4 |
| 14    | 23.250 madera, 25.350 oro, 29.600 piedra | 100 efectos de ultramar, 2.500 yerba | 5,5  | 4 mejoras pueden llegar al nivel 4 |
| 15    | 26.150 madera, 28.550 oro, 33.300 piedra | 120 efectos de ultramar, 3.000 yerba | 6    | 5 mejoras pueden llegar al nivel 4 |

### Hospital

| Nivel | Recursos                                   | Géneros                                    | Días | Qué da en total                                              |
| ----- | ------------------------------------------ | ------------------------------------------ | ---- | ------------------------------------------------------------ |
| 11    | 18.500 alimento, 17.200 oro, 17.200 piedra | 40 efectos de ultramar, 1.000 aguardiente  | 4    | Se salva el 37 % de los que caen, y el 22 % si pierden lejos |
| 12    | 22.200 alimento, 20.600 oro, 20.600 piedra | 60 efectos de ultramar, 1.500 aguardiente  | 4,5  | Se salva el 39 % de los que caen, y el 27 % si pierden lejos |
| 13    | 25.900 alimento, 24.050 oro, 24.050 piedra | 80 efectos de ultramar, 2.000 aguardiente  | 5    | Se salva el 41 % de los que caen, y el 33 % si pierden lejos |
| 14    | 29.600 alimento, 27.500 oro, 27.500 piedra | 100 efectos de ultramar, 2.500 aguardiente | 5,5  | Se salva el 43 % de los que caen, y el 39 % si pierden lejos |
| 15    | 33.300 alimento, 30.900 oro, 30.900 piedra | 120 efectos de ultramar, 3.000 aguardiente | 6    | Se salva el 45 % de los que caen, y el 45 % si pierden lejos |

### Parque de artillería

| Nivel | Recursos                                 | Géneros                             | Días | Qué da en total                                                      |
| ----- | ---------------------------------------- | ----------------------------------- | ---- | -------------------------------------------------------------------- |
| 11    | 10.950 madera, 16.450 oro, 18.500 piedra | 40 efectos de ultramar, 1.000 coca  | 4    | Mantiene 1 cañón más, y los cañones tardan 6 % menos en el camino    |
| 12    | 13.150 madera, 19.750 oro, 22.200 piedra | 60 efectos de ultramar, 1.500 coca  | 4,5  | Mantiene 2 cañones más, y los cañones tardan 12 % menos en el camino |
| 13    | 15.350 madera, 23.000 oro, 25.900 piedra | 80 efectos de ultramar, 2.000 coca  | 5    | Mantiene 3 cañones más, y los cañones tardan 18 % menos en el camino |
| 14    | 17.550 madera, 26.300 oro, 29.600 piedra | 100 efectos de ultramar, 2.500 coca | 5,5  | Mantiene 4 cañones más, y los cañones tardan 24 % menos en el camino |
| 15    | 19.750 madera, 29.600 oro, 33.300 piedra | 120 efectos de ultramar, 3.000 coca | 6    | Mantiene 5 cañones más, y los cañones tardan 30 % menos en el camino |

### Establo

| Nivel | Recursos                                      | Géneros                   | Días | Qué da en total                                                                     |
| ----- | --------------------------------------------- | ------------------------- | ---- | ----------------------------------------------------------------------------------- |
| 11    | 12.350 alimento, 18.500 madera, 11.100 cueros | 1.000 tabaco, 100 tejidos | 4    | Lugar para 30 más de cada animal, y los jinetes que salen de acá tardan 8 % menos   |
| 12    | 14.800 alimento, 22.200 madera, 13.300 cueros | 1.500 tabaco, 150 tejidos | 4,5  | Lugar para 60 más de cada animal, y los jinetes que salen de acá tardan 12 % menos  |
| 13    | 17.250 alimento, 25.900 madera, 15.550 cueros | 2.000 tabaco, 200 tejidos | 5    | Lugar para 90 más de cada animal, y los jinetes que salen de acá tardan 16 % menos  |
| 14    | 19.750 alimento, 29.600 madera, 17.750 cueros | 2.500 tabaco, 250 tejidos | 5,5  | Lugar para 120 más de cada animal, y los jinetes que salen de acá tardan 20 % menos |
| 15    | 22.200 alimento, 33.300 madera, 20.000 cueros | 3.000 tabaco, 300 tejidos | 6    | Lugar para 150 más de cada animal, y los jinetes que salen de acá tardan 24 % menos |

### Zanja

| Nivel | Recursos                                     | Géneros                               | Días | Qué da en total                                                             |
| ----- | -------------------------------------------- | ------------------------------------- | ---- | --------------------------------------------------------------------------- |
| 11    | 14.800 alimento, 18.500 madera, 4.950 cueros | 40 efectos de ultramar, 400 tasajo    | 4    | Una muralla de adobe: para cercar este pueblo hacen falta 20 % más soldados |
| 12    | 17.750 alimento, 22.200 madera, 5.900 cueros | 60 efectos de ultramar, 600 tasajo    | 4,5  | Una muralla de adobe: para cercar este pueblo hacen falta 30 % más soldados |
| 13    | 20.700 alimento, 25.900 madera, 6.900 cueros | 80 efectos de ultramar, 800 tasajo    | 5    | Una muralla de adobe: para cercar este pueblo hacen falta 40 % más soldados |
| 14    | 23.700 alimento, 29.600 madera, 7.900 cueros | 100 efectos de ultramar, 1.000 tasajo | 5,5  | Una muralla de adobe: para cercar este pueblo hacen falta 50 % más soldados |
| 15    | 26.650 alimento, 33.300 madera, 8.900 cueros | 120 efectos de ultramar, 1.200 tasajo | 6    | Una muralla de adobe: para cercar este pueblo hacen falta 60 % más soldados |

### Oficio de la tierra

| Nivel | Recursos                                 | Géneros                   | Días | Qué da en total             |
| ----- | ---------------------------------------- | ------------------------- | ---- | --------------------------- |
| 11    | 18.500 madera, 11.100 oro, 13.550 piedra | 100 tejidos, 1.000 tabaco | 4    | Este oficio rinde 40 % más  |
| 12    | 22.200 madera, 13.300 oro, 16.300 piedra | 150 tejidos, 1.500 tabaco | 4,5  | Este oficio rinde 55 % más  |
| 13    | 25.900 madera, 15.550 oro, 19.000 piedra | 200 tejidos, 2.000 tabaco | 5    | Este oficio rinde 70 % más  |
| 14    | 29.600 madera, 17.750 oro, 21.700 piedra | 250 tejidos, 2.500 tabaco | 5,5  | Este oficio rinde 85 % más  |
| 15    | 33.300 madera, 20.000 oro, 24.400 piedra | 300 tejidos, 3.000 tabaco | 6    | Este oficio rinde 100 % más |

### Negocios (cada uno)

| Nivel | Recursos                                   | Géneros                                    | Días | Qué da en total                                                             |
| ----- | ------------------------------------------ | ------------------------------------------ | ---- | --------------------------------------------------------------------------- |
| 11    | 17.100 alimento, 15.650 madera, 18.500 oro | 40 efectos de ultramar, 1.000 aguardiente  | 4    | Este negocio rinde 20 % más, con la misma gente adentro. Una platería, 15 % |
| 12    | 20.500 alimento, 18.800 madera, 22.200 oro | 60 efectos de ultramar, 1.500 aguardiente  | 4,5  | Este negocio rinde 30 % más, con la misma gente adentro. Una platería, 20 % |
| 13    | 23.900 alimento, 21.900 madera, 25.900 oro | 80 efectos de ultramar, 2.000 aguardiente  | 5    | Este negocio rinde 40 % más, con la misma gente adentro. Una platería, 25 % |
| 14    | 27.300 alimento, 25.050 madera, 29.600 oro | 100 efectos de ultramar, 2.500 aguardiente | 5,5  | Este negocio rinde 50 % más, con la misma gente adentro. Una platería, 30 % |
| 15    | 30.750 alimento, 28.200 madera, 33.300 oro | 120 efectos de ultramar, 3.000 aguardiente | 6    | Este negocio rinde 60 % más, con la misma gente adentro. Una platería, 35 % |

### Capilla

| Nivel | Recursos                                 | Géneros                               | Días | Qué da en total                                    |
| ----- | ---------------------------------------- | ------------------------------------- | ---- | -------------------------------------------------- |
| 11    | 13.200 madera, 11.900 oro, 18.500 piedra | 40 efectos de ultramar, 1.000 tabaco  | 4    | Una iglesia: 4 puntos más de lealtad en el pueblo  |
| 12    | 15.850 madera, 14.250 oro, 22.200 piedra | 60 efectos de ultramar, 1.500 tabaco  | 4,5  | Una iglesia: 6 puntos más de lealtad en el pueblo  |
| 13    | 18.500 madera, 16.650 oro, 25.900 piedra | 80 efectos de ultramar, 2.000 tabaco  | 5    | Una iglesia: 8 puntos más de lealtad en el pueblo  |
| 14    | 21.150 madera, 19.050 oro, 29.600 piedra | 100 efectos de ultramar, 2.500 tabaco | 5,5  | Una iglesia: 10 puntos más de lealtad en el pueblo |
| 15    | 23.800 madera, 21.400 oro, 33.300 piedra | 120 efectos de ultramar, 3.000 tabaco | 6    | Una iglesia: 12 puntos más de lealtad en el pueblo |

<!-- fin -->

## En cuánto se paga el nivel 11

Medido en el primer pueblo de cualquiera, con 900 vecinos, todo en el nivel 10 y lo que elige de las afueras puesto en ese mismo trabajo. Cada recurso cuenta como uno de oro, y los géneros, lo que valen en la regla 633. La tabla la escribe `node juego/tools/mayores.mjs`, y una prueba la recalcula y avisa si lo del campo, la platería o el mercado salen de 6 a 9 días.

<!-- se paga -->

| Nivel 11 de                             | Cuesta, en oro | Deja por día, en oro | Se paga en |
| --------------------------------------- | -------------- | -------------------- | ---------- |
| Chacra, con 4 lotes                     | 50.300         | 8.329                | 6 días     |
| Aserradero, con 4 lotes                 | 54.850         | 8.329                | 6,6 días   |
| Mina, con 4 lotes                       | 54.650         | 8.329                | 6,6 días   |
| Cantera, con 3 lotes                    | 46.750         | 6.247                | 7,5 días   |
| Vaquería, con 3 lotes                   | 52.550         | 8.121                | 6,5 días   |
| Oficio de la tierra                     | 47.150         | 5.760                | 8,2 días   |
| Pulpería                                | 54.850         | 6.480                | 8,5 días   |
| Fonda                                   | 54.850         | 3.120                | 17,6 días  |
| Tahona                                  | 54.850         | 4.802                | 11,4 días  |
| Platería                                | 54.850         | 8.190                | 6,7 días   |
| Almacén                                 | 54.850         | 1.440                | 38,1 días  |
| Mercado, con platería nueva hasta el 10 | 107.060        | 15.360               | 7 días     |
| Mercado, con pulpería nueva hasta el 10 | 107.060        | 15.360               | 7 días     |
| Mercado, con tahona nueva hasta el 10   | 107.060        | 17.768               | 6 días     |
| Mercado, con fonda nueva hasta el 10    | 107.060        | 15.360               | 7 días     |

<!-- fin de se paga -->

- Con un lote menos tarda más: una chacra con tres lotes se paga en 8 días, y con dos, en 12. Con herramientas mejoradas o la ayuda de una ciudad tarda menos.
- La cuenta no suma lo que no se mide en oro: la sequía en la chacra, la carga en el aserradero y el piso en las minas. Tampoco resta lo que una mina pierde cuando se agota.
- El oficio de la tierra es uno solo por pueblo y cuesta como los demás. Por eso cada nivel le da mucho más.
- El mercado se paga con el negocio nuevo que deja abrir, y la cuenta incluye llevarlo al nivel 10.
- Los lugares que abre el mercado grande quedan a trasmano: cada nivel vende hasta 65 de oro por hora, sea el negocio que sea. Es lo que deja una fonda a mitad de camino. Sin ese tope, quien no tenía platería ponía una ahí y recuperaba todo en 2 días, y con la pulpería en poco más de 3. Los cuatro lugares de siempre no cambian. El lugar 5 es el primero de los nuevos.
- La platería ya es el negocio que más deja, así que sus obras mayores le suman menos: 15 % en el 11 y 5 puntos más por nivel. Con el 20 % de los otros se pagaba en 5 días.
- La fonda, la tahona y el almacén tardan más que el resto. La fonda depende del camino: al lado de una ciudad se paga en la mitad. El almacén se elige por el cambio y los tratos.

## Cuánto dura todo esto

Los cinco niveles de un edificio llevan 25 días. Medido con el simulador de partidas de 90 días, una sola ciudad por cuenta:

| Jugador simulado                           | Primera obra mayor | Último edificio normal | Completos hasta el 15 | A medias al terminar  | Última que empieza |
| ------------------------------------------ | ------------------ | ---------------------- | --------------------- | --------------------- | ------------------ |
| Muy dedicado, con géneros de sobra (techo) | día 10             | día 50                 | 2                     | uno en 14 y uno en 12 | día 87             |
| Muy dedicado, compra géneros con oro       | día 9              | día 48                 | 2                     | dos en 13             | día 89             |
| Muy dedicado, cambia lo de su tierra       | día 23             | día 50                 | 2                     | uno en 13             | día 86             |
| Comerciante                                | día 22             | día 51                 | 2                     | uno en 13             | día 85             |
| Guerrero                                   | día 20             | día 53                 | 2                     | uno en 14             | día 90             |
| Defensivo                                  | día 33             | día 56                 | 2                     | uno en 11             | día 87             |
| Principiante, dos entradas por día         | no llega           | sigue el día 90        | 0                     | ninguno               | ninguna            |

Qué sale de ahí:

- **Nadie completa más de dos**, y el que más hizo terminó 16 niveles de obra mayor. Un pueblo tiene 26 cosas para subir, a cinco niveles cada una.
- **Siempre queda algo.** En los seis casos que llegan, la última obra empieza entre el día 85 y el 90 y terminaría después del cierre. Los edificios normales se acaban cerca del día 50: desde ahí, las obras mayores son lo que queda para construir.
- **El límite es el tiempo.** Los recursos y los géneros frenaron solo al guerrero (26 horas en total) y una vez al que compra con oro (72 horas).
- **Sin comerciar no se puede.** La misma partida sin géneros ni comercio no empezó ninguna.

Lo que la medición no cubre:

- Es una partida por fila. Sirve para ver el orden de las cosas, no para afinar un día.
- Los cambios de géneros están simplificados: se cambian por su valor en oro con 30 % de pérdida, sin esperar la carreta ni que te ataquen en el camino. En el juego va a costar más.
- El principiante se midió antes de que existieran los géneros. Con ellos llegaría todavía menos.
- Corrió antes de sumar las demás piezas de la revisión, y antes de que lo del campo valiera para todos los lotes. Conviene medir de nuevo con todo unido.

## Números a confirmar

Ata no eligió estos números. Cada uno está en una sola regla y se cambia ahí.

| Decisión                                                                                | Regla o archivo           | Por qué                                                                                          |
| --------------------------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------ |
| 4, 4,5, 5, 5,5 y 6 días por nivel                                                       | 723                       | Son 25 días por edificio: entran dos completos en la temporada y empieza el tercero              |
| Una sola obra mayor a la vez entre todos los pueblos                                    | `servidor/src/mayores.ts` | Tener más pueblos no da más obras, así una sola ciudad compite hasta el final                    |
| Va aparte de las cuadrillas                                                             | `servidor/src/mayores.ts` | Una obra de días no puede trabar las de horas                                                    |
| Los recursos más caros piden de 50 a 90 % de un galpón de nivel 10                      | 720                       | Hay que juntar a propósito, pero siempre entra en el galpón                                      |
| De 40 a 120 efectos de ultramar, o de 1.000 a 3.000 de un vicio                         | 721 y 722                 | Es mucho para juntarlo de paso y no frena a quien comercia                                       |
| Cada edificio pide géneros que no se hacen todos en una región                          | 721                       | Ninguna tierra alcanza sola                                                                      |
| Piden la comandancia en nivel 10                                                        | 725                       | Es el centro del pueblo: primero se termina lo principal                                         |
| Apurar: 10 veces los recursos y el doble de rápido                                      | 729                       | Medido. Con 15 veces y el triple, o con dos a la vez, también se ganaba más por jugar más horas  |
| Apurada, cada hora se paga cuando se cumple                                             | `servidor/src/apuro.ts`   | Nadie gana nada prendiendo y apagando, y es lo que se midió                                      |
| Cancelar devuelve la mitad                                                              | `servidor/src/mayores.ts` | Lo mismo que las obras comunes                                                                   |
| Lo que da cada nivel                                                                    | 724                       | Entre 6 y 60 % según el edificio: se nota y no decide sola una batalla                           |
| El campo: 6 % más por nivel, en todos los lotes iguales                                 | 724                       | El nivel 11 se paga en 6 a 8 días, como la platería y la pulpería. Con 7 % la chacra bajaba de 6 |
| La vaquería ya no da más carne por cuero, rinde 6 % más en las dos cosas                | 724                       | Con la carne aparte se pagaba en menos de 4 días                                                 |
| La platería: 15 % más en el 11, y 5 puntos más por nivel                                | 724                       | El nivel 11 se paga en 6,7 días. Con el 20 % de los demás negocios, en 5                         |
| Los negocios de los lugares nuevos venden hasta 65 de oro por hora y por nivel          | 728                       | El mercado se paga en 6 o 7 días con cualquier negocio. Sin tope, en 2 con una platería          |
| El oficio: 40 % más en el 11, y 15 puntos más por nivel                                 | 724                       | Es uno solo por pueblo y vale menos que un lote. Con 10 % tardaba un mes en pagarse              |
| El hospital trae de vuelta un décimo más de los que pierden lejos, por nivel            | `reglas/salud.blood`      | Antes el nivel 11 daba casi todo junto                                                           |
| Una brecha tarda 6 horas en cerrarse                                                    | 727                       | Un día de cañones abre una: después del sitio, cinco brechas son 30 horas                        |
| Y pide la décima parte de los recursos del nivel 11, sin géneros                        | 726                       | Que duela, pero que se pueda pagar después de un sitio                                           |
| Las brechas se cierran aparte de las cuadrillas y del maestro de obra, y no se cancelan | `servidor/src/mayores.ts` | Son horas: no tienen que frenar una obra de días                                                 |
| La herrería lleva una mejora por nivel de 3 a 4                                         | 724                       | Obliga a elegir en qué se distingue la tropa                                                     |
| La capilla pasa a iglesia y da de 4 a 12 puntos de lealtad                              | 724                       | Con 12 puntos de más, un sitio arranca más arriba y dura de 10 a 12 horas más                    |
| Comprar todos los géneros con oro alcanza                                               | 721 y 722                 | En la prueba costó 168.000 de oro en la temporada. Si parece fácil, subir las cantidades         |

## Dónde está cada cosa

| Qué                                                     | Dónde                                                                                                                       |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Precios, días y lo que da cada nivel (reglas 720 a 729) | `reglas/mayores.blood`                                                                                                      |
| Las mismas cuentas para el servidor y el navegador      | `reglas/mayores.js`                                                                                                         |
| Empezar, cancelar y los enganches                       | `servidor/src/mayores.ts`                                                                                                   |
| Apurar                                                  | `servidor/src/apuro.ts` y `juego/src/apuro.js`. Cuándo se cumple la hora va en la columna `job.apuro`, 0 si no está apurada |
| El panel y los textos                                   | `juego/src/mayores.js`                                                                                                      |
| Cuántas tiene cada lugar                                | columna `town.grand`, un JSON por lugar. La capilla es el 100 y las brechas de la muralla, el 101                           |

`town.levels` no pasa nunca de 10. Por eso todo lo que ya leía niveles (límite de tropa, puntos, malones, dibujo del pueblo) sigue igual y solo cambia lo que una obra mayor dice que cambia.

## Para el sitio y la lealtad

En `servidor/src/mayores.ts`, cuatro funciones que reciben el pueblo y no leen la base:

| Función                 | Qué devuelve                                                                                                        | Para qué                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `wallsOf(town)`         | Qué parte más de tropa hace falta para cerrar el cerco: de 0,2 a 0,6, con las brechas ya descontadas. 0 sin muralla | Sitio, en `Conquest.moreFor(town)` |
| `breach(town)`          | Abre una brecha y devuelve `true` si la muralla aguantó el golpe. `false` si ya no cuenta                           | Sitio, antes de bajar la zanja     |
| `vaultOf(town)`         | Unidades de cada uno de los cinco recursos que nadie puede sacar del galpón. Los géneros no entran                  | Sitio. Los saqueos ya lo usan      |
| `churchOf(town, enPie)` | Puntos de lealtad de la iglesia, 0 si la capilla no ayuda                                                           | Ya es la causa 15 de la lealtad    |

Cómo lo usa el sitio:

- **Zanja:** `moreFor` en `conquista.ts` es `wallsOf(town)`, la parte de más que espera la regla 551. Si los cañones bajan la zanja del nivel 10, la muralla deja de contar hasta que se arregle. Las obras mayores no se pierden.
- **Brechas:** `batter()` en `asedio.ts` llama a `breach(town)` por cada golpe, con `breaks` de `conquista.ts`. Si devuelve `true`, la zanja no baja. Cambia `town.grand` y no guarda: guarda quien llama, como con los niveles.
- **Pueblo sitiado:** `isBesieged`, en `builders()` de `mundo.ts`, le pregunta al sitio. Mientras dura no se puede empezar a cerrar brechas, y lo que ya estaba en marcha espera a que se vayan, sin perder lo pagado. Lo prueba `servidor/tests/sitio-muralla.test.mjs`.
- **Galpón:** lo que saquea con `plunder()` respeta `vaultOf(town)`. Cuando el pueblo cambia de dueño, todo queda en el galpón.
- **Capilla:** donde se pierde la capilla (`church.lose(id)`), también `raze(town, CHAPEL)` y guardar el pueblo. Sin eso, la próxima capilla empezaría ya como iglesia. Si además había una iglesia en obra, `raze` no borra el trabajo: conviene borrarlo ahí mismo. Si queda, termina sin levantar nada y el registro dice que no se terminó, porque una iglesia necesita su capilla en pie.
- **Obra en marcha:** es un trabajo más de la tabla `job`, con `kind='mayor'`, o `kind='brecha'` si están cerrando brechas. Se va con `DELETE FROM job WHERE town=?`, sin devolver nada, igual que las demás.
