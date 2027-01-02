---
titulo: La zanja y el palo a pique
grupo: pueblo
orden: 70
resumen: Rodea el centro del pueblo y frena a quien ataca, sobre todo si viene a caballo.
buscar: muralla, defensa, empalizada, foso, portón, palos, muro, brecha
---

## Qué es

Una zanja alrededor de la comandancia, con {fijo tres} portones. Los tuyos pasan; a quien ataca lo frena. En los primeros niveles se ensancha. Después llegan los palos, que tapan parte de los tiros y obligan a abrir una brecha.

Sirve más con fusileros adentro. Sola no para a nadie.

## Cómo hago

### Cómo aprovechar la zanja

1. Levantala con la {pide comandancia regla(19, zanja)}. {ir zanja}
2. Tené fusileros en casa: son los que más la aprovechan.
3. Si dirigís la defensa, cuidá los portones con lanceros.

### {rige pelea} Cómo cerrar las brechas de la muralla

1. Esperá a que se vaya el ejército que te sitia.
2. Tocá la zanja. Ahí dice cuántas brechas hay y qué pide cerrarlas. {ir zanja}
3. Tocá «Cerrar». No ocupa a tus cuadrillas ni a tu maestro de obra.

### Cómo atacar un pueblo con zanja

1. Entrá por los portones, o llevá [cañones](canones) para abrir una brecha. {ir mapa}
2. No mandes a los jinetes de frente: son los que más la sufren.

## Números

| Qué                          | Cuánto             |
| ---------------------------- | ------------------ |
| Primer nivel                 | {precio(zanja, 1)} |
| Los palos llegan en el nivel | {regla(370)}       |

::: niveles 1 10

| Nivel | Paso que queda a pie    | A caballo               | Si la batalla se resuelve sola, la defensa suma |
| ----- | ----------------------- | ----------------------- | ----------------------------------------------- |
| {n}   | {regla(372, 0, n) \| %} | {regla(372, 1, n) \| %} | {regla(377, n) \| %}                            |

:::

En los duelos y en la práctica no hay zanja.

{rige revision} Del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} son [obras mayores](obras-mayores), que tardan días y piden [géneros de otras regiones](obras-mayores-tabla). La zanja pasa a ser una muralla de adobe. En la batalla frena igual que en el nivel {regla(725, 2)}. Sirve contra un sitio:

::: niveles 1 5

| {rige revision} Nivel | Soldados de más que hacen falta para cercarte |
| --------------------- | --------------------------------------------- |
| {regla(725, 2) + n}   | {regla(724, zanja, n, 0) \| %}                |

:::

{rige pelea} Los cañones de un sitio le pegan primero a la muralla. Cada golpe le abre una **brecha**, que le saca un nivel de efecto. Recién cuando la muralla ya no cuenta, empieza a bajar la zanja. Lo construido no se pierde: las brechas se cierran.

| {rige pelea} Cerrar una brecha | Cuánto                                                                                              |
| ------------------------------ | --------------------------------------------------------------------------------------------------- |
| Pide                           | {regla(726, alimento)} de alimento, {regla(726, madera)} de madera y {regla(726, cueros)} de cueros |
| Tarda                          | {regla(727) / 3600 \| horas}                                                                        |
| Con el pueblo sitiado          | No se puede                                                                                         |

## Palabras

- **Palo a pique:** una pared de troncos clavados uno al lado del otro.

## De dónde sale

Las guardias de la frontera se cerraban así. Félix de Azara, que las recorrió en 1796, describe fuertes con «estacada y foso», y cuenta que alcanzaba porque el enemigo venía a caballo. Que cualquier pueblo se la pueda hacer, y los portones, los decidió el juego.
