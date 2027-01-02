# El mundo de prueba

Un país aparte donde probar el juego sin tocar a nadie. Corre el código de la
rama que tengas abierta, con una copia del Mundo 1 o con un país inventado,
adelanta el reloj y lo llena de caudillos simulados que juegan con las mismas
órdenes que la gente. Es una herramienta nuestra: nada de esto cambia el juego.

Las formas de usarlo:

- **Una temporada simulada**, para medir: `simulacion/temporada.mjs`.
- **Cuándo termina todo un jugador dedicado**, con un código y con otro:
  `simulacion/dedicado.mjs`.
- **El ensayo del día del cambio**, para saber qué se rompe: `simulacion/cambio.mjs`.
- **Abrirlo en el navegador**, para jugarlo: `simulacion/servir.mjs`.

Hace falta Node 22 y `bun install`. Las órdenes se corren desde la raíz del repo.

## Lo que nunca hace

- No escribe en producción. Solo `traer.mjs` se conecta a algo de afuera, con una
  clave que solo puede leer, y solo si se le pide con `--leer`.
- No despliega. La configuración para Cloudflare está lista y se prueba en seco.
- No guarda nada en el repo. Las copias, los mundos y los resultados van a
  `~/.caudillos-prueba`, con permisos solo para quien lo corre. Se cambia con
  `PRUEBA`, o de a uno con `COPIAS`, `MUNDOS` y `RESULTADOS`.
- No nombra a nadie. Los resultados son totales y los nombres que aparecen en una
  respuesta del servidor se tapan con «…».

**La copia tiene datos de jugadores reales.** No se sube, no se adjunta a un PR y
se borra cuando ya no hace falta.

## La copia

El Mundo 1 deja una copia cada noche. `traer.mjs` la baja:

```sh
node simulacion/traer.mjs           # muestra las consultas, sin conectarse
node simulacion/traer.mjs --leer    # baja la última
```

Pide `CAUDILLOS_D1_LECTURA`, una clave de Cloudflare que solo lea D1, y
`CLOUDFLARE_ACCOUNT_ID`. Las dos se pasan por el entorno, desde Doppler. En
pantalla dice el día, cuántas tablas y cuánto pesa.

Para probar sin datos de nadie se inventa una:

```sh
node simulacion/inventar.mjs --gente 40 --dias 2 --salida copia.json.gz
```

Las demás herramientas toman la última de la carpeta, o la que se diga con
`--copia archivo`. Antes de abrirla con el código de la rama, la abren con el que
la hizo (`--antes`, que de fábrica es `origin/main`), como va a pasar de verdad.

## Simular una temporada

```sh
node simulacion/temporada.mjs --copia --parte 6 --nombre base
node simulacion/temporada.mjs --copia --parte 6 --nombre sin-peaje --sin peaje
node simulacion/informe.mjs base sin-peaje
```

El reloj salta de un suceso al siguiente: lo que tarda es lo que hay para hacer, no
las horas que pasan. Sin `--dias` juega hasta el final de la temporada.

| Opción | Qué hace |
| --- | --- |
| `--copia [archivo]` / `--vacio` | Arranca con una copia o con un país vacío |
| `--dias N` | Cuántos días jugar |
| `--parte N` | Deja en el país a uno de cada N caudillos, para ir más rápido |
| `--llegan N` | Cuántos llegan el día 5; cada día llegan menos |
| `--semillas N` | La misma temporada N veces a la vez, con otra suerte |
| `--semilla N` | Solo esa suerte |
| `--sin a,b` / `--con a,b` | Sin esas conductas, o solo con esas |
| `--conducta archivo` | Suma una conducta que no está en la carpeta |
| `--revision FECHA` | Desde cuándo vale la revisión general (`DOMINIOS_REVISION`), o `copia` para que empiece con la copia |
| `--ritmo` | La gente de la copia entra tan seguido como entró de verdad, no deja de jugar y no llega nadie |
| `--freno X` | Prueba una forma de que tener muchos pueblos cueste más. Está en «Tener muchos pueblos» |
| `--guardar` | Deja el mundo para abrirlo después en el navegador |
| `--detalle` | Suma cuánto tardó cada orden |
| `--exacto` | Sin los atajos de velocidad, para comprobar que dan lo mismo |

