# Lo que cuestan las obras

Hay dos reglas: una obra del campo no pide el recurso que da, y cada edificio del pueblo pide solo dos o tres recursos. La comandancia es la única que pide un poco de casi todo.

## Las obras del campo

Mejorar una obra que da un recurso no pide ese recurso. La chacra no pide alimento, el aserradero no pide madera, la mina no pide oro, la cantera no pide piedra y la vaquería no pide cueros. Los precios están en [reglas/mundo.blood](../reglas/mundo.blood).

**Los números son una decisión del juego**, no un dato histórico.

### Por qué

- Así se lee solo: si te falta oro, mejorás la mina.
- Quien se queda sin un recurso puede mejorar lo que lo da, salvo una veta agotada. Antes, con cero de oro no se podía mejorar la mina.

### Los números

Lo que pedía del recurso propio se repartió entre los otros que ya pedía, en proporción. El total no cambia. Nivel 1, y cada nivel cuesta 1,58 veces el anterior:

| Obra       | Total | Antes: alimento, madera, oro, piedra | Ahora         |
| ---------- | ----- | ------------------------------------ | ------------- |
| Chacra     | 200   | 30, 70, 50, 50                       | 0, 80, 60, 60 |
| Aserradero | 180   | 50, 40, 40, 50                       | 65, 0, 50, 65 |
| Mina       | 260   | 60, 80, 40, 80                       | 70, 95, 0, 95 |
| Cantera    | 210   | 50, 80, 60, 20                       | 55, 90, 65, 0 |
| Vaquería   | 210   | 50, 0, 80, 80                        | igual         |

En los niveles altos cada recurso se redondea a 5 por separado, así que el total puede variar hasta 10.

Lo que se paga es al encargar la obra. Si se cancela, vuelve la mitad ([espera.md](espera.md)). Las que ya estaban en marcha siguieron igual.

### Cómo se midió

Con las reglas del juego, incluidas las minas que se agotan: la gente que llega, come y cobra, la leña, el tope del galpón y dos obras a la vez. Son 24 órdenes de obras distintos, los mismos antes y después. Todos empiezan por aserradero, mina y cantera, y siguen los consejos del juego con las obras cercanas cambiadas de lugar. Si no alcanza para una obra, se hace otra de las cinco que siguen.

| Pueblo                          | Mira cada | Hora de la obra 10 | De la 20  | De la 40    | Obras al día 3 | Al día 7      |
| ------------------------------- | --------- | ------------------ | --------- | ----------- | -------------- | ------------- |
| Primero                         | 10 min    | 1,2 → 1,2          | 8,0 → 8,0 | 20,2 → 20,4 | 109,6 → 108,6  | 157 → 157     |
| Primero                         | 2 h       | 8 → 8              | 18 → 18   | 38,1 → 38,1 | 72 → 72        | 152,9 → 152,9 |
| Primero                         | 6 h       | 24 → 24            | 54 → 54   | 114 → 114   | 24 → 24        | 56 → 56       |
| Segundo, en pampa con poca mina | 10 min    | 0,7 → 0,7          | 1,5 → 1,5 | 26,4 → 30,1 | 49,4 → 47,8    | 77,2 → 74,1   |
| Segundo, en pampa con poca mina | 2 h       | 8 → 8              | 18 → 18   | 43,6 → 50,9 | 45,4 → 43,9    | 75,0 → 71,7   |
| Segundo, en pampa con poca mina | 6 h       | 24 → 24            | 54 → 54   | 114 → 114   | 24 → 24        | 55,7 → 55,4   |

