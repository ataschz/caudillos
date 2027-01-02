---
titulo: Peones, conchabados y sueldos
grupo: gente
orden: 20
resumen: Quién trabaja cada obra, cuánto cobra y qué pasa si falta gente u oro.
buscar: peón, trabajadores, salario, pagar, oro baja, conchabar, faltan peones, desempleo, impuestos, desertar, desertores, se va la tropa, se van los soldados
---

## Qué es

Las obras del campo las trabajan hombres y mujeres del pueblo. Los **peones** se ponen solos. Si te sobra gente, podés sumar **conchabados**: cobran más y hacen rendir más a esa obra.

A todos se les paga en oro, también a los soldados. Los vecinos, a su vez, gastan en el pueblo y eso te deja oro.

## Cómo hago

### Cómo arreglar que faltan peones

1. Abrí la gente, arriba. Si faltan peones, ahí lo primero dice qué hacer. {ir pueblo}
2. Sacá conchabados de una obra, cerrá un negocio o licenciá soldados.
3. Para que no vuelva a pasar, subí las casas antes que el campo.

### Cómo conchabar gente

1. Tocá una obra del campo. {ir pueblo}
2. En **Conchabados**, sumá de a uno. Ahí dice cuánto cobran y cuánto más rinde.

## Números

| Quién                               | Cobra por hora                             |
| ----------------------------------- | ------------------------------------------ |
| Peón                                | {regla(87, 0) \| por hora} de oro          |
| Conchabado                          | {regla(87, 1) \| por hora}                 |
| Lancero o fusilero                  | {regla(87, lancero) \| por hora}           |
| Jinete                              | {regla(87, jinete) \| por hora}            |
| {rige revision} [Milicia](unidades) | Nada                                       |
| Los que sirven un cañón             | {regla(87, canon) \| por hora} entre todos |

| Qué                                      | Cuánto                                     |
| ---------------------------------------- | ------------------------------------------ |
| Peones por nivel, cerca del pueblo       | {regla(124, 1, 0)}                         |
| Peones por nivel, en las afueras         | {regla(124, 1, 1)}                         |
| Conchabados por nivel, como mucho        | {regla(84, 1)}                             |
| Una obra con todos sus conchabados rinde | {codigo(reglas/poblacion, HIRED) \| %} más |
| Una obra sin nadie rinde                 | {codigo(reglas/poblacion, ALONE) \| %}     |
| Lo que deja cada vecino                  | {regla(130) \| por hora} de oro por hora   |

{rige revision} Todo eso sube o baja con la [lealtad](lealtad) del pueblo.

**Si se acaba el oro**, primero paran los conchabados. Después los peones rinden {regla(132) | parte}, y la tropa se va de a {codigo(reglas/poblacion, LEAVE) | % por hora} por hora.

{rige revision} Sin [tejidos](generos), los soldados cobran {regla(639, 2) | %} más.

## Palabras

- **Peón:** vecino que trabaja en una obra del campo y cobra por día.
- **Conchabado:** un peón de más, que va con mejor paga.
