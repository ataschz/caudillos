# Las páginas de la Cartilla del caudillo

La cartilla es el lugar del juego que explica todo. Cada archivo de esta carpeta es una página: se ve dentro del juego y en https://caudillos.xyz/cartilla.

**Ningún número se escribe a mano.** Se pide a las reglas, así no se puede desactualizar. Si escribís un número suelto, falla una prueba y te dice en qué renglón.

Para hacer una página, copiá [cabildo.md](cabildo.md) y cambiale el contenido. Para revisarla y leerla como va a quedar:

```
node juego/tools/cartilla.mjs docs/cartilla/cabildo.md
```

## Las partes

```
---
titulo: El Cabildo
grupo: pueblo
resumen: Los vecinos te traen asuntos y vos decidís.
buscar: vecinos, asuntos, decisiones
---

## Qué es

## Cómo hago

### Cómo contestar un asunto

1. Un paso por renglón.

## Números

| Qué | Cuánto |
| --- | --- |
| Entre un asunto y otro | {regla(289, 0) \| horas} |

## Palabras

- **Asunto:** lo que traen los vecinos.

## De dónde sale
```

- **Arriba:** `titulo`, `grupo` y `resumen` son obligatorios. `buscar` son otras palabras con las que alguien la buscaría: las usan el buscador y el bot de Discord, que elige con ellas qué página leer. `orden` es un número para acomodarla dentro de su grupo. Sumá también alguna pregunta de un jugador en `discord/tests/paginas.json`: si a una página no la encuentra ninguna, falla una prueba.
- **Grupos:** `arboles`, `empezar`, `pueblo`, `gente`, `tropa`, `guerra`, `mapa`, `comercio`, `pueblos` (los originarios), `ciudades`, `temporada` y `otros` (charla, ayuda y ajustes).
- **El título y el resumen no llevan números.**
- **«Qué es», «Cómo hago» y «Números» van siempre**, con esos nombres y en ese orden. «Palabras» y «De dónde sale» son opcionales.
- Cada receta es un `###` que empieza con «Cómo», con pasos numerados. Salen solas en la lista «Cómo hago…» de la portada.
- Las «Palabras» van solas al glosario.
- «De dónde sale» se muestra plegado. Dice qué es historia y qué decidió el juego. Es la única parte donde se escriben años a mano.

Se escribe en voseo, con oraciones cortas, sin tecnicismos y sin guiones largos. La página entera tiene que leerse en una pantalla o dos. Si una tabla la hace larga, partila: [las obras mayores](obras-mayores.md) se explican en una página y [su tabla](obras-mayores-tabla.md) va en otra. Con más de 5.000 letras falla una prueba, porque el bot de Discord no la podría leer entera junto con otras. Se pueden usar párrafos, listas, tablas, **negrita** y enlaces a otra página: `[el respeto](respeto)`.

## Los números

Entre llaves va una cuenta y, después de una barra, cómo se dice. Dentro de una tabla la barra se escribe `\|`, como en cualquier tabla.

| Se escribe                              | Se lee                                      |
| --------------------------------------- | ------------------------------------------- |
| `{regla(4, 5)}`                         | 5.750                                       |
| `{regla(289, 0) \| horas}`              | 20 horas                                    |
| `{regla(2, cuartel, 1, 1) \| segundos}` | 2 minutos                                   |
| `{regla(73) \| dias}`                   | 90 días                                     |
| `{regla(472) \| %}`                     | 50 %                                        |
| `{regla(472) \| parte}`                 | la mitad                                    |
| `{1 - regla(37, 0) \| %}`               | 50 %                                        |
| `{regla(470, 0) \| letras}`             | dos                                         |
| `{regla(16, 1, jinete) \| cuantos}`     | ninguno                                     |
| `{precio(cuartel, 1)}`                  | 120 de alimento, 150 de oro y 200 de piedra |
| `{precio(lancero)}`                     | 110 de alimento y 30 de oro                 |