Con la misma copia, la misma semilla y el mismo código, sale siempre lo mismo.

**`--parte` tiene un costo.** El país queda con la misma proporción de gente que
ataca y de gente para atacar, pero más lejos una de otra, y los pueblos de verdad
que están solos en su provincia se quedan más solos. Sirve para comparar dos
corridas hechas con la misma parte. Para un número que se va a usar tal cual,
conviene correr con todos.

Cada semilla ocupa un procesador entero. En una máquina compartida, de a una.

### Los jugadores

Hay cuatro clases, en `CLASSES` de `simulacion/jugadores.mjs`: los que casi no
juegan, los que juegan poco, bastante y mucho. Cada una tiene cuántas veces entra
por día, cuántos días se saltea y cuántas cosas hace por visita. A los que vienen
en la copia se les da la clase según los minutos que jugaron.

Todos construyen, mejoran, entrenan, conchaban y cuidan la comida. Encima, cada uno
saca por sorteo sus **conductas**, que están en `simulacion/conductas/`: saquea,
ataca ciudades, comercia, funda, cobra peaje, socorre a un amigo, espía, pacta, vive de los
géneros, hace obras mayores, sitia pueblos ajenos, se defiende de los sitios y deja
guarnición en los otros pueblos que tiene.

Una conducta que usa una orden que el servidor todavía no tiene queda afuera sola, y
el informe lo dice. Cuando esa pieza se una, entra sola.

### Sumar una conducta

Un archivo nuevo en `simulacion/conductas/`. No hay que anotarlo en ningún lado.

```js
export default {
  id: "asalta",
  what: "Asalta las carretas que pasan cerca",
  // Las órdenes que usa. Si el servidor no conoce alguna, queda afuera.
  ops: ["asaltar"],
  // Qué parte de cada clase la tiene.
  chance: { medio: 0.15, fuerte: 0.35 },
  // Lo que hace en cada visita.
  async visit(p) {
    const [t] = p.towns;
    const [cart] = (await p.map()).armies;
    if (cart) await p.order("asaltar", { town: t.id, march: cart[0] });
  },
};
```

`p.now` es lo mismo que ve la página del jugador y `p.order` manda la orden como la
mandaría ella. `p.memo` es un lugar para acordarse de algo entre visitas y `p.rnd`
el azar de ese jugador: nunca `Math.random`, o la corrida deja de repetirse. Si el
servidor dice que no, la conducta sigue y el motivo se cuenta en el informe. Para
probar una sola: `--con asalta`, o `--conducta archivo` sin ponerla en la carpeta.

El ejemplo usa una orden inventada. La de **asaltar carretas** no está escrita.

### Sumar una medida

Igual, en `simulacion/medidas/`. `begin` corre una vez y `day` al final de cada día;
lo que `day` devuelve queda en el resultado. Siempre totales, nunca nombres.

```js
export default {
  id: "oficios",
  what: "Cuántos pueblos tienen cada oficio",
  begin({ memo, world }) {},
  day({ land, memo, now, people, players, world }) {
    return { total: world.all("SELECT COUNT(*) AS n FROM town")[0].n };
  },
};
```

Falta la de **viajes cortados**. Después de escribir una se le agrega su tabla en `simulacion/informe.mjs`. Lo que el servidor ya
cuenta en `annal`, la tabla de las métricas del panel, aparece solo.

## Leer el informe

```sh
node simulacion/informe.mjs base                       # una corrida
node simulacion/informe.mjs base otra                  # dos, lado a lado
node simulacion/informe.mjs base --papel resultado.json  # al lado del modelo en papel
node simulacion/informe.mjs base --salida informe.md
```

Con varias semillas da el promedio. Un «–» es algo que ese código todavía no mide,
no un cero.

- **Quién queda afuera**: cuántos activos se quedaron sin su pueblo, por semana y por
  clase. Es lo que más importa. Con `--papel` va al lado de lo que dio `sitios.py`.