- **El arranque no se frena.** Con lo que se recibe al empezar se pagan las mismas ocho primeras obras de los consejos, antes y después. El primer pueblo tiene siempre la misma tierra, también en la pampa.
- **La piedra pasa a ser lo que más falta**, y el oro falta menos. Solo lo nota quien entra a cada rato: siguiendo los consejos al pie de la letra, la obra 20 llega a las 9,4 horas y no a las 8,9, y la 40 a las 24,7 y no a las 23,5.
- **Donde más se siente es en un segundo pueblo en la pampa**, con una mina y una cantera solas y rindiendo una parte: tiene un 4 % menos de obras a la semana. No se traba, y el primer pueblo le puede mandar piedra.
- **Con mucha tropa para alimentar mejora**, porque la chacra ya no pide alimento.

Probamos otros repartos con el mismo total, cargando más madera y menos piedra. En la pampa con monte ayudan, pero en la que tiene un solo aserradero frenan más que este. Por eso quedó el reparto parejo.

#### Con la mina o la cantera agotada

Un pueblo con todo en el mismo nivel, que entra cada 2 horas y consigue en el mercado lo que le falta. «Cambiado» es lo que entrega en 12 días para terminar las mismas obras.

| Nivel | Agotada    | Hora de la obra 20 | De la 40    | Cambiado          |
| ----- | ---------- | ------------------ | ----------- | ----------------- |
| 4     | Ninguna    | 18,4 → 18,4        | 40,0 → 39,9 | 35.652 → 47.669   |
| 4     | La mina    | 19,8 → 20,2        | 50,8 → 51,7 | 153.966 → 169.141 |
| 4     | La cantera | 20,5 → 20,5        | 52,8 → 54,0 | 193.642 → 214.398 |
| 4     | Las dos    | 27,6 → 29,2        | 80,1 → 82,9 | 263.421 → 285.597 |
| 7     | La mina    | 34,4 → 35,1        | —           | 108.729 → 119.587 |
| 7     | La cantera | 35,0 → 35,4        | —           | 134.419 → 149.208 |
| 7     | Las dos    | 51,2 → 51,7        | —           | 183.605 → 199.372 |

Tarda hasta un 6 % más y entrega entre un 8 y un 11 % más en el mercado. Ninguno se queda trabado.

La cuenta no mira ataques, tratos con otros, eventos ni el entrenamiento de tropa.

## Los edificios del pueblo

Desde el 2026-12-29 cada edificio pide dos o tres recursos, en todos los niveles y con el mismo costo total. Antes pedían cuatro o cinco. La idea salió de un jugador en el Discord. Lo ya construido y las obras en marcha quedaron como estaban.

Nivel 1, y cada nivel cuesta 1,58 veces el anterior:

| Edificio             | Total | Antes: alimento, madera, oro, piedra, cueros | Ahora               |
| -------------------- | ----- | -------------------------------------------- | ------------------- |
| Galpón               | 270   | 40, 100, 50, 80, 0                           | 0, 130, 0, 140, 0   |
| Casas                | 220   | 50, 80, 40, 50, 0                            | 110, 110, 0, 0, 0   |
| Cuartel              | 470   | 100, 110, 100, 110, 50                       | 120, 0, 150, 200, 0 |
| Mangrullo del pueblo | 380   | 50, 140, 60, 130, 0                          | 0, 200, 0, 180, 0   |
| Mercado              | 380   | 80, 90, 120, 60, 30                          | 110, 110, 160, 0, 0 |
| Posta                | 290   | 60, 90, 60, 50, 30                           | 130, 90, 0, 0, 70   |
| Herrería             | 370   | 60, 110, 90, 90, 20                          | 0, 110, 120, 140, 0 |
| Hospital             | 400   | 100, 80, 100, 90, 30                         | 140, 0, 130, 130, 0 |
| Parque de artillería | 670   | 100, 160, 170, 180, 60                       | 0, 160, 240, 270, 0 |
| Establo              | 340   | 60, 110, 60, 70, 40                          | 100, 150, 0, 0, 90  |
| Zanja y palo a pique | 310   | 80, 140, 30, 40, 20                          | 120, 150, 0, 0, 40  |
| Cada negocio         | 360   | 60, 100, 90, 80, 30                          | 120, 110, 130, 0, 0 |
| Comandancia          | 460   | 110, 140, 80, 130, 0                         | igual               |

