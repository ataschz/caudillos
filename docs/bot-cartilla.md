# El bot de Discord contesta con la Cartilla

`caudi-bot` explica el juego con las páginas públicas de la [Cartilla del caudillo](cartilla.md), las mismas que lee cualquiera en `https://caudillos.xyz/cartilla`. Una página que se publica ya la sabe, sin tocar ni volver a subir el bot.

**El bot está apagado.** `discord/bot/worker.js` no lee Discord ni consulta al modelo, y eso no cambió. Acá está cómo contesta cuando se lo prenda.

## Qué hace con una pregunta

1. Busca en el índice público de la cartilla con las palabras de la pregunta. El título y las palabras de `buscar`, que incluyen las recetas «Cómo hago», valen más que el resumen, y el resumen más que el texto. Una palabra rara vale más que una común.
2. Si la pregunta sigue una charla («¿y el tercero?»), mira también el mensaje al que responde, o los últimos de esa persona y del bot. Pesan menos que la pregunta.
3. Lee hasta 4 páginas, con los números ya puestos, y las pasa a texto simple.
4. El modelo contesta con eso y dice qué página usó. El enlace lo pone el código, y solo si es una de las que leyó.
5. Si ninguna página lo dice, contesta que no lo sabe y deja la duda en #moderación, como antes. En #ideas y #errores queda en el hilo.

Si no aparece ninguna página, tampoco se le manda la lista de la guía de lo que «hoy no está en el juego», y tiene la orden de no asegurar que algo no existe.

Si se cae una página, contesta con las demás y la vuelve a pedir la próxima vez. Solo deja de contestar si falta la principal. Si el índice que tenía guardado nombra una página que ya no está, lo lee de nuevo.

Una página que no entra se corta por partes, primero conserva los números, y avisa que está cortada. Sola entra cualquiera: la más larga tiene unas 4.600 letras, y una prueba falla si alguna pasa de 5.000. Lo que se corta es la tercera o la cuarta, cuando las anteriores ya ocuparon el lugar. Por eso una tabla larga conviene en una página propia, como la de las obras mayores: otra prueba mira que llegue entera cuando preguntan por cualquier edificio.

## De qué mundo son los números

Del que nombre la pregunta («mundo 2», «el x2», «el mundo rápido», «el segundo mundo»), si está abierto. «10 x 2» es una cuenta, no un mundo. Si no, del Mundo 1. Con más de un mundo abierto tiene que decir de cuál habla. Qué mundos hay y en qué día van sale de la misma página pública. De un mundo que no abrió no dice nada, tampoco la fecha.

Lo que empieza más adelante en la temporada no está en lo que lee hasta ese día. Lo tiene solo el servidor del juego: cuando la cartilla avisa que puede haber algo más, el bot le pregunta por ese mundo.

## Qué queda de la guía

De `discord/bot/guia.md` se mandan solo tres partes: «Qué es Caudillos», «Lo que hoy no está en el juego» y «El Discord». El resto no se lee. Si la guía y la cartilla no coinciden, vale la cartilla. La lista está en `STAYS`, en `discord/bot/pensar.js`, y una prueba avisa si cambia un título.

## Seguridad

- Lo que escribe la gente viaja aparte, como datos entre comillas. Las instrucciones y las páginas van en otros mensajes, y las pruebas controlan que no cambien ni una letra con mensajes tramposos.
- Los signos `<` y `>` de la charla se cambian por `‹` y `›`: nadie puede escribir algo que parezca una página.
- El bot no tiene cómo ver cuentas, pueblos ni jugadores. Del juego solo pide `/cartilla`, sus páginas, sus archivos y `/api/dominios/cartilla`, que da lo que ya empezó y si rigen las reglas nuevas. Lo que alguien escribe nunca forma parte de una dirección.
- Los enlaces a otros sitios se borran de la respuesta. Uno a la cartilla en medio de una frase queda como «la cartilla», y el enlace va al final.

Eso limita lo que puede pasar. Que el modelo no se deje convencer se mira leyendo el ensayo.

## Cuánto gasta

Medido sin llamar al modelo: la guía con las 27 preguntas que tenía `preguntas.json`, y la cartilla con las 30 de ahora.

| Por pregunta                        | Con la guía  | Con la cartilla |
| ----------------------------------- | ------------ | --------------- |
| Letras que lee el modelo            | 32.254       | 10.352          |
| Lo más que puede costar             | 407 neuronas | 168 neuronas    |
| De eso, letras que cambian cada vez | unas 250     | unas 6.400      |

La última fila importa: el modelo cobra 50 veces menos por lo que se repite, si se lo preguntaron hace poco. Con una letra cada 3 y respuestas de unas 100 palabras, la cuenta en neuronas da así:

| Costo estimado                            | Con la guía | Con la cartilla |
| ----------------------------------------- | ----------- | --------------- |
| Una pregunta suelta                       | unas 310    | unas 100        |
| Varias seguidas, con lo repetido guardado | unas 25     | unas 65         |

Entonces gasta menos de un tercio cuando las preguntas llegan salteadas, y más cuando llegan pegadas. El gasto real hay que verlo en el ensayo.