- **Pueblos que cambian de mano**, y cuánta tropa libre tienen los más grandes.
- **Lealtad** por clase de pueblo.
- **Sitios**: cuántos empiezan, cómo terminan y cuánto tardan, según los vecinos del pueblo,
  y quién queda sin nada en cada semana desde que se puede sitiar.
- **Comercio**: precios y volumen, en las ciudades y entre caudillos, y peajes.
- **Sequías**: cuánto tiempo estuvo seca la tierra de los pueblos.
- **El servidor**: errores, las órdenes que se mandaron y por qué dijo que no.

Los números absolutos salen de gente inventada. Sirven para ver si algo se va de
escala y para comparar un cambio con la corrida base, no para predecir qué va a
pasar.

## Cuándo termina todo quien juega mucho

```sh
node simulacion/dedicado.mjs --codigo origin/main --nombre hoy
node simulacion/dedicado.mjs --revision --nombre revision
node simulacion/dedicado.mjs --ver hoy,revision
```

Mide la economía sola: si un cambio hace el juego más fácil o más difícil. Pone a unos
caudillos nuevos que entran 12, 5 o 1 vez por día, no faltan nunca y construyen todo lo que
se puede, en las mismas provincias que la gente de la copia. Dice qué día se quedan sin nada
para hacer, cuándo llegan a la mitad, cuánto da su pueblo por hora y cuántas obras mayores
llevan hechas. «Todo lo que llega a 10» son los niveles de siempre; aparte dice si alguno
termina también las mayores y cuánto tiempo tuvo algo en obra. `--tipos mucho,poco` deja solo
a algunos.

La gente de la copia que sigue jugando está, porque lo que le toca a una provincia puede
depender de cuántos viven ahí, pero no hace nada y nadie ataca a nadie. Por eso terminan
antes que una persona: sirve la diferencia entre dos códigos, no el día exacto. `--codigo`
corre con el código de cualquier commit, `--revision` arranca la revisión con la copia y
`--solos` les quita los géneros de otras regiones y las obras mayores. `--sin-lealtad` y
`--sin-sequias` son la misma temporada como si eso no existiera, para saber cuánto pesa. Todo
con la misma copia, los mismos caudillos y las mismas horas.

Para las obras mayores, `--perfiles` reparte a esos caudillos en tres: economía empieza por
el mercado, guerra por el cuartel y defensa por la zanja. Dice qué día empieza cada uno la
primera, cuántos edificios completa, qué géneros esperó y cuánto oro juntó. `--abasto` supone
que siempre hay quien venda lo que falta, para saber el máximo posible, y `--sin-mayores` es
la misma temporada sin ellas, para restar.

```sh
node simulacion/dedicado.mjs --revision --perfiles --parte 4 --nombre perfiles
node simulacion/dedicado.mjs --revision --perfiles --parte 4 --abasto --nombre abasto
node simulacion/dedicado.mjs --revision --perfiles --parte 4 --sin-mayores --nombre sin
node simulacion/dedicado.mjs --ver perfiles,abasto,sin
```

También lleva las cuentas de cada uno (`simulacion/cuentas.mjs`): de cada 100 que produce,
cuánto se va en comida, sueldos, leña, obras, tropa y géneros, y cuánto se pierde porque el
galpón está lleno. Al final dice cuánto más produciría su pueblo con cada obra mayor
terminada. `--dos` les hace fundar un segundo pueblo apenas pueden, para saber si conviene.
`--gasta` les hace gastar todo lo que sobra en tropa, cañones y géneros: separa lo que se
pierde por no comprar de lo que se pierde porque no hay qué comprar.

### Otras formas de pagar las obras mayores

`simulacion/obras.mjs` cambia los números de las obras mayores en el camino, solo adentro de la
simulación. Sirve para saber qué pasaría antes de tocar una regla:

