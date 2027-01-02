---
titulo: Mandar recursos
grupo: comercio
orden: 20
resumen: Carretas entre tus pueblos, una vez o solas cada tantas horas.
buscar: carretas, envíos programados, mandar, transporte, automático, volver
---

## Qué es

Las carretas llevan recursos de un pueblo tuyo a otro. Podés mandarlas una vez o dejar que **salgan solas** cada tantas horas, o todos los días a la misma hora.

{rige revision} También llevan [géneros](generos), en el mismo viaje y en los programados.

## Cómo hago

### Cómo mandar recursos a otro pueblo mío

1. Entrá al mercado y elegí **Mandar**. {ir mercado}
2. Elegí el pueblo, qué y cuánto.
3. {rige pelea} Tocá **Sumar escolta** si querés que vaya tropa. La escolta lleva comida para ir y volver.
4. Si querés que se repita, elegí cada cuánto.
5. {rige pelea} En un envío que se repite, la escolta queda fija. Si falta tropa o alimento al salir, la carreta sale sola y te avisan.

{rige pelea} Si les [salen al cruce](cruce) y nadie los defiende, los carreteros entregan lo que el atacante puede cargar. Siguen con el resto y te cuentan quién fue.

### Cómo hacer volver una carreta

1. Abrí **En camino**, en el pueblo. {ir pueblo}
2. Tocá **Que vuelvan**. Lo que al volver no entre en el galpón se pierde. Las de un trato no vuelven.

### Cómo arreglar que no entra en las carretas

1. Están ocupadas con otros viajes y ofertas.
2. Esperá a que vuelvan, retirá una oferta o subí el mercado. {ir mercado}

## Números

| Qué                                                                  | Cuánto                                                                             |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Carga total por nivel de mercado                                     | {regla(21, 1)}                                                                     |
| {rige revision} Cada [obra mayor](obras-mayores) del mercado suma    | {regla(724, mercado, 1, 2)}                                                        |
| {rige revision} Con las obras mayores de la [posta](chasquis) tardan | Hasta {regla(724, posta, 5, 0) \| %} menos                                         |
| {fijo 10} leguas en carreta                                          | {10 * regla(12, 0) \| segundos}                                                    |
| Envíos programados por mercado                                       | Hasta {codigo(servidor/mundo, CONVOYS)}                                            |
| Salen                                                                | Cada {codigo(servidor/mundo, EVERY, 0)} a {codigo(servidor/mundo, EVERY, 7)} horas |

Un envío programado no sale si el anterior sigue en viaje: espera a la próxima salida, y te avisa la primera vez. Las horas de un envío programado son las del reloj, en cualquier mundo. Los animales se mandan aparte y no ocupan carretas.

## Palabras

- **Carreta:** carro grande de carga, tirado por bueyes.
