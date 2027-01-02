# Caminos, rutas y pasos de río

Los ríos grandes se cruzan solo por un paso, y salir del camino cuesta. Por eso importa por dónde se va, y al mandar algo se puede elegir.

Las cuentas están en `reglas/caminos.blood` (reglas 600 a 609) y son las mismas en el servidor y en el navegador. Para engancharse desde otra pieza, está [caminos-interfaz.md](caminos-interfaz.md).

## Qué cambia

- **Ríos.** Un arroyo se cruza por cualquier lado. Un río grande, solo por un paso: un vado, un paso de canoas o un puente. Las tres clases cambian el nombre y el dibujo, nada más. Vale para tropa, carretas, cañones, expediciones y chasquis.
- **Cordillera.** También se cruza solo por sus pasos.
- **Malones y bandas.** Cruzan por donde quieren, como antes.
- **Fuera del camino** se va más lento, y de los que van a pie o a caballo se pierden algunos.
- **Temporales.** Un vado crecido demora, igual que antes. Ahora se cuentan los ríos que el viaje cruza de verdad.
- **Fundar.** Nadie puede fundar encima de un paso. Al lado, sí. Los pueblos que ya estaban se quedan.

Todo esto empieza el día de la revisión. Hasta entonces las rutas y los tiempos son los de siempre: ver [pasos.md](pasos.md).

## Los pasos

Hay 219:

| Dónde                          | Pasos | Uno cada, más o menos |
| ------------------------------ | ----- | --------------------- |
| Ríos con vado                  | 150   | 10 casillas           |
| Ríos grandes                   | 21    | 15 casillas           |
| Paraná, Uruguay y otros anchos | 26    | 20 casillas           |
| Puentes                        | 4     |                       |
| En la celda de al lado del río | 9     |                       |
| Cordillera                     | 9     |                       |

Los pone `juego/tools/pasos.mjs`, que se puede volver a correr. En orden:

1. Los que nombran las fuentes, llevados a la celda de río más cercana. La lista está en `juego/tools/pasos-historia.mjs`. Hay **48 con nombre propio**: 41 cruces y 4 puentes que están en la investigación, y 3 que pedían los caminos del juego (Corumbá, el Maule y el Cruce del Plata).
2. Donde un camino viejo cruza un río.
3. Los que faltan, donde el río es más angosto y hay más pueblos cerca.
4. Los que hacen falta para que nadie quede encerrado.

El plan hablaba de unos 60. Los que faltan no se pueden poner: 16 cruces de la investigación son sobre arroyos, que se pasan por cualquier lado (Areco, Arrecifes, Perico, el río Segundo), uno cae en la misma celda que otro, y unos cuantos figuran «sin ubicar». No se inventó ninguno.

Con una carpeta como argumento, deja además un mapa y la lista de dudosos.

El río no ocupa celdas: lo que se cierra es el paso de una celda a la otra. Una celda con río es de una de las dos orillas.

Cinco ríos figuraban como arroyos en los datos y se subieron a mano, porque en la época frenaban: el Tercero y Carcarañá, el Cuarto y Saladillo, el Salí y Dulce, el Pasaje y Salado, y el Desaguadero.

## Cuánto cuesta ir

| Terreno               | A pie, a caballo y chasquis | Carretas y cañones |
| --------------------- | --------------------------- | ------------------ |
| Camino                | 1                           | 1                  |
| Campo abierto         | 2 veces más lento           | 3 veces más lento  |
| Costa, monte y sierra | entre 2,2 y 2,7             | entre 3,3 y 4      |

**La comida** se calcula con lo que tarda el viaje, así que lejos del camino hacen falta más mulas. Cerca no cambia: de 1.145 ataques cortos a bandoleros que hoy no piden mulas, los 1.145 siguen sin pedirlas.

**Los rezagados.** Cada 12 horas fuera del camino se quedan 2 de cada 100. Lo que no llega a un soldado entero se sortea: de 49 que andan 12 horas afuera se pierde uno en 98 de cada 100 viajes. Así da lo mismo ir todos juntos que en grupitos. La mitad se enferma y va al hospital. Los demás vuelven solos a su pueblo. Como mucho, la mitad del ejército, y quien va solo no se pierde. Se cuenta una sola vez, al llegar, y lo dice el parte. Si en el medio pelearon por un paso, cuenta también lo que habían andado antes. No se pierden los cañones, ni la partida que va con el caudillo, ni quien ya está volviendo a casa.

## Elegir por dónde

Al mandar algo aparece «Por dónde», con hasta tres rutas: la más corta, la que menos peaje paga y la que pasa por tierra de aliados. Si dos son la misma, sale una sola. Cada una dice cuánto tarda, cuánto paga, qué ríos cruza, cerca de quién pasa y qué parte va fuera del camino. Solo usa lo que el jugador ya vio.

Se calculan al abrir la orden, en el teléfono, y no en cada paso. Una cuenta corta tarda medio milisegundo y una de punta a punta, unos 3.

