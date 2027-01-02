---
titulo: El galpón
grupo: pueblo
orden: 30
resumen: Cuánto guardás de cada cosa y cuánto escondés de un saqueo.
buscar: depósito, almacén, capacidad, lleno, límite, esconder, botín, saqueo
---

## Qué es

Guarda lo que produce el pueblo. Tiene un tope para cada recurso por separado. **Lo que no entra, se pierde.**

{rige revision} Ahí también están tus [géneros](generos), con el mismo tope para cada uno.

Además esconde una parte: si te saquean, eso no se lo pueden llevar.

## Cómo hago

### Cómo no perder lo que produzco

1. Mirá la barra de arriba: dice «lleno» cuando un recurso llegó al tope.
2. Gastalo antes de irte: una obra, tropa o un [cambio en el mercado](mercado).
3. Si se llena mientras no estás, subí el galpón. {ir galpon}

## Números

::: niveles 1 10

| Nivel | Guarda de cada cosa | Esconde       |
| ----- | ------------------- | ------------- |
| {n}   | {regla(4, n)}       | {regla(5, n)} |

:::

Sin galpón guardás {regla(4, 0)} y escondés {regla(5, 0)}. Los [negocios](negocios) hacen que esconda menos oro.

{rige revision} De los géneros esconde según lo que valen: pocos efectos de ultramar, mucho tabaco.

{rige revision} Del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} son [obras mayores](obras-mayores), que tardan días y piden [géneros de otras regiones](obras-mayores-tabla). Guardan lo mismo que el nivel {regla(725, 2)} y arman un depósito que nadie puede saquear, además de lo que ya esconde. Es para alimento, madera, oro, piedra y cueros: **los [géneros](generos) no entran**, y de ellos queda a salvo lo mismo que en el nivel {regla(725, 2)}.

::: niveles 1 5

| {rige revision} Nivel | En el depósito, de cada recurso | Todo lo que queda a salvo, de cada recurso |
| --------------------- | ------------------------------- | ------------------------------------------ |
| {regla(725, 2) + n}   | {regla(724, galpon, n, 0)}      | {regla(724, galpon, n, 0) + regla(5, 10)}  |

:::

{rige revision} Del oro puede quedar a salvo un poco menos, si tenés [negocios](negocios) que lo muestran.

::: tuyo
Hoy guardás {regla(4, nivel(galpon))} de cada cosa. De un saqueo están a salvo {entero(regla(5, nivel(galpon)) * regla(306, negocios))} de oro y {regla(5, nivel(galpon))} de cada una de las demás. El oro puede ser menos porque una parte está a la vista en tus [negocios](negocios).

:::

## Palabras

- **Galpón:** donde se guarda todo. Su nivel dice cuánto entra y cuánto queda escondido si te saquean.