Qué pide cada uno es **una decisión del juego**, con un sentido pero sin fuentes: madera y piedra para el galpón y el mangrullo, comida para los caballos de la posta y el establo, cueros para los aperos y para atar las estacas, oro para el hierro y los cañones que se compran afuera.

### Cómo se midieron los edificios

El mismo método, con afueras, negocios y los edificios nuevos, por eso los números no se comparan con los de arriba. Son 24 órdenes de obras, 36 en el segundo pueblo. Hora de la obra 40 y obras hechas a los 7 días:

| Pueblo                 | Entra cada | Hora de la obra 40 | Obras al día 7 |
| ---------------------- | ---------- | ------------------ | -------------- |
| Primero                | 10 min     | 19,2 → 18,3        | 250 → 255      |
| Primero                | 2 h        | 38,1 → 38,1        | 168 → 168      |
| Primero                | 6 h        | 114 → 114          | 56 → 56        |
| Segundo, con poca mina | 10 min     | 32,8 → 13,8        | 76 → 80        |
| Segundo, con poca mina | 2 h        | 50,3 → 47,9        | 72 → 75        |
| Segundo, con poca mina | 6 h        | 120,6 → 120,6      | 54 → 54        |

- **La piedra sigue siendo lo que más falta, pero menos.** En el segundo pueblo, entrando cada 2 horas, traba 14,2 horas por día y no 15,6. La madera traba 5,3 y no 4.
- **Lo que se recibe al empezar paga las mismas ocho primeras obras** de los consejos.
- **Con la mina o la cantera agotada**, quien comercia hace las mismas obras en el mismo tiempo, y quien no comercia hace de 2 a 4 más en 12 días.
- **Los pueblos que ya estaban casi no lo notan.** Con lo que tenían guardado ese día, podían pagar entre el 79 y el 95 % de las ampliaciones de edificios, según el tamaño: uno o dos puntos menos que antes.
- **Se pierde algo:** los cueros se usan la mitad, y el parque de artillería pide galpón 8, y no 7, para llegar al nivel 10.

Se probó con siempre dos recursos, y la piedra trababa más. También hacerlo solo hasta el nivel 3: rinde menos, y en el 4 cada edificio empezaría a pedir cosas nuevas sin razón a la vista.

## Cuánto tardan los últimos niveles

Cada nivel tarda 1,86 veces más que el anterior. Los niveles 8, 9 y 10 tardan además 4, 7 y 12 veces eso ([reglas/obras.blood](../reglas/obras.blood)). Hasta el nivel 7 todo sigue igual. La comandancia acelera un 4 % por nivel, también en esos tres. Es **una decisión del juego**.

Con la comandancia en 10, según la obra: el nivel 8 tarda de 3 a 8 horas; el 9, de 9 a 27; el 10, de 28 a 85. En el mundo x2, la mitad.

**Por qué.** Se jugaron 90 días con el servidor de verdad, sin que nadie ataque. Día de la última obra:

| Cuánto más tardan (8, 9, 10) | Entra 16 veces por día | Entra 4 veces por día |
| ---------------------------- | ---------------------- | --------------------- |
| Como antes                   | 11                     | 26                    |
| 3, 5 y 8 veces               | 36 a 38                | 45 a 47               |
| **4, 7 y 12 veces**          | **48 a 50**            | **57 a 60**           |
| 5, 10 y 18 veces             | 59 a 69                | 72 a 75               |

- Con obras largas, entrar más seguido ayuda menos. Al día 14 la distancia era de 310 niveles contra 173, y pasa a ser de 224 contra 170.
- **Lo que no arregla:** con el galpón lleno y obras de días, sobra producción. Lo que apura el Cabildo, 3 horas, pesa menos en esas obras.
- Una obra empezada conserva su hora de final. La que esperaba desde antes del cambio empieza con el tiempo de antes: lo recuerda la columna `before` de `espera`.
