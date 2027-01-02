---
titulo: Los malones
grupo: pueblos
orden: 20
resumen: Se ven venir, y se pueden pagar, evitar o pelear.
buscar: malón, ataque indígena, frontera, perseguir, pagar, invasión
---

## Qué es

Un grupo de guerreros a caballo sale de una nación que no tiene tratado ni amistad con vos y viene a uno de tus pueblos. Si ganan se llevan lo que el galpón no esconde. **Nunca toman el pueblo.**

Quien recién empieza no los recibe, y quien hace mucho que no entra, tampoco. Donde no hay naciones cerca, quienes vienen son bandoleros.

{rige pelea} A un pueblo [sitiado](sitio) tampoco van.

## Cómo hago

### Cómo frenar un malón sin pelear

1. Tocá el aviso apenas llega. Dice cuándo llegan y de dónde salieron. {ir pueblo}
2. Pagales para que se vuelvan, o firmá un [tratado](naciones): también sirve si ya salieron.

### Cómo defenderme de un malón

1. Son casi todos jinetes: poné lanceros. {ir cuartel}
2. {rige revision} Si no te alcanza, sirven los de [milicia](unidades), que salen baratos.
3. Gastá lo que tengas de más antes de que lleguen.
4. Si se llevan algo, podés **perseguirlos** y recuperarlo.

## Números

| Qué                                      | Cuánto                                                                 |
| ---------------------------------------- | ---------------------------------------------------------------------- |
| Avisan                                   | {regla(40, 0) \| horas} antes o más                                    |
| Con una [capilla](iglesia) en ese pueblo | {regla(150, 2) \| horas} más                                           |
| Vienen desde                             | {regla(107, 0)} leguas o menos                                         |
| Entre un suceso y otro                   | {regla(40, 3) \| horas} a {regla(40, 3, 1) + regla(40, 4, 1) \| horas} |
| Si no entrás por                         | {codigo(servidor/mundo, ASLEEP) \| ms fijos}, no pasa nada más         |

Cuántos vienen y cuánto piden para volverse depende del tamaño de tu pueblo. Por ejemplo, con {fijo 50} niveles entre todas las obras:

| Qué    | Cuánto                                                                                            |
| ------ | ------------------------------------------------------------------------------------------------- |
| Vienen | Unos {regla(32, 50, lancero, 1, 0.5)} con lanza a pie y {regla(32, 50, jinete, 1, 0.5)} a caballo |
| Piden  | {regla(35, 50, alimento)} de alimento y {regla(35, 50, oro)} de oro                               |

## Palabras

- **Malón:** un ataque rápido a caballo de una nación originaria.

## De dónde sale

Los malones existieron, y también las entradas del ejército en tierra indígena. Detrás había hambre, venganzas, comercio de ganado y tratados que nadie cumplió. Por eso en el juego no todas las naciones los hacen, y siempre hay una salida que no es pelear.
