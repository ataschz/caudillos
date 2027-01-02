---
titulo: Cómo crece la gente
grupo: gente
orden: 10
resumen: Cuántos vecinos entran en tu pueblo, qué los trae y qué los espanta.
buscar: población, vecinos, habitantes, casas, lugar, crecer, nacimientos, hombres, baja la gente, faltan hombres
---

## Qué es

Cada pueblo tiene lugar para cierta cantidad de gente, y se va llenando solo. Llegan familias y nacen chicos, más rápido o más despacio según cómo te ven.

**Por qué baja:** reclutaste soldados, mandaste familias a fundar, o falta comida.

## Cómo hago

### Cómo hacer que llegue más gente

1. Subí las casas: sin lugar no entra nadie. {ir casas}
2. Tocá la gente, arriba, y mirá **Crece**: dice qué suma y qué resta hoy.
3. Tené comida de sobra y algunos soldados en casa.
4. Cuidá el trato con [la Iglesia](iglesia), con [las naciones](naciones) y con [las ciudades](ciudades).
5. {rige revision} No dejes caer la [lealtad](lealtad): con menos de {regla(509, 1)}, llega {regla(503, 0) | parte} de la gente.

### Cómo recuperar hombres después de una guerra

1. Esperá: vuelven solos, de a poco.
2. Si te urge, [licenciá](tropa) soldados o llamá a [los muchachos](leva). {ir cuartel}

## Números

| Da lugar                         | Para cuántos                                                                           |
| -------------------------------- | -------------------------------------------------------------------------------------- |
| Las casas, en nivel {fijo 1}     | {regla(82, 1, 0, 0) - regla(82, 0, 0, 0)}                                              |
| Cada nivel siguiente             | {regla(82, 3, 0, 0) - 2 * regla(82, 2, 0, 0) + regla(82, 1, 0, 0)} más que el anterior |
| Cada nivel de la comandancia     | {regla(82, 0, 1, 0) - regla(82, 0, 0, 0)}                                              |
| Cada nivel de una obra del campo | {regla(82, 0, 0, 1) - regla(82, 0, 0, 0)}                                              |

Por hora llega cerca del {codigo(reglas/poblacion, ARRIVE) | % por hora} del lugar. Eso cambia según:

| Qué                                                                            | Suma o resta hasta                                  |
| ------------------------------------------------------------------------------ | --------------------------------------------------- |
| Tu nombre en las ciudades                                                      | {codigo(reglas/poblacion, DRAW, 3) \| %}            |
| El trato con la Iglesia                                                        | {codigo(reglas/poblacion, DRAW, 0) \| %}            |
| El trato con las naciones                                                      | {codigo(reglas/poblacion, DRAW, 2) \| %}            |
| Comida de sobra                                                                | {codigo(reglas/poblacion, DRAW, 4) \| %}, solo suma |
| {rige revision} Una misión guaraní con gente, a {regla(654, 1)} leguas o menos | {regla(654) \| %}, solo suma                        |
| Una capilla                                                                    | {codigo(reglas/poblacion, DRAW, 1) \| %}, solo suma |
| Soldados en casa                                                               | {codigo(reglas/poblacion, DRAW, 5) \| %}, solo suma |

Los hombres que se pierden en la guerra vuelven cerca de {regla(133) | % por hora} por hora. Mientras tanto, su lugar lo ocupan familias.

{rige revision} **Las casas.** Del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} son [obras mayores](obras-mayores), que tardan días y piden [géneros de otras regiones](obras-mayores-tabla).

::: niveles 1 5

| {rige revision} Nivel | Lugar para más gente que en el nivel {regla(725, 2)} |
| --------------------- | ---------------------------------------------------- |
| {regla(725, 2) + n}   | {regla(724, casas, n, 0)}                            |

:::

::: tuyo
Solo con tus casas y tu comandancia hay lugar para {regla(82, nivel(casas), nivel(comandancia), 0)}. Lo demás lo suman las obras del campo.

:::
