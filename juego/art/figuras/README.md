# Figuras con esqueleto

Personas en 3D que cumplen el contrato de `docs/figuras.md`. Todo sale de estos guiones y de fuentes libres.

1. `node bajar.mjs <fuentes>` baja la malla humana de MakeHuman/MPFB (CC0) y las capturas de movimiento de CMU (uso libre).
2. `./hacer.sh <fuentes> <texturas> <trabajo> <blender> <salida> lancero fusilero …` modela, pinta, mueve y escribe los GLB, de a tres figuras. `<texturas>` es la carpeta `ph/tex` que arma `../blender/fetch.mjs` con `brown_leather,denim_fabric,rough_wood,wool_boucle`. Las rutas van completas. Las telas simuladas quedan guardadas en `<trabajo>/telas`. Con `STEP=mover` solo rehace los movimientos.
3. `node revisar.mjs <salida>` comprueba el contrato: triángulos, huesos, atributos, duración, cierre de los ciclos, pies que patinan y peso.
4. `node ver.mjs lancero.glb hoja.png clip=walk n=8 dirs=0,90 h=100` dibuja una hoja de contactos con la cámara del juego.

Para probar un solo movimiento: `python -I mover.py <trabajo> <fuentes>/cmu lancero idle,walk` y después `python -I armar.py <trabajo> lancero <salida>`, con el Python que trae Blender.

Para cambiar solo los movimientos de una figura ya publicada, sin tocar su malla ni su textura: después de `mover.py`, `python -I injertar.py <trabajo> <figura.glb> <salida.glb>`.

## Archivos

- `cuerpo.py`: cuerpo, huesos y pose de descanso. `malla.py`: telas, reducción y oclusión. `pintura.py`: color de cada texel. `ropa.py`: prendas y armas. `figuras.py`: quién viste qué.
- `mocap.py`: lee las capturas. `rig.py`: apoyo de los pies, brazos que alcanzan el arma, poses y telas. `mover.py`: los movimientos de cada figura.
- `estampa.mjs`: el último paso, `node estampa.mjs <entrada.glb> <salida.glb>`. Agranda la cabeza, las manos, las botas y las armas, oscurece hacia los pies y aviva la textura. Va una sola vez por modelo, y también en el caballo.

- `galas.mjs`: lo que la herrería y la facción le suman a una figura. `node galas.mjs <carpeta de figuras>` escribe `gala-<figura>.glb`. Va después de `estampa.mjs`, y de nuevo cada vez que cambia la malla de esa figura.

## Para quien dibuja

- Los huesos descansan alineados con el mundo: cada nodo solo tiene un desplazamiento.
- `TEXCOORD_0`, `COLOR_0`, `WEIGHTS_0` y las rotaciones son enteros normalizados (`normalized: true`). `JOINTS_0` es de un byte.
- En los ciclos el último cuadro repite el primero, así que un ciclo dura `cuadros − 1`.
- El teñido previsto es `textura · mezcla(1, color, COLOR_0.R)`.
- `COLOR_0.G` marca la ropa que lleva el color de cada civil: levita, pollera, camisa y calzoncillo.
- El hueso `arma` tiene traslación propia en `die` y `reload`, porque el arma se suelta de la mano.
- En `jinete` y `caudillo` el `die` dura 1,1 s: el cuerpo se va de costado mientras quien dibuja lo baja del caballo.
- El material se dibuja por las dos caras.