- `regla(número, ...)` pregunta a las reglas de Blood, igual que `rule()` en el código.
- Se puede sumar, restar, multiplicar, dividir y usar paréntesis, `min`, `max`, `redondo` y `entero` (sin los decimales).
- **Los nombres ya valen su número:** `comandancia`, `chacra`, `aserradero`, `mina`, `cantera`, `galpon`, `casas`, `cuartel`, `mangrullo`, `mercado`, `vaqueria`, `posta`, `herreria`, `hospital`, `parque`, `establo`, `zanja` y `oficio` (el de la tierra); `lancero`, `fusilero`, `jinete` y `canon`; `alimento`, `madera`, `oro`, `piedra` y `cueros`; y los [géneros](generos.md), `tabaco`, `aguardiente`, `yerba`, `coca`, `tejidos`, `tasajo` y `efectos`.
- **Los tiempos** (`segundos`, `minutos`, `horas`, `dias`) se acortan solos en un mundo más rápido. Si el tuyo no cambia con el mundo, agregale `fijos`: `{regla(441, 1) | horas fijos}`.
- **Lo que se da, se come o se paga por hora o por día** va con `| por hora` o `| por día`: `{regla(3, 0, 1) | por hora} por hora`. En un mundo al doble de velocidad se lee el doble, que es lo que entra de verdad. El filtro cambia el número y no escribe las palabras: esas van aparte. Con otra forma de decirlo se juntan: `{regla(7) | % por hora}`. Lo que va por el reloj de verdad en todos los mundos, como un sitio, lleva `| por hora fija`. Si falta, la prueba avisa. No va en lo que es una proporción, como «10 % más».
- **Un número que `regla` no da** se lee del código: `{codigo(servidor/apoyo, MOST)}` busca `const MOST = ...` en `servidor/src/apoyo.ts`. Con `juego/` busca en `juego/src`, y con `reglas/` en los archivos de Blood: `codigo(reglas/lomas, PLUNGE)`. Si es una lista, se agrega el lugar: `codigo(servidor/apoyo, LIST, 2)`. Los tiempos del servidor están en milisegundos y se dicen con `ms`.
- **Un número que no es una regla** se marca: «los `{fijo dos}` bandos». Además va en la lista de [juego/tools/fijos.js](../../juego/tools/fijos.js), con qué es: uno nuevo que no esté ahí hace fallar una prueba. Las palabras como «dos», «mitad», «docena» o «media hora» también cuentan como números. Adentro de las llaves tampoco vale una cuenta que no le pregunte nada a nadie, como `{min(50)}`.

## Lo que mira tu pueblo

- `{pide mercado 4}` se lee «mercado en nivel 4». Con la cuenta abierta, al lado dice si lo tenés o cuánto te falta. En vez del 4 puede ir una cuenta: `{pide cuartel regla(10, jinete)}`.
- `{ir cuartel}` es un botón que lleva a esa pantalla. Solo aparece dentro del juego. Sirven las obras y, además, `mapa`, `pueblo`, `charla`, `marcador`, `caudillo`, `cronica`, `menu` y `practica`. Tres son distintos: `fundar` y `faccion` los ve quien juega y todavía no tiene pueblo, y `recuperar` es un enlace para quien lee afuera del juego. **Cada receta lleva uno**, o un `{pide …}`.
- Lo que va entre `::: tuyo` y `:::` solo se ve con la cuenta abierta, y habla de tu pueblo. Ahí `nivel(mercado)` es el nivel que tenés. Hay también:
  - `centro(chacra)`: el nivel de la chacra del centro. De las chacras, los aserraderos, las minas y las canteras puede haber varias, y `nivel` dice la mejor. Fijate cuál mira el servidor, y que el texto diga cuál es.
  - `negocios`: los niveles de todos tus negocios sumados.
  - Frases ya armadas, que van solas: `{mi_lealtad}`, `{mi_tropa}`, `{mis_generos}`, `{mis_ciudades}`, `{mis_mayores}`, `{mis_pactos}`, `{mis_puestos}` y `{mis_viajes}`. Si no hay nada que decir, el cuadro no aparece.