La charla tiene un tope. Diez mensajes larguísimos llenos de comillas sumaban 53.142 letras y unas 635 neuronas. Ahora el pedido entero queda en 15.716 letras y 226 neuronas como mucho, con las páginas también al máximo. Si no entra todo, se guardan los mensajes más nuevos. Una charla común va entera.

## Probarlo

```sh
node discord/ensayo.js paginas                 # qué páginas leería para cada pregunta
node discord/ensayo.js paginas "¿cómo fundo?"  # lo mismo con una pregunta tuya
node discord/ensayo.js deepseek                # le pregunta al modelo; necesita ENSAYO_URL
```

Las páginas son las de la carpeta, publicadas o no. Las pruebas están en `discord/tests/cartilla.test.js`. `discord/tests/paginas.json` tiene 280 preguntas con la página que les corresponde. Siempre dice cuáles no la encuentran, y falla si más del 5 % no la encuentra, así una página nueva puede correr a otra sin trabar a nadie. Se arregla sumando palabras a `buscar`, en la página.

## Números

| Qué                                       | Cuánto                 | Dónde      |
| ----------------------------------------- | ---------------------- | ---------- |
| Páginas por pregunta                      | Hasta 4                | `MOST`     |
| Letras de páginas por pregunta            | Hasta 7.500            | `ROOM`     |
| Parecido que tiene que tener la segunda   | 40 % del de la primera | `CLOSE`    |
| Parecido mínimo para leer algo            | 7                      | `LEAST`    |
| Lo que pesa la charla anterior            | 30 % de la pregunta    | `BEFORE`   |
| Por cuánto tiempo guarda qué reglas rigen | 1 minuto               | `FRESH`    |
| Por cuánto tiempo guarda lo que leyó      | 10 minutos             | `KEEP`     |
| Lugar mínimo para sumar otra página       | 900 letras             | `SCRAP`    |
| Lo que ocupa una parte si hay que cortar  | Hasta el 60 %          | `fit`      |
| Letras del último mensaje                 | Hasta 1.500            | `LAST`     |
| Letras del mensaje al que responde        | Hasta 800              | `ANSWERED` |
| Letras de cada mensaje anterior           | Hasta 600              | `EARLIER`  |
| Letras de toda la charla                  | Hasta 4.500            | `TALK`     |

## Cuando llegue el sitio

Sitiar un pueblo todavía no tiene página. Al sumarla hay que poner estas palabras en su `buscar`, y las preguntas en `paginas.json`: sitio, sitiar, sitiado, cerco, cercar, asedio, asediar, rodear, rendir, rendición, tomar un pueblo, socorrer, levantar el sitio. Preguntas: «¿cómo sitio un pueblo?» y «me están sitiando, ¿qué hago?».

También hay que sumarla al [árbol de la guerra](cartilla/arbol-guerra.md), como una rama de «Salir a pelear» que empiece con `{rige pelea}`, y a las causas del [árbol de la lealtad](cartilla/arbol-lealtad.md).

Hay que mirar que «sitio» no traiga esa página cuando alguien habla del sitio web.

## Cómo sabe si las reglas nuevas ya rigen

Se lo pregunta al servidor, en `/api/dominios/cartilla?ver=rige`. Lo decide `stageOf`, en `servidor/src/revision.ts`, con la misma fecha que usa todo el juego (`DOMINIOS_REVISION`). Contesta una sola palabra, igual para todos: nada de ningún jugador ni del mapa, y tampoco cuándo empieza.

| Responde  | Cuándo                           | Qué hace el bot                                                             |
| --------- | -------------------------------- | --------------------------------------------------------------------------- |
| `no`      | No hay fecha, o todavía no llegó | No lee las páginas nuevas. Si le preguntan, dice que hoy no está, sin fecha |
| `rige`    | Desde esa fecha                  | Lee las que dicen `rige: revision`. Las de `rige: pelea` todavía no         |
| `abierta` | 72 horas después                 | Lee todas, y sabe que dentro de una misma facción ya se pueden atacar       |

Cada página dice en su encabezado a qué espera: está en [LEEME.md](cartilla/LEEME.md). Hoy esperan la lealtad, las sequías que se anuncian, los pactos, los géneros, la ropa y las armas, las metrópolis y sus fichas, las dos de obras mayores (piden géneros), tres de los árboles y salir al cruce. De las demás, el bot lee solo los renglones que valen ese día. Cuando llegue la del sitio hay que ponerle `rige: pelea`.

Como otras páginas también nombran esas cosas, el modelo recibe además la lista de lo que ya vale y de lo que todavía no. El estado se guarda un minuto. Si el servidor no responde, el bot no contesta: es mejor que dar reglas equivocadas.

La página pública avisa con un cartel, y le pregunta lo mismo al servidor: está en [cartilla.md](cartilla.md).

## Para reescribir la guía

«Lo que hoy no está en el juego» todavía niega alianzas y conquista. Si llega una página que lo explica, vale la página. Pero si llega una que no viene al caso, el bot todavía puede repetir lo viejo. Se arregla sacando de ahí todo lo que sea una regla del juego.

## Para prenderlo

`round()`, en `discord/bot/ronda.js`, recibe `find: library()` además de la guía. Hay que crear `library()` una sola vez, afuera de la ronda, para que no lea la cartilla de nuevo cada minuto. Antes de prenderlo, la cartilla tiene que estar publicada: sin ella el bot dice que no pudo contestar.