| Opción | Qué prueba |
| --- | --- |
| `--dos-mayores K` | Dos a la vez; la segunda cuesta K veces más recursos |
| `--por-hora K` | Se paga lo de siempre al empezar y el resto por hora, hasta K veces. Si falta, se detiene |
| `--por-hora K --apuro S` | Lo que se paga por hora es solo para que vaya S veces más rápido. Si falta, sigue a su ritmo |
| `--cortas K` | K veces más cortas y K veces más caras, hasta casi un galpón lleno de cada recurso |

```sh
node simulacion/dedicado.mjs --revision --perfiles --parte 8 --por-hora 6 --nombre hora6
node simulacion/dedicado.mjs --salidas revision,hora6
```

`--salidas` muestra solo lo que cambia de una a otra entre los días 41 y 85. `--primero a,b`
hace que empiecen por las obras mayores de esos edificios, por su número, para saber si
conviene.

## Cuánto aguanta un pueblo sitiado

```sh
node simulacion/sitios.mjs
node simulacion/sitios.mjs --ciudades
```

La primera arma un país chico: un caudillo acampa con la tropa que hace falta alrededor del
pueblo de otro y nadie interviene. Dice en qué hora se subleva y cambia de dueño un pueblo
chico, uno mediano, uno grande y uno al máximo con muralla, con la lealtad en 100 y en 60, en
cuatro casos: con comida, sin comida, con tropa amiga adentro y con los tres vicios. Con
`--pueblo Chico` corre solo ese.

Con `--ciudades` cuenta, en la copia, cuánta tropa tienen las ciudades históricas que se pueden
sitiar al lado de la que les toca, y cómo queda su lealtad en las dos semanas que siguen a la
fecha si quien las tiene entra dos veces por día y no mueve tropa.

Lo que pasa cuando hay gente que sitia, se defiende, negocia y ayuda sale de una temporada:

```sh
node simulacion/temporada.mjs --copia --parte 3 --dias 24 --revision copia --nombre sitios
node simulacion/informe.mjs sitios
```

Ahí está también si los campamentos pasan hambre y cuándo les llega la primera carreta, y «La
guerra como gasto»: las mismas cuentas, de los que sitian al lado de los que no.

Con `--mulas`, `sitios.mjs` dice cuántas mulas pide un sitio según la distancia y el pueblo, y
cuánto se tarda en criarlas. Con `--copia` cuenta además cuántas tienen hoy los pueblos.

Con `--trato` comprueba que la gente inventada sabe negociar: en un pueblo cerrado, con la
lealtad en 40 y sin comida, uno de los dos ofrece un tributo y el otro contesta.

El informe dice cuántos pueblos cambian de dueño, cuántos sitios se levantan, cuánta tropa
pierde quien sitia, quiénes quedan sin nada cada semana y qué tiene el que más juntó.

### Tener muchos pueblos

`simulacion/frenos.mjs` prueba formas de que juntar pueblos cueste más, sin tocar las reglas. La que mejor midió,
`cosecha`, ya está en ellas: ver [lealtad.md](lealtad.md). Cada `--freno` la saca primero, para
comparar contra un juego sin ninguna. Sin `--freno` se juega con la de las reglas.
El primer pueblo de cada uno nunca cambia, y las ciudades históricas tampoco.

| `--freno` | Qué prueba |
| --- | --- |
| `nada` | El juego sin ningún freno, para comparar |
| `lealtad` | Un pueblo de más produce en proporción a su lealtad. Con menos de 30 y sin su guarnición, a las 48 horas se subleva solo |
| `cosecha` | Lo mismo que `lealtad`, pero el alimento que da su tierra no baja |
| `subleva` | Solo se subleva: produce igual que hoy |
| `guardia` | Sin su guarnición pierde medio punto de lealtad por hora, como con un cerco abierto |
| `peso` | La lealtad de todos los pueblos de más cae más rápido: la mitad más por cada uno desde el tercero |
| `junto` | Cada pueblo de más les quita 10 puntos a todos los otros, sin tope, y además vale `lealtad` |

```sh
node simulacion/temporada.mjs --copia --parte 3 --dias 24 --llegan 0 --revision copia --freno nada --nombre hoy
node simulacion/temporada.mjs --copia --parte 3 --dias 24 --llegan 0 --revision copia --freno junto --nombre junto
node simulacion/informe.mjs hoy junto
```

