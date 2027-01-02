---
titulo: El mercado
grupo: comercio
orden: 10
resumen: Vender lo que te sobra y comprar lo que te falta, en tu propio pueblo.
buscar: cambiar, comercio, vender, comprar, tasa, carretas, intercambio, cambiar piedra por oro, recursos, vender cueros, vender madera
---

## Qué es

En el mercado cambiás lo que te sobra por lo que te falta, al instante. Siempre perdés algo: cuanto más alto el mercado, menos.

También de ahí salen las carretas: para [mandar](envios), para los [tratos](tratos) y para [comerciar con las ciudades](comercio-ciudades).

{rige pelea} Si alguien les [sale al cruce](cruce), pueden perder la carga.

{rige revision} Acá se cambian los recursos de siempre. Los [géneros](generos), como la yerba o los tejidos, van por los tratos y por las [metrópolis](metropolis).

## Cómo hago

### Cómo cambiar un recurso por otro

1. Entrá al mercado y elegí **Cambiar**. {ir mercado}
2. Poné qué das y qué querés. El botón dice cuánto recibís.
3. Antes de un cambio grande, fijate si una ciudad cercana paga mejor.

## Números

::: niveles 1 10

| Nivel | Por cada {fijo 100} te dan | Llevan las carretas |
| ----- | -------------------------- | ------------------- |
| {n}   | {100 * regla(20, n)}       | {regla(21, n)}      |

:::

El [almacén](negocios) mejora el cambio. Nunca pasa de {100 * codigo(reglas/epoca, FAIR)}.

{rige revision} Algunas [metrópolis](metropolis) también lo mejoran, si tu pueblo está cerca.

{rige revision} Del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} son [obras mayores](obras-mayores), que tardan días y piden [géneros de otras regiones](obras-mayores-tabla). El cambio queda como en el nivel {regla(725, 2)} y crece lo demás. Los lugares nuevos quedan a trasmano y [venden menos](negocios):

::: niveles 1 5

| {rige revision} Nivel | Lugares más para [negocios](negocios) | Leguas más para los [tratos](tratos) | Carga más en las carretas   |
| --------------------- | ------------------------------------- | ------------------------------------ | --------------------------- |
| {regla(725, 2) + n}   | {regla(724, mercado, n, 0)}           | {regla(724, mercado, n, 1)}          | {regla(724, mercado, n, 2)} |

:::

::: tuyo
Tu mercado da {100 * regla(20, nivel(mercado))} por cada {fijo 100}.

:::
