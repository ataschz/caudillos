# Cómo aportar a Caudillos

Gracias por querer sumar algo. Esta guía es corta: cómo levantar el juego, cómo hacer un edificio o una animación, y cómo mandarlo.

Si tenés dudas, preguntá en **#taller**, en el [Discord](https://discord.gg/rmhdMX7Fsk), o abrí un [issue](https://github.com/ataschz/caudillos/issues).

## Antes de empezar

- **Lo que cambia una regla o la vista general se charla antes en un issue.** Por ejemplo: costos, tropas, tiempos, el ángulo de la cámara o dónde va cada cosa en el pueblo. Así no trabajás de más.
- Un arreglo, un edificio más lindo o una animación mejor podés mandarlos directo.
- **Un tema por propuesta.** Dos cosas chicas y separadas se publican antes que una grande.

## Levantar el juego

Necesitás [Bun 1.3](https://bun.sh), Node.js 22 y Git. En Windows, usá WSL.

```sh
git clone https://github.com/ataschz/caudillos.git
cd caudillos
bun install
bun run build
bun run local 8
```

Eso abre el juego entero en <http://localhost:5900>, con un pueblo de prueba y todas las obras al nivel 8. Podés poner del 1 al 10, o nada para empezar de cero. Es un mundo tuyo, que se borra al cerrarlo: no toca el juego de verdad.

Después de cada cambio, repetí `bun run build` y `bun run local`.

Las pruebas necesitan el build y tardan unos minutos:

```sh
bun run test
```

El mapa de carpetas está en el [README](README.md#desarrollo). Los colores, la letra y el estilo del código los acomoda `bun run format`.

## Hacer un edificio

Los edificios son imágenes hechas con [Blender 4.5](https://www.blender.org/download/lts/4-5/), siempre con la misma cámara y el mismo sol. Bajalo del sitio de Blender y descomprimilo: el de algunos sistemas viene sin lo que hace falta para las animaciones. Se modelan con código, para que cualquiera pueda rehacerlos. Buenos ejemplos: [aserradero.py](juego/art/blender/aserradero.py) y [mina.py](juego/art/blender/mina.py).

1. **Prepará el taller** desde la raíz del repositorio, con la carpeta donde descomprimiste Blender. Las texturas son de Poly Haven, libres, y pesan 24 MB:

   ```sh
   export BLENDER=/tu/carpeta/blender-4.5.18-linux-x64/blender
   mkdir taller && cd taller
   ln -s ../juego/art/blender work
   node work/fetch.mjs bark_willow,brick_wall_001,clay_plaster,farm_soil,medieval_wood,rock_face_03,rough_wood,thatch_roof_angled,weathered_planks,white_rough_plaster,worn_plaster_wall
   ```

2. **Modelá la pieza.** Es una función en uno de esos archivos y una línea en `SPR`, al final, con su giro, el ancho, el alto y la altura del centro. Por ejemplo:

   ```python
   def postes(P,M):
       for a in(0,2.1,4.2): rod(M['beam'],P,(.5*cos(a),.5*sin(a),0),(.05*cos(a),.05*sin(a),1.5),.06,.05)
   SPR.update({'postes':(postes,0,2,2.4,.6)})
   ```

3. **Sacale la foto**, desde `taller`. Queda en `taller/out/w/postes.png`. Para probar rápido, poné `SAMPLES=8` adelante:

   ```sh
   "$BLENDER" -b -P work/bake.py -- b postes
   ```

4. **Sumala a la lámina**, desde `juego`. Si son varias, ponelas juntas y separadas por comas: cada vez que se corre, la lámina se vuelve a comprimir.

   ```sh
   cd ../juego
   node tools/sumar.mjs ../taller/out postes
   ```

5. **Ubicala en el pueblo.** En [plano.js](juego/src/plano.js), `WORKSHOPS` dice qué aparece en cada nivel de las obras del campo, y `GIRTH`, cuánto lugar ocupa cada pieza. Mirá que no tape a los vecinos ni los caminos, en los niveles bajos y en el 10.

## Hacer una animación

Las personas y los animales son modelos 3D que también se hacen con código. Lo que tiene que cumplir cada uno está en [docs/figuras.md](docs/figuras.md). Los movimientos de las personas están en [mover.py](juego/art/figuras/mover.py): los del pico, el hacha y la sierra del peón son un buen punto de partida.

Con el taller ya armado, y desde `taller`:

```sh
node work/fetch.mjs brown_leather,denim_fabric,rough_wood,wool_boucle
node ../juego/art/figuras/bajar.mjs fuentes
../juego/art/figuras/hacer.sh $PWD/fuentes $PWD/ph/tex $PWD/figuras "$BLENDER" $PWD/glb peon
node ../juego/art/figuras/revisar.mjs glb
```

La primera vez tarda unos minutos. Después, con `STEP=mover` adelante de `hacer.sh`, rehace solo los movimientos. `revisar.mjs` avisa si algo no cumple. Cuando esté bien, copiá el archivo de `taller/glb` a `juego/public/caudillos/figuras`.

## Dónde va y cuánto puede pesar

Mucha gente juega con el teléfono y datos móviles, así que cada kilobyte cuenta.

| Qué                   | Dónde va                                                                          | Cuánto                                                                 |
| --------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Edificios y objetos   | `juego/public/caudillos/caserio.webp`, con `sumar.mjs`                            | Hasta unos 80 KB más por obra completa, con sus diez niveles           |
| Personas y animales   | `juego/public/caudillos/figuras`                                                  | La carpeta ya está en su tope: mejorá las que hay antes que sumar otra |
| Texturas y materiales | No se suben: se bajan con `fetch.mjs`. `taller` queda afuera del repositorio sola |                                                                        |

A esa lámina le queda poco lugar. Si `sumar.mjs` dice que no entra, mandá la propuesta igual, con el código de la pieza y su foto, y la ubicamos nosotros.

## Mandarlo

Subí tu rama a un [fork](https://github.com/ataschz/caudillos/fork) y abrí un pull request con:

- **Qué cambia**, en pocas palabras. Si una obra crece, una tabla con lo que aparece en cada nivel ayuda mucho.
- **Capturas de antes y después**, con el mismo pueblo y el mismo zoom. Si se mueve, un video corto.
- **Qué probaste y qué no.** Por ejemplo, si no lo viste en un teléfono o con gráficos livianos. Decirlo no resta: nos dice qué mirar.
- **Su página de la Cartilla**, si sumás o cambiás una mecánica: qué es, cómo se hace y los números. Cómo se escribe está en [docs/cartilla/LEEME.md](docs/cartilla/LEEME.md). Sin esa página, el cambio no está terminado.
- **Cuánto pesa** lo que sumaste.
- **De dónde sale lo que no hiciste vos.** Tiene que ser de uso libre, como CC0.

En cada propuesta corren las pruebas; la primera vez las habilitamos nosotros. Después la leemos, la probamos y te contestamos ahí mismo. Lo que se ve en el juego lo aprueba Ata antes de publicarse. A veces corregimos algún detalle nosotros, y tu autoría queda en el historial.

## Permiso y créditos

- **El código** que mandes se publica bajo [AGPL-3.0](LICENSE).
- **El arte** sigue siendo tuyo. Le das al juego un permiso para usarlo, que está explicado en [LICENSE-ARTE.md](LICENSE-ARTE.md#arte-aportado-por-otras-personas).
- **La primera vez que mandes arte**, escribí en tu propuesta: «Acepto el permiso de LICENSE-ARTE.md para mi arte», y cómo querés figurar en los créditos.