El informe suma «Tener muchos pueblos»: cuántos juntan los diez que más toman, cómo los
pierden, cuánto producen y cuántos puntos sacan los que tienen uno, justo dos, o tres o más.
Quién deja guarnición afuera se sortea, para comparar al que cuida con el que no.

## El ensayo del día del cambio

```sh
node simulacion/cambio.mjs --horas 48
```

Abre la misma copia dos veces: una sigue con el código de hoy y la otra con el de la
rama. Después compara pueblos, tropa, obras, viajes, tratos y batallas en curso, prueba
que cada uno pueda entrar, y dice qué quedó igual (✅) y qué no (❌). Si algo falla,
termina con error.

Un ❌ no siempre es una falla: si la revisión cambia algo a propósito, hay que mirarlo
y anotarlo.

Con `--sin-fecha` la revisión todavía no tiene día: la parte nueva tiene que estar apagada.
Prueba a hacer una obra mayor, secar tasajo, vender en una metrópoli, ofrecer géneros y
pactar, y marca con ❌ lo que igual se puede.

Con `--horas 76` pasan también los tres días de preparación: después de eso la facción ya
no protege.

## Sin fecha, el juego de hoy

```sh
node simulacion/igual.mjs
node simulacion/igual.mjs --copia --parte 8 --dias 1 --tramo 12
node simulacion/igual.mjs --con-fecha
```

Con `DOMINIOS_REVISION` vacía todo tiene que andar como en `main`. Unos caudillos simulados
juegan con el código de `main` y se anota cada pedido con su hora. Después los dos códigos
contestan esos mismos pedidos, desde el mismo mundo y con el mismo reloj, como si la rama se
publicara en ese momento. Los dados dependen de la hora y de quién los tira, así que uno de
más no cambia los otros.

Compara todas las tablas y todas las respuestas, dos veces:

- **De corrido**, para saber si al final es el mismo juego.
- **Por tramos** de unas horas que siempre arrancan del mundo de `main`, para que se vea de
  dónde sale cada diferencia y no lo que arrastra.

Al final prueba cada orden que `main` no conoce. El informe pone arriba las causas, después
lo que cambia el juego y aparte lo que es solo forma del dato, como un campo nuevo vacío.
Termina con error si hay una sola diferencia de juego o un error nuevo del servidor.

`--antes` y `--despues` eligen los dos códigos (`.` es la carpeta, con lo que no está en un
commit), `--dias` cuánto se compara y `--previos` cuántos días tiene el mundo inventado.
Con `--con-fecha` la rama arranca con la revisión prendida: sirve para ver que la comparación
encuentra lo que tiene que encontrar.

El mismo código contra sí mismo tiene que dar cero siempre, con cualquier `--semilla`. Si no,
la falla es de la comparación y no del juego.

El informe lista las órdenes que se compararon y los sorteos que no tienen par en el otro
código.

### Lo que no compara, para mirar a mano el día del ensayo

- **Las batallas y los duelos en vivo.** Van turno a turno con el reloj de la máquina. Sí se
  compara cómo se resuelven solos. A mano: pelear una batalla de cada modo, entrar y salir, y
  dejar una por la mitad.
- **La página.** Acá solo contesta el servidor: si `juego/src` muestra otra cosa con los mismos
  datos, no se entera. A mano: las pantallas del pueblo, el mapa, la tropa, el mercado y las
  charlas, sin fecha, en una computadora y en un teléfono.
- **Las reglas que calcula la página sola**, como los bandoleros del mapa: usa el mismo
  `engine.wasm`, pero nadie mira acá con qué datos lo llama.
- **Las órdenes que los simulados no dan.** La lista está en el informe; las que no figuran ahí
  hay que probarlas a mano o con las pruebas del servidor.
- **El número de cada fila**, que cambia sin que cambie nada más.
- **El correo, los avisos al celular y Google**, que en el mundo de prueba no salen.

## Lo que le cuesta al servidor

```sh
node simulacion/filas.mjs
```