- **«Pasar por»** una posta, una ciudad o un paso, hasta 3.
- **Si les cierran el paso:** toman otro camino o vuelven (es lo que hacen si no se dice nada), esperan hasta que abran o vuelven. Los que esperan vuelven a mirar cada hora, hasta 12 horas. Después buscan otro camino y, si no hay, pegan la vuelta. Un puesto que cobra no está cerrado: quien no quiere pagar, o no tiene con qué, toma otro camino, diga lo que diga esta opción.
- **Si el lugar de «Pasar por» está cerrado** y no se llega por ningún otro lado, siguen sin pasar por ahí, y el dueño recibe un parte.
- **Quien vuelve** tarda lo que había andado, sin el tiempo que esperó.
- Se recuerda la última ruta elegida para cada destino, en el navegador.
- **Los envíos programados** la guardan y salen siempre por ahí.
- **Un chasqui** le puede llevar otra ruta a una tropa o a unas carretas en camino. Si ya dejaron atrás el lugar, el juego lo dice y el chasqui no sale. «Que pasen por acá» suma un lugar y deja todo lo demás como estaba.

Los chasquis y los víveres de un puesto van siempre por la más corta.

## Cuánto le cuesta al servidor

Buscar una ruta es lo más caro que puede pedir un jugador. Por eso el servidor guarda las últimas 200, por origen, destino y elección, revisa primero lo que no cuesta nada, y hay un límite aparte: **90 puntos por minuto y por persona**. Desviar a alguien, salir al cruce y mandar víveres a una columna valen siempre 5; las demás órdenes que buscan un camino, 1. Desde la fecha, las que valen 1 cuentan además lo que buscaron de verdad, a 0,3 por búsqueda y solo por lo que pase de ese punto: un viaje con tres «Pasar por» hace 4 búsquedas y vale 1,2. También cuentan perseguir un malón y recaudar. Lo que ya estaba guardado no suma, y una orden rechazada, sí. Quien se pasa espera para mandar a alguien. Lo demás del juego no se frena.

## Qué se revisa

`juego/tests/encierro.test.js` falla si:

- algún lugar donde se puede fundar queda sin ruta a las ciudades;
- alguna provincia tiene menos de dos salidas;
- las ciudades dejan de estar unidas, o el rodeo es mucho más largo que la línea recta;
- cerrar un solo paso deja a alguien encerrado;
- con un paso cerrado, a algún pueblo o ciudad a 1 o 2 celdas no se puede entrar desde su misma orilla.

## Qué medimos

`servidor/tools/medir-caminos.js` compara los viajes de una copia del mundo con el motor anterior y el nuevo. Solo escribe totales. Con la copia del 1 de enero de 2027:

| Viajes                | Cuántos | Sin ruta | Cruzaban donde no hay paso | Cambian de ruta | Tardan, en promedio | La mitad, hasta |
| --------------------- | ------- | -------- | -------------------------- | --------------- | ------------------- | --------------- |
| Envíos programados    | 43      | 0        | 16                         | 31              | 77 % más            | 72 % más        |
| Carretas en camino    | 53      | 0        | 15                         | 43              | 47 % más            | 21 % más        |
| Ejércitos y refuerzos | 6       | 0        | 1                          | 4               | 29 % más            | 19 % más        |
| Tropa que vuelve      | 6       | 0        | 1                          | 2               | 45 % más            | 50 % más        |
| Chasquis              | 84      | 0        | 25                         | 63              | 44 % más            | 44 % más        |
| **Todos**             | **192** | **0**    | **58**                     | **143**         | **52 % más**        | **42 % más**    |

«Sin ruta» cuenta los que no tendrían por dónde ir. De los 181 soldados en viaje no se habría rezagado casi ninguno: los viajes de hoy son cortos.

## El día del cambio

- **Lo que ya está en camino** conserva su ruta y su hora de llegada, aunque cruce un río sin paso. Tampoco pierde rezagados. La vuelta, que se calcula al llegar, ya va por los pasos.
- **Los envíos programados** siguen, también los que traen cosas de una casa de comercio. El próximo viaje sale por la ruta nueva. Ninguno se corta, pero casi todos tardan más, y las carretas quedan ocupadas más tiempo. Ese día cada dueño recibe un parte con el camino nuevo y lo que tarda cada uno.
- **Un envío no sale si el anterior sigue en viaje.** Espera a la próxima salida, y avisa una sola vez. De los 43 de la copia, 6 tardan más que su propia frecuencia.
- **Pueblos a los dos lados de un río:** siguen unidos por el paso más cercano.
- **Bandoleros:** ocho campamentos estaban sobre un paso y se van. Quien ya iba para ahí los encuentra y pelea: ver [pasos.md](pasos.md).
- **Pueblos y puestos encima de un paso** (3 y 3) se quedan.

## Dónde me aparté del plan

- **El barro se cuenta al salir.** Un temporal que empieza después no demora a quien ya está en viaje, y un vado que crece no dispara lo de «si el camino se cierra en viaje». El plan dice las dos cosas: que un vado crecido solo demora, como hoy, y que si crece un vado el envío espera, rodea o vuelve. Quedó lo primero, que es lo que ya hacía el juego: un vado crecido no se cierra, y lo que ya salió no cambia.
- **Los pasos con nombre son 48 y no 60**, por lo que dice la sección «Los pasos».
