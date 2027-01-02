---
titulo: Heridos y hospital
grupo: tropa
orden: 50
resumen: Una parte de los que caen se salva y vuelve. El hospital salva más y más rápido.
buscar: curar, muertos, bajas, heridos, sanar, recuperar, enfermos, murieron, soldados perdidos
---

## Qué es

No todos los que caen mueren. Una parte vuelve herida a su pueblo y se repone sola. Mientras tanto come, pero no cobra, no pelea ni trabaja. **Nunca se salva más de {regla(268) | parte}**: la guerra siempre cuesta gente.

{rige revision} La [milicia](unidades) es distinta: muchos de los que caen solo se dispersan. Esos no ocupan lugar en el hospital y vuelven solos.

## Cómo hago

### Cómo salvar a más heridos

1. Levantá el hospital. Pide la {pide comandancia regla(19, hospital)}. {ir hospital}
2. Si peleás en tu pueblo, una [capilla](iglesia) ayuda mucho.
3. Lejos de casa, no te metas en batallas que vas a perder: ahí se salvan menos.

## Números

| Dónde caen            | Sin hospital                    | Con hospital en nivel {fijo 10}  |
| --------------------- | ------------------------------- | -------------------------------- |
| Defendiendo su pueblo | {regla(266, 0, 0, 0) \| %}      | {regla(266, 10, 0, 0) \| %}      |
| Lo mismo, con capilla | {regla(266, 0, 1, 0) \| %}      | {regla(266, 10, 1, 0) \| %}      |
| Lejos, y ganan        | {regla(266, 0, 0, 1) \| %}      | {regla(266, 10, 0, 1) \| %}      |
| Lejos, y pierden      | {regla(266, 0, 0, 2) \| %}      | {regla(266, 10, 0, 2) \| %}      |
| Tardan en reponerse   | {regla(267, 0) / 3600 \| horas} | {regla(267, 10) / 3600 \| horas} |

El primer nivel cuesta {precio(hospital, 1)}.

{rige revision} Algunas [metrópolis](metropolis) lo hacen curar antes, si tu pueblo está cerca.

{rige revision} Del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} son [obras mayores](obras-mayores), que tardan días y piden [géneros de otras regiones](obras-mayores-tabla). Salvan cada vez a más, y de a poco dejan de quedar atrás los que pierden lejos:

::: niveles 1 5

| {rige revision} Nivel | Defendiendo su pueblo           | Lo mismo, con capilla           | Lejos, y ganan                  | Lejos, y pierden                |
| --------------------- | ------------------------------- | ------------------------------- | ------------------------------- | ------------------------------- |
| {regla(725, 2) + n}   | {regla(266, 10 + n, 0, 0) \| %} | {regla(266, 10 + n, 1, 0) \| %} | {regla(266, 10 + n, 0, 1) \| %} | {regla(266, 10 + n, 0, 2) \| %} |

:::

::: tuyo
Hoy se salva el {regla(266, nivel(hospital), 0, 0) | %} de los que caen en tu pueblo, y tardan {regla(267, nivel(hospital)) / 3600 | horas}.

:::

## De dónde sale

Hubo un ejército que llevaba un hospital en carpas, que marchaba con la tropa. Lo atendían quince personas, varias de ellas frailes, para más de cinco mil hombres. De ahí salen la campana y la carpa que se ven al lado. Que cada pueblo tenga el suyo lo decidió el juego.
