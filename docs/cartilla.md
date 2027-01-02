# La Cartilla del caudillo

Explica cada mecánica: qué es, cómo se hace y con qué números. Está en el menú del juego y en `https://caudillos.xyz/cartilla`, sin cuenta. Cómo se escribe una página está en [cartilla/LEEME.md](cartilla/LEEME.md).

## Qué tiene

| Parte             | Qué es                                                                                                                                                     |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Páginas           | 75, en 12 grupos, una por archivo en `docs/cartilla`                                                                                                       |
| Árboles           | Obras, tropas, gente, lealtad, géneros, ciudades, guerra y diplomacia. En la compu se dibujan hacia la derecha, y en el teléfono son una lista con sangría |
| Cómo hago…        | 130 recetas con pasos. Dentro del juego, un botón lleva a la pantalla donde se hace                                                                        |
| Mapa y fichas     | Qué género da cada tierra, con su mapa, y la ficha de cada metrópoli como está hoy. Se dibujan solos con las reglas: `juego/tools/laminas.mjs`             |
| Palabras          | El glosario, que se arma solo con las de cada página                                                                                                       |
| De dónde sale     | La base histórica, plegada                                                                                                                                 |
| La Crónica        | Al pie de cada página, un enlace a la Crónica. Muestra hasta donde llegó la partida                                                                        |
| Búsqueda          | Sin acentos ni palabras justas. Mira el título, otras palabras con las que se buscaría, las recetas y el texto                                             |
| Los «?» del juego | Los que había dicen además «Más en la cartilla». Cada obra, negocio, aviso y lugar del mapa que tiene página lleva un «?» al lado del nombre               |

## Los números salen de las reglas

Ninguna página tiene números escritos: dice `{regla(289, 0) | horas}` y al leerla se le pregunta a las reglas, las mismas que usa el servidor. Los pocos que no están en Blood se leen del código.

`juego/tests/cartilla.test.js` falla si una página:

- tiene un número a mano, también en letras («dos», «la mitad», «media hora»);
- dice algo por hora o por día sin el filtro que lo cambia en un mundo más rápido;
- nombra un capítulo de la Crónica que todavía no salió;
- le pregunta a una regla que ya no da nada;
- nombra algo de la revisión y no dice que espera;
- tiene una receta sin un botón que lleve a donde se hace;
- enlaza a una página que no existe o tiene un guion largo.

Un número fijo, como «los dos bandos», se marca con `{fijo dos}`, y va en la lista de `juego/tools/fijos.js` con qué es. Uno nuevo hace fallar la prueba, y los que se pueden comprobar en el código se comprueban. Lo que se dice con palabras, como quién le gana a quién, se controla aparte en la misma prueba. Para revisar las páginas sin correr todo: `node juego/tools/cartilla.mjs`.

Si una página se rompe igual, el número que falta se lee «…» y el resto de la página anda.

## Lo que mira de tu pueblo

Con un pueblo abierto, al lado de cada requisito dice «ya lo tenés», «tenés 3» o «te falta», con una marca además del color, y algunas páginas suman un cuadro «Lo tuyo». Sale del pueblo que está en pantalla y de tu caudillo, sin pedirle nada nuevo al servidor (`juego/src/situacion.js`). Nunca hay datos de otro jugador. En una batalla o en la práctica se leen solo las reglas.

## Cada mundo con sus tiempos

Dentro del juego los tiempos son los del mundo que se juega, y abajo dice cuál. Lo que se da o se paga por hora también: en un mundo al doble de velocidad, una obra que da 70 por hora da 140. En la dirección pública son los del Mundo 1. Cuando `DOMINIOS_DOBLE` tenga fecha en `servidor/wrangler.jsonc` y haya llegado, aparece un selector para ver los del Mundo 2. Esa fecha se lee al armar el sitio: si se cambia solo en el panel de Cloudflare, las páginas públicas no se enteran.

## Sin sorpresas

Lo que empieza más adelante en la temporada se marca con `desde` y no aparece hasta ese día en ese mundo. Ni el juego ni las páginas públicas lo llevan adentro, porque lo que se baja se puede leer. Lo tiene solo el servidor, que lo da cuando llega el día: antes responde lo mismo que si no existiera, sin decir la fecha. El sitio sabe únicamente si tiene que preguntar. Hoy lo usa «Las metrópolis, una por una»: cada ficha vale de una época a la siguiente, así que la página se escribe sin ninguna y el servidor da las de hoy. El Restaurador y la Coalición se cuentan desde el principio porque el Marcador ya los anuncia desde el primer día.

## Lo que todavía no rige

Lo que trae la revisión general se puede leer desde antes, pero nadie lo puede confundir con lo de hoy. Una página entera lleva arriba «Todavía no rige», y también al lado del nombre en la tapa y en la búsqueda. En una página de siempre, el renglón que espera no se ve hasta que empieza. Nunca dice la fecha.

Quién lo decide es el servidor, con la misma fecha que usa todo el juego. Adentro del juego ya viene con el pueblo. La página pública se escribe como si nada rigiera, pregunta en `/api/dominios/cartilla?ver=rige` al abrirse y se acomoda sola, así que no hay que volver a publicar ese día. Si no le contestan, queda el cartel: avisar de más es mejor que contar una regla que no está. Cómo se marca cada cosa está en [LEEME.md](cartilla/LEEME.md).

## Cuánto pesa y qué queda sin conexión

- Dentro del juego se baja al abrirla por primera vez: unos 75 KB comprimidos, con todas las páginas.
- Cada página pública pesa unos 22 KB sin comprimir y se lee sin JavaScript. La búsqueda se baja al tocar el buscador.
- Lo que se leyó, adentro o afuera, queda guardado en el navegador y se abre sin conexión. De cada página hay una sola copia, la última, aunque el enlace haya venido con algo agregado. La pantalla de «No hay señal» ofrece leerla si hay algo guardado. Con conexión siempre se pide la versión nueva.

## Enlaces

Cada página tiene el suyo: `https://caudillos.xyz/cartilla/fundar`. Pegado en la charla, se abre sin salir del juego. «Abrir en el juego», en la página pública, entra y la muestra con tu pueblo.

## Dónde está cada cosa

| Archivo                     | Qué hace                                                                    |
| --------------------------- | --------------------------------------------------------------------------- |
| `docs/cartilla/*.md`        | Las páginas                                                                 |
| `juego/tools/cartilla.mjs`  | Las lee, avisa qué está mal y las suma al juego                             |
| `juego/tools/laminas.mjs`   | Dibuja el mapa de las tierras y las fichas de las metrópolis                |
| `juego/tools/fijos.js`      | Los números que ninguna regla da, uno por uno                               |
| `juego/src/rige.js`         | Qué se lee y qué no según hasta dónde llegó la revisión                     |
| `juego/src/hojas.js`        | Le pregunta los números a las reglas y busca                                |
| `juego/src/cartilla.js`     | Abre los enlaces dentro del juego. Es lo único que se baja siempre          |
| `juego/src/estante.js`      | La pantalla del juego                                                       |
| `juego/portada/cartilla.js` | Arma las páginas públicas; `lector.js` es lo que hacen además de leerse     |
| `juego/portada/imprenta.js` | Cómo se escribe una página pública, para el sitio y para el servidor        |
| `servidor/src/cartilla.ts`  | Da lo que empieza durante la temporada, recién ese día                      |
| `juego/public/avisos.js`    | Guarda lo leído para cuando no hay conexión                                 |
| `discord/bot/cartilla.js`   | Elige qué páginas lee el bot de Discord: [bot-cartilla.md](bot-cartilla.md) |
