---
titulo: Dirigir una batalla
grupo: guerra
orden: 40
resumen: Cómo se manda la tropa, qué hace cada postura y cuándo usar cada formación.
buscar: controles, teclas, posturas, formaciones, línea, abierta, cerrada, avanzar, atacar, retirarse, grupos
---

## Qué es

Peleás en el momento, con todos tus soldados en el campo. Gana quien manda a cada uno contra el que le gana y elige bien dónde pararse.

Para probar sin arriesgar nada: menú, **Practicar una batalla**.

## Cómo hago

### Cómo mandar la tropa en el teléfono

1. Hay un botón por cada tropa. Tocá uno y después el lugar o el enemigo. {ir practica}
2. **Atacar** manda a todos, **Aguantar** los frena y **Retirarse** los saca.
3. Los {fijo tres} puntos abren posturas y formaciones.
4. {rige revision} Cada [unidad](unidades) lleva un cartel con sus letras: tocalo y elegís a todos los de esa unidad.

### Cómo mandar la tropa en la compu

1. Con **Q** elegís lanceros, **W** cañones, **E** fusileros, **R** jinetes y **G** todos. {ir practica}
2. Clic derecho manda. Con **Mayús** le dejás órdenes en espera.
3. El mapa se mueve con las flechas o llevando el mouse al borde.

### Cómo ganar más seguido

1. Poné lanceros adelante, fusileros atrás y jinetes a los costados. Si marchan en grupo lo hacen solos. {ir practica}
2. Usá **Avanzar** para marchar peleando, en vez de correr hasta el lugar.
3. Buscá [una loma](terreno) para los fusileros.

## Números

| Postura       | Qué hacen                         |
| ------------- | --------------------------------- |
| Ataque        | Persiguen al que ven              |
| Defensiva     | Cuidan su lugar. Es la de siempre |
| Mantener      | No se mueven                      |
| Alto el fuego | No tiran                          |

| Formación | Sirve contra     | Lo que les ahorra                                                        | Cuidado con                 |
| --------- | ---------------- | ------------------------------------------------------------------------ | --------------------------- |
| Línea     | Un poco de todo  | Nada                                                                     | Nada                        |
| Abierta   | Fusiles y torres | {codigo(reglas/formaciones, OPEN_RIFLE) \| %} del daño a los fusileros   | Los jinetes                 |
| Cerrada   | Jinetes          | {codigo(reglas/formaciones, CLOSED_LANCER) \| %} del daño a los lanceros | Los fusiles, y marcha lento |

{hasta revision} Solo cierran filas los que van a pie.

{rige revision} Solo cierran filas los lanceros y los fusileros de línea. La milicia, los infantes montados y los jinetes no.

La formación equivocada suma un {codigo(reglas/formaciones, AMISS) | %} de daño. Con un enemigo a menos de {codigo(reglas/filas, PRESSED)} pasos, cada uno va a lo suyo.

## Palabras

- **Postura:** cómo se porta la tropa cuando ve a un enemigo.
- **Formación:** cómo se acomoda: abierta, en línea o cerrada.
