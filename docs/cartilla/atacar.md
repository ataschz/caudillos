---
titulo: Atacar
grupo: guerra
orden: 10
resumen: A quién se puede atacar, qué te llevás y qué pasa si nadie dirige la batalla.
buscar: saquear, ejército, botín, invadir, marcha, cancelar, volver, prisioneros
---

## Qué es

Mandás un ejército a un lugar que ya viste. **Los pueblos se saquean**: te llevás recursos y el pueblo sigue siendo de su dueño.

{hasta pelea} **Las [ciudades históricas](ciudades) se conquistan**: pasan a tu facción.

{rige pelea} Para [quedártelo](conquista), sea un pueblo o una [ciudad histórica](ciudades), hay que [sitiarlo](sitio).

{rige revision} Las [metrópolis](metropolis) no se atacan.

No se ataca a quien recién empieza.

{hasta pelea} Tampoco a los de tu facción.

{rige revision} Tampoco a quien tiene un [pacto](pactos) con vos.

{rige pelea} Ser de la misma facción no frena a nadie.

## Cómo hago

### Cómo mandar un ataque

1. Tocá el lugar en el mapa y elegí **Atacar**. {ir mapa}
2. Elegí cuántos van de cada clase y si va tu caudillo. No hay tope de soldados.
3. Mirá qué comida y qué mulas pide: está en [Provisiones](provisiones).
4. Decidí si vas a dirigir la batalla o si se resuelve sola.
5. {rige pelea} Si preferís evitar una pelea en el camino, marcá **Volver si les salen al cruce**.

### {rige pelea} Cómo atacar en el camino

1. Tocá un ejército o una carreta que veas en el mapa. {ir mapa}
2. Para [salir al cruce](cruce), elegí tu tropa y tocá **Pelear** o **Hostigar**. Solo podés hostigar a caballo. Si no llegan a tiempo, se quedan en casa.

### Cómo hacer volver a un ejército

1. Abrí **En camino**, en el pueblo. {ir pueblo}
2. Tocá que vuelva. Tarda lo que ya viajó.

## Números

| Qué                                    | Cuánto                                            |
| -------------------------------------- | ------------------------------------------------- |
| Botín que carga un lancero o fusilero  | {regla(11, lancero)}                              |
| Botín que carga cada jinete            | {regla(11, jinete)}                               |
| Para entrar a dirigir, desde que llega | {codigo(servidor/mundo, WAIT) \| ms fijos}        |
| Una batalla dirigida dura, como mucho  | {codigo(servidor/mundo, FIGHT_LIMIT) \| ms fijos} |

- El botín es lo que el [galpón](galpon) no esconde, hasta lo que tu tropa pueda cargar.
- {rige revision} También te llevás [géneros](generos), y una parte de las armas de los que caen.
- Se rinde {regla(293, 100) / 100 | parte} de los vencidos. Si llevás comida de más, algunos se vienen con vos: hasta uno por cada {1 / regla(294, 100) * 100 | letras} soldados que mandaste.
- Si dirige uno solo, al que falta lo maneja la máquina.
- Si se resuelve sola, la suerte puede dar vuelta una batalla pareja, nunca una perdida.
- Uno a uno, decide [quién le gana a quién](arbol-tropas).