```
::: tuyo
Tu galpón guarda {regla(4, nivel(galpon))} de cada cosa.

:::
```

Si tu mecánica guarda algo del jugador que convenga mostrar, agregalo en `juego/src/situacion.js`: es un renglón. Solo puede ser del que mira, nunca de otro.

## Árboles, tablas por nivel y lo que todavía no llegó

Antes del `:::` que cierra dejá un renglón en blanco. Sin eso, prettier lo mete adentro de la tabla.

Un árbol es una lista con sangría. En la compu se ve como árbol y en el teléfono como lista.

```
::: arbol
- {pide comandancia 1}
  - {pide cuartel 1}
    - [Lancero](tropa)
    - {pide cuartel regla(10, fusilero)}
      - [Fusilero](tropa)

:::
```

Lo que se dibuja solo con las reglas va vacío, sin escribir nada adentro: `::: regiones` es el mapa de lo que da cada tierra, con su lista, y `::: metropolis`, la ficha de cada metrópoli según la época. En una frase, `{tierras tabaco}` dice dónde se hace un género.

Una tabla con un renglón por nivel: `n` va del primero al último.

```
::: niveles 1 10
| Nivel | Guarda |
| --- | --- |
| {n} | {regla(4, n)} |

:::
```

**La cartilla no cuenta sorpresas.** Lo que empieza más adelante en la temporada va entre estas marcas, y no aparece hasta ese día en ese mundo:

```
::: desde regla(72, 12)
Desde hoy, tal cosa.

:::
```

Si la página entera tiene que esperar, va arriba: `desde: regla(72, 12)`.

Hasta ese día no viaja en el juego ni en las páginas públicas: lo tiene solo el servidor, que responde como si no existiera. Otra página no la puede enlazar si no es adentro de un `desde`, porque el enlace ya la nombra. Ojo con lo que no se puede tapar: esta carpeta está en un repositorio público.

Lo que **deja** de valer un día va entre `::: hasta regla(72, 12)` y `:::`. Con `::: hasta 0` se lee solo mientras el servidor no contestó, por ejemplo sin conexión.

**Lo que espera a la revisión general** se puede leer igual, pero avisa que todavía no rige. Si es la página entera, va arriba:

- `rige: revision` si vale desde la fecha de `DOMINIOS_REVISION`, como los pactos o los géneros.
- `rige: pelea` si vale desde las 72 horas siguientes, cuando se abre la pelea dentro de la facción, como salir al cruce.

Hasta entonces la página lleva arriba un cartel, «Todavía no rige», y el bot de Discord no la lee. El cartel no dice la fecha, y ninguna página tiene que decirla.

Si es una parte de una página de siempre, se marca al principio del renglón. Hasta ese momento no se ve:

```
{rige revision} Con quien tenés un [pacto](pactos) es igual.

{hasta pelea} Con tu facción no te peleás.

- {rige revision} Un renglón de una lista, con lo que cuelga de él

| Qué | Cuánto |
| --- | --- |
| {rige revision} Un renglón de una tabla | {regla(531, 0)} |

### {rige pelea} Cómo detener un chasqui
```

`hasta` es lo contrario: se lee hasta que empieza. En el encabezado de una tabla, la marca vale para toda la tabla.

Una prueba avisa si una página nombra algo de la revisión, o le pregunta a una de sus reglas, y no dice a qué espera. Las palabras y las reglas que mira están en `NEWS`, en `juego/tools/cartilla.mjs`: **una mecánica nueva de la revisión se suma ahí**. Lo que no espera a esa fecha no lleva nada.

**Tampoco se adelanta la Crónica.** «De dónde sale» no nombra un hecho que es el título de un capítulo, ni su fecha: se cuenta en general. Hay una prueba que mira los títulos.

## Desde el juego

- Un «?» que abre una página: `bookLink("cabildo")`, de `juego/src/ayuda.js`.
- El enlace para compartir es `https://caudillos.xyz/cartilla/cabildo`, con el nombre del archivo. En la charla se abre sin salir del juego.
