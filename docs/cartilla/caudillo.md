---
titulo: Tu caudillo
grupo: empezar
orden: 30
resumen: Qué hace tu caudillo, qué habilidad le conviene y qué pasa si cae.
buscar: habilidad, logística, veteranía, baqueano, herido, jefe, personaje
---

## Qué es

Sos vos en el mapa y en la batalla. Puede ir al frente de un ejército o quedarse. No hace falta que vaya: los ejércitos salen igual sin él.

Si cae en una batalla no se muere. Deja de pelear y se repone en tu pueblo.

## Cómo hago

### Cómo cambiar la habilidad

1. Abrí el menú y entrá en **Editar caudillo**. {ir caudillo}
2. Elegí la que va con lo que estás haciendo.
3. Pensalo bien: después del primer cambio, que es libre, hay que esperar.

## Números

| Habilidad | Qué da                                                                                                           |
| --------- | ---------------------------------------------------------------------------------------------------------------- |
| Logística | {regla(3, madera, 10, 0, 1) / regla(3, madera, 10) - 1 \| %} más de madera en tus pueblos                        |
| Veteranía | Tu tropa aguanta más en la batalla                                                                               |
| Baqueano  | El ejército donde va el caudillo marcha {regla(684, lancero, 0) / regla(684, lancero, 0, 3) - 1 \| %} más rápido |

| Qué                                  | Cuánto                                                |
| ------------------------------------ | ----------------------------------------------------- |
| Entre un cambio de habilidad y otro  | {codigo(servidor/cuentas, SKILL_REST) \| ms fijos}    |
| Lo que tarda en reponerse            | {codigo(servidor/mundo, WOUND) \| ms}                 |
| Lo mismo, con una [capilla](iglesia) | {codigo(servidor/mundo, WOUND) * regla(150, 0) \| ms} |

Lo que la gente opina de él es [el respeto](respeto).

## Palabras

- **Caudillo:** jefe con gente propia que lo seguía por confianza. Acá sos vos.
