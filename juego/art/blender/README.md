# Renders

Blender 4.5 LTS, Cycles por CPU. La cámara ortográfica y el sol coinciden con los del juego, por eso los sprites encajan sin 3D en tiempo real.

1. `node fetch.mjs <texturas> <modelos>` baja de Poly Haven (CC0) los recursos a `ph/tex` y `ph/mod`. Corré todo desde el directorio que contiene `work/` (estos archivos) y `ph/`. La portada usa además el cielo `wasteland_clouds_puresky` en `ph/sky.hdr`.
2. `blender -b -P work/bake.py -- s jinete 0 1 2` renderiza cuadros de una tropa, 16 direcciones por cuadro. `-- b comandancia casa` renderiza construcciones y vegetación, incluidas las de `pueblo.py` y las casas y patios del barrio, en `barrio.py` (`-- b rancho1 teja2 horno`). `blender -b -P work/bakev.py -- vaca` renderiza a los vecinos y animales de `vida.py`.
3. `blender -b -P work/icons.py -- peon oro cueros vaqueria posta chasqui puesto atalaya` renderiza íconos. `blender -b -P work/scene.py -- 1760 990 44 portada.png 238` renderiza la portada.
4. Desde la raíz del repositorio: `node tools/atlas.mjs <out>` para el campo de batalla, `node tools/atlas.mjs <out> pueblo` para los pueblos, `node tools/iconos.mjs <out>` `node tools/suelo.mjs <out>/suelo` para el pasto, la tierra y la roca (`suelos.py`) y `node tools/aire.mjs <out>/aire` para juncos, flores, pájaros y humo (`aire.py`).
5. `blender -b -P work/zanja.py` renderiza las estacas, los tramos caídos, los postes de los portones y el ícono de la zanja, y `node tools/zanja.mjs <out>` pone el ícono con los demás. La zanja no lleva renders: se pinta sobre el suelo.
6. Los paneles muestran al peón, el lancero, el fusilero y el jinete con las pinturas de `art/caudillos.png`: `node tools/tropa.mjs` las enmarca en `art/tropa.webp`. No llevan el color de la divisa. Los renders de `iconos.webp` quedan para el mapa, que sí lo necesita.

## El giro del pueblo

Las calles van derechas, en línea con la zanja: `TURN` en `src/plano.js` es 0. Antes estaban giradas 0,3 radianes (17°). Cada edificio lleva el mismo giro en su render, así que uno nuevo se renderiza así:

1. `GIRO=0 COSTADO=-.2 SUELTO=.035 SAMPLES=24 blender -b -P work/bake.py -- b comandancia casa …`. `COSTADO` corre lo de atrás hacia un lado, así se sigue viendo una pared del costado, y `SUELTO` deja a cada uno apenas fuera de línea.
2. `node tools/girar.mjs <out> 0 -.2` lo pone en las láminas en lugar del de antes. Si es nuevo, `node tools/sumar.mjs`.

Las láminas ya comprimidas no se vuelven a comprimir de a poco: mejor todos los edificios juntos. `VITE_GIRO=.3 bun run build` arma las calles como antes, pero las láminas ya no son para ese giro.

En una batalla las obras siguen donde dice `reglas/batalla.blood`, que es donde estaban con el giro de antes. `moved` en `src/plano.js` las lleva a su lugar en el pueblo en paz. El campo también conserva su giro: los surcos, las sierras y las minas están dibujados para él.
