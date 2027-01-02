---
titulo: Los chasquis
grupo: mapa
orden: 20
resumen: Jinetes que van a mirar, hacen correo y desvían ejércitos.
buscar: posta, correo, mensajero, explorar, mirar, parte, avisar, desviar
---

## Qué es

Salen de la posta de tu pueblo. Van a mirar un lugar y vuelven con lo que vieron: si es nuevo, te llega un parte. También llevan órdenes a un ejército que ya salió.

Las postas que se ven en el mapa son otra cosa: paradas de los caminos viejos.

## Cómo hago

### Cómo mandar un chasqui

1. Levantá la {pide posta 1} y entrená uno. {ir posta}
2. Tocá el lugar en el mapa y elegí mandarlo a mirar. {ir mapa}
3. Si querés tenerlo al día, elegí que haga **correo**: vuelve a ir solo hasta que lo cortes en la posta.

### Cómo desviar un ejército en marcha

1. Tocá tu ejército en el mapa y elegí el nuevo rumbo.
2. Sale un chasqui a alcanzarlo. Si lo hacés volver antes, la orden se cancela.
3. {rige pelea} Si lo retienen, el ejército sigue por donde iba.

### {rige pelea} Cómo detener un chasqui

1. Marcá **Detener chasquis** en la posta de tu pueblo o en un [puesto](puestos) con guardia. {ir posta}
2. Si agarran uno, leé el recado y elegí si lo dejás seguir o lo [retenés](cruce). Si lo retenés, perdés tu protección de bienvenida y el dueño pierde el chasqui para siempre.

Si el chasqui es tuyo, podés sospechar cuando pasa la hora de entrega y no hay respuesta. Lo confirmás cuando no vuelve.

## Números

| Qué                 | Cuánto                                                |
| ------------------- | ----------------------------------------------------- |
| Cuesta              | {regla(59, 1)} de alimento y {regla(59, 2)} de cueros |
| Tarda en entrenarse | {regla(59, 3) \| segundos}                            |
| Cuántos entran      | Uno más que el nivel de la posta                      |
| El correo sale cada | {regla(59, 4) \| horas}                               |
| Llega hasta         | {regla(59, 5)} leguas                                 |
| {fijo 10} leguas    | {10 * regla(12, 6) \| segundos}                       |

{rige revision} **La posta.** Del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} son [obras mayores](obras-mayores), que tardan días y piden [géneros de otras regiones](obras-mayores-tabla). Hacen más rápidas las [carretas](envios), no los chasquis:

::: niveles 1 5

| {rige revision} Nivel               | Las carretas tardan menos      |
| ------------------- | ------------------------------ |
| {regla(725, 2) + n} | {regla(724, posta, n, 0) \| %} |

:::

## Palabras

- **Chasqui:** mensajero a caballo. La palabra viene del quechua.
- **Posta:** donde se cambiaba de caballo en los viajes. En tu pueblo, el edificio donde se preparan los chasquis.

## De dónde sale

Chasqui es una palabra quechua: así se llamaba a los corredores que llevaban mensajes en los Andes. En el Río de la Plata quedó para los jinetes del correo, que cambiaban de caballo en cada posta.
