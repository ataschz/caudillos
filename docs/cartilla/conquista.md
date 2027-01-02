---
titulo: La conquista
grupo: guerra
orden: 50
resumen: Qué pasa cuando un pueblo se subleva, quién se lo queda y cómo seguís si te quedaste sin ninguno.
buscar: conquistar, tomar un pueblo, pueblo tomado, recuperar, sublevación, sublevarse, pueblo libre, obsequio, guarnición, ruinas, último pueblo
rige: pelea
---

## Qué es

Un pueblo sin lealtad en un [sitio](sitio) **se subleva**: por {regla(550, 7) | horas fijos} no le obedece a nadie. Es la última oportunidad de su dueño para vencer a los de afuera. Si no puede, entra el que sitia, siempre que tenga el **obsequio** y la **guarnición**. Si le falta algo, queda como **pueblo libre**.

A cualquiera le puede pasar, también con su último pueblo.

## Cómo hago

### Cómo quedarme con un pueblo

1. Sitialo hasta que se subleve. Saquearlo no alcanza. {ir mapa}
2. Juntá el obsequio entero en uno solo de tus pueblos. **Ver el sitio** dice cuánto es.
3. Tené acampados los soldados de la guarnición. Entran solos cuando se cumple el plazo.
4. Dejalos ahí y cuidá la [lealtad](lealtad): arranca baja.

### Cómo recuperar un pueblo sublevado

1. Vencé al campamento antes de que se cumpla el plazo, con los que salieron o desde otro pueblo. {ir mapa}
2. Vuelve a ser tuyo, con lealtad {regla(550, 15)}.

### Cómo tomar un pueblo libre

1. En el mapa está en gris y dice **sin dueño**. {ir mapa}
2. Elegí **Atacar** y **Quedarse con el pueblo**. Con el obsequio y la guarnición entrás sin pelear.
3. Si vas a saquearlo, sus vecinos lo defienden.

### Cómo volver a empezar si me quedé sin ninguno

1. Entrá con la misma cuenta. Tener solo una ciudad histórica no alcanza para seguir.
2. Elegí facción y fundá. Arrancás de cero, lejos de quien te lo sacó y con la protección de [los primeros días](empezar). {ir fundar}

## Números

| Qué                             | Cuánto                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------- |
| El obsequio                     | Lo que el pueblo produce en {regla(550, 11) \| horas fijos}                                       |
| La guarnición                   | {fijo 1} soldado cada {regla(565, 13)} vecinos, y nunca menos de {regla(565, 14)}                 |
| Sin esa guarnición              | −{0 - regla(500, 14, 0, 60)} de lealtad                                                           |
| Empieza con lealtad             | {regla(550, 15)}                                                                                  |
| Se queda                        | {regla(550, 18) \| parte} de la gente                                                             |
| Si lo sitian enseguida, aguanta | {60 / (60 - regla(506, 60, 1)) \| horas fijos} o más, los primeros {regla(550, 17) \| dias fijos} |
| Si sitiaron varios, se arreglan | En {regla(550, 8) \| horas fijos}, o queda libre                                                  |
| Un pueblo libre queda en ruinas | A los {regla(550, 9) \| dias fijos}                                                               |

**Te quedan** los edificios, los negocios, las afueras y lo que haya en el galpón, también los [géneros](generos). La [capilla](iglesia) sigue en pie. **No te quedan** las obras a medio hacer, las mejoras de la herrería ni los heridos.

Rinde como un pueblo de más, igual que uno [fundado](fundar). Quedarte con uno no pide comandancia.

Si quedás afuera, tu tropa se desarma, tus pactos y tributos terminan y tus ciudades quedan sin dueño. Los puntos que le diste a tu facción siguen.

## Palabras

- **Sublevarse:** dejar de obedecer a su caudillo.
- **Obsequio:** lo que se le da a un pueblo para que te reciba.
- **Pueblo libre:** uno que no gobierna nadie. No produce.

## De dónde sale

Un pueblo cambiaba de mando muchas veces sin que lo destruyeran: el que entraba tenía que arreglarse con los vecinos. Que se pague un obsequio, cuántos soldados hacen falta y los plazos los decidió el juego.