Carga la copia en el mismo programa que usa Cloudflare, sin salir de la máquina, con el
código de antes, y sobre esos datos abre el de la rama. Dice cuánto tarda la primera
respuesta, cuántas filas lee al abrir y cuántas lee un pedido del pueblo y del mapa. Las
filas son las que cobra Cloudflare. Los tiempos dependen de la máquina.

## Los géneros con la copia

```sh
node simulacion/generos.mjs
```

La foto del momento en que empieza la revisión: cuántos pueblos activos tienen un vicio a
mano, a qué distancia del puerto están, cuánto más caro les sale un fusil y cuántos caudillos
gobernaban una metrópoli.

## Todo junto

```sh
node simulacion/conjunto.mjs
node simulacion/conjunto.mjs --solo igual,generos,fecha,cambio,filas
```

Corre, de a una, todas las mediciones de la revisión contra lo que está publicado: la
igualdad sin fecha, los géneros, el ensayo sin fecha y con 76 horas, las filas, la lealtad a
cuatro semanas con el ritmo real, los sitios y la temporada entera de quien juega mucho,
bastante y poco: con el código de hoy, con la revisión, y con la revisión sin lealtad, sin
sequías, sin obras mayores y con géneros de sobra. Tarda
unas cuatro horas y deja todo en `conjunto.md`, en la carpeta de los resultados. Las cinco
primeras tardan pocos minutos.

## Abrirlo en el navegador

```sh
bun run build:game && bun run prueba:armar
bun run prueba --copia --como mucho
```

Queda en `http://localhost:5910` y solo responde a esa máquina. `--como` dice el lugar
de quién ocupa la cuenta de prueba: `mucho`, `bastante`, `poco` o `nuevo`. Con
`--mundo base-1` abre una simulación hecha con `--guardar`.

Mientras está abierto, un número en la terminal adelanta el reloj esa cantidad de
horas. Al cerrarlo con Ctrl+C se borra todo, también la cuenta de prueba.

## En Cloudflare, para verlo desde el teléfono

Está preparado y **no está desplegado**. Es otro Worker, `caudillos-prueba`, con su
base, sus objetos y una llave para entrar. La configuración es
`servidor/wrangler.prueba.jsonc` y no nombra nada de producción.

```sh
bun run build:game && bun run prueba:en-seco
```

Eso lo arma y dice qué subiría, sin subir nada. Lo que mira quien lo vaya a lanzar:

1. Que la corrida en seco diga `caudillos-prueba` y que todo lo que lista sea suyo.
2. Crear la base `caudillos-prueba` y poner su número en la configuración. Con el que
   trae, todo ceros, Cloudflare lo rechaza.
3. Cargar los secretos `PRUEBA_LLAVE`, de 24 letras o más, y `DOMINIOS_AUTH_SECRET`.
   Uno nuevo, no el de producción. Sin la llave no entra nadie.
4. Desplegar siempre con `-c dist-prueba/ssr/wrangler.json`. `wrangler deploy` sin eso
   usa la configuración de producción.

Poner ahí la copia del Mundo 1 saca datos de jugadores reales de la máquina: eso se
decide aparte. Con un país inventado no hace falta.

Al terminar se borran el Worker y la base.

## Las piezas

| Archivo | Qué es |
| --- | --- |
| `simulacion/mundo.mjs` | El servidor de verdad adentro de Node, con su reloj |
| `simulacion/copia.mjs`, `molde.mjs` | Abren una copia con el código que la hizo |
| `simulacion/jugadores.mjs` | Las clases y lo que hace todo el mundo |
| `simulacion/igual.mjs` | Si dos códigos contestan lo mismo |
| `simulacion/conjunto.mjs` | Todas las mediciones, una atrás de otra |
| `simulacion/conductas/`, `medidas/` | Una conducta o una medida por archivo |
| `simulacion/sin-nombres.mjs` | Tapa los nombres en lo que contesta el servidor |
| `servidor/prueba/` | La puerta con llave y el reloj del mundo en Cloudflare |
| `servidor/tests/simulacion.test.mjs` | Que todo esto siga andando |
