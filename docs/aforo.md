# Cuántos pelean

Un ejército puede ser del tamaño que quieras, y pelean todos a la vez. Si atacás con 200 a un pueblo con 200, hay 400 en el campo desde el primer segundo. Las reglas están en `reglas/aforo.blood`.

Hasta el 30 de diciembre de 2026 entraban 90 de los que atacan y 110 de los que defienden, y el resto esperaba en una reserva.

| Qué                 | Cómo                                                                                                                                   |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Cómo se forman      | Hasta 110 por bando, en filas de 14, como siempre. Si son más, la línea se ensancha y, si no hay otra forma, las filas van más juntas  |
| Vecinos con lanza   | Sale uno por lanza, mientras haya hombres                                                                                              |
| Batallas de siempre | Las que ya entraban enteras dan el mismo resultado, paso por paso                                                                      |
| Si no dirige nadie  | Se cuentan todos, sin ningún recargo por tamaño                                                                                        |
| Topes que quedan    | Ninguno en la cantidad de soldados. Un puesto sigue teniendo lugar para 45 de guardia, y el límite de tropa de cada caudillo no cambia |

## Cómo se hace

La memoria de la batalla crece con los que van. Para no comparar a cada soldado con todos los demás, el campo se divide en casillas de dos unidades y cada uno mira solo las que tiene cerca. Eso ahorra tiempo y no cambia nada: da lo mismo que mirar a todos.

En la pantalla, el lugar para los cuerpos en 3D y para las estampas también crece. Antes había 640 y 4.096. Con 600 por lado hacen falta 1.265 cuerpos.

## Cuánto cuesta calcularla

Medido en Node con el motor compilado, en una máquina compartida con otros trabajos: los números son más altos que en una libre. Un paso tiene 50 ms.

| Batalla       | Pueblo     | Dura  | Promedio por paso | 99 % de los pasos | El peor | CPU en toda la batalla |
| ------------- | ---------- | ----- | ----------------- | ----------------- | ------- | ---------------------- |
| 87 y 104      | No hay     | 43 s  | 0,8 ms            | 11 ms             | 72 ms   | 0,7 s                  |
| 300 y 300     | No hay     | 70 s  | 1,8 ms            | 13 ms             | 92 ms   | 2,5 s                  |
| 300 y 300     | De nivel 8 | 78 s  | 2,8 ms            | 21 ms             | 207 ms  | 4,4 s                  |
| 600 y 600     | No hay     | 97 s  | 6,1 ms            | 53 ms             | 233 ms  | 11,9 s                 |
| 600 y 600     | De nivel 8 | 106 s | 6,9 ms            | 43 ms             | 281 ms  | 14,5 s                 |
| 1.000 y 1.000 | No hay     | 104 s | 17,3 ms           | 185 ms            | 459 ms  | 35,9 s                 |

Los pasos más lentos son los del lugarteniente, una vez por segundo. Si se van los dos jugadores, el servidor termina la batalla de una sola vez. Cloudflare corta a los 30 s de CPU, y con 1.000 por lado se pasaría: por eso el límite está en 120 s en `servidor/wrangler.jsonc`.

## Cuánto cuesta dibujarla

Tiempo de procesador por cuadro, con todo el combate en pantalla y la cámara lo más lejos posible, en Chromium. Para 60 cuadros por segundo hay 16,7 ms. Los cuadros por segundo salen de esa cuenta: son un techo, porque falta lo que tarde la placa de video. La máquina donde se midió no tiene, y pintar por software no dice nada de una real.

| Batalla   | Gráficos livianos | Gráficos completos  | Cuerpos en 3D | Triángulos |
| --------- | ----------------- | ------------------- | ------------- | ---------- |
| 90 y 110  | 2,3 ms, 60        | 7 a 11 ms, 60       | 201           | 0,34 M     |
| 300 y 300 | 6,0 ms, 60        | 15 a 18 ms, 55 a 60 | 615           | 1,05 M     |
| 600 y 600 | 7,8 ms, 60        | 28 a 41 ms, 24 a 35 | 1.265         | 2,16 M     |

Con gráficos completos y 600 por lado, el dibujo se siente más lento. El juego ya se pasa solo a los livianos cuando no llega. Falta medir en un teléfono y en una computadora con placa de video.

## Quién gana

- **Sin nadie dirigiendo.** En 97 batallas de 120 a 400 por lado, la cuenta acierta quién gana el 85 % de las veces, y en los que quedan vivos se equivoca en 10 puntos de cada 100. En las chicas, de 30 a 88, son 88 % y 11.
- **Con lugartenientes en el campo.** Con ejércitos idénticos y sin pueblo, cuantos más son, más gana el que ataca:

| Por lado | Batallas | Gana el que ataca |
| -------- | -------- | ----------------- |
| 60       | 813      | 33 %              |
| 90       | 629      | 41 %              |
| 120      | 483      | 59 %              |
| 150      | 187      | 61 %              |
| 200      | 515      | 65 %              |
| 300      | 68       | 56 %              |

Una parte parece venir de la fila ancha, la que se arma con más de 110. Con 200 por lado y la fila de 14 de siempre, el que ataca gana el 54 % de 126. Con 90 y con 120 el ancho no cambia nada. El resto sube con la cantidad y no sabemos por qué.

No es el orden en que se mueven los bandos, la distancia a la que arrancan, los lugares para caminos, la emboscada, cuándo sale el que defiende ni la retirada del que ataca: con cada una cambiada por separado, con 200 sigue ganando entre el 59 % y el 68 %.
