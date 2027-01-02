---
titulo: Los lugares ricos
grupo: mapa
orden: 60
resumen: Vetas, montes, hacienda y campos que se trabajan lejos del pueblo.
buscar: veta, plata, monte, hacienda, campo fértil, aro violeta, recursos del mapa, mina
---

## Qué es

Lugares del mapa que dan mucho de una sola cosa. Si tienen el aro violeta, están libres. Mandás gente y soldados que la cuiden, y cada tanto sale una carreta a tu pueblo.

Las vetas **se acaban** y aparece otra en otro lado. Montes, hacienda y campos se recuperan. Otro jugador te lo puede sacar.

## Cómo hago

### Cómo trabajar un lugar rico

1. Buscá uno con aro violeta y tocalo. {ir mapa}
2. Elegí cuánta gente y cuántos soldados mandás. Lo que da depende de la gente.
3. Dejá lugar en el galpón: si está lleno, las carretas esperan allá.

## Números

| Tamaño  | Gente           | Da por hora, con todos                                                                   | Madera para los ranchos | Comandancia                                |
| ------- | --------------- | ---------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------ |
| Chico   | {regla(392, 0)} | {regla(394, 0, 0, 99) \| por hora} de oro o {regla(394, 2, 0, 99) \| por hora} de madera | {regla(396, 0)}         | De {regla(396, 0, 1)} a {regla(396, 0, 2)} |
| Mediano | {regla(392, 1)} | {regla(394, 0, 1, 99) \| por hora} de oro o {regla(394, 2, 1, 99) \| por hora} de madera | {regla(396, 1)}         | De {regla(396, 1, 1)} a {regla(396, 1, 2)} |
| Grande  | {regla(392, 2)} | {regla(394, 0, 2, 99) \| por hora} de oro o {regla(394, 2, 2, 99) \| por hora} de madera | {regla(396, 2)}         | Desde {regla(396, 2, 1)}                   |

| Qué                           | Cuánto                                                                                                            |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Cuántos por caudillo          | {fijo uno}, tengas los pueblos que tengas                                                                         |
| Gente, como mínimo            | {regla(395, 11)}                                                                                                  |
| Soldados                      | De {regla(55, 3, 0)} a {regla(55, 3, 1)}                                                                          |
| Sale una carreta cada         | {regla(395, 4) \| horas}                                                                                          |
| Alcanza para                  | {codigo(reglas/vetas, LASTS) \| dias} de trabajo sin parar                                                        |
| Se recuperan en               | {regla(393, 2, 5) \| dias} un monte, {regla(393, 3, 5) \| dias} la hacienda y {regla(393, 4, 5) \| dias} un campo |
| Hasta dónde                   | {regla(395, 0)} leguas, y {regla(395, 1)} si es una veta                                                          |
| Si lo ganás, es solo tuyo por | {regla(395, 7) \| horas}                                                                                          |

Las vetas grandes están en las sierras. No hay lugares ricos en tierra de las naciones originarias.

## De dónde sale

En 1832 se descubrió la plata de Chañarcillo y arrancó un auge en todo el norte de Chile. El ganado sin dueño se cazaba en expediciones, las vaquerías, y se podía acabar. Que todo pase en días lo decidió el juego.
