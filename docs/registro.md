# En marcha y el registro

El botón **En marcha** está en la barra de abajo, en todas las pantallas. Abre una ventana con todo lo que está en curso en todos los pueblos y un registro de lo que empezó y terminó. No cambia ninguna regla: solo muestra lo que el servidor ya sabe.

## Qué muestra

- **Obras y mejoras**, con la que espera cuadrilla al final. Esa no lleva hora, porque depende también de los recursos.
- **Tropa y talleres**: soldados, lanzas, cañones y chasquis. A la derecha, cuánto falta para el pedido entero; abajo, para el próximo.
- **En camino**: lo mismo que el resumen del pueblo, con los chasquis que mandaste.
- **También en marcha**: envíos programados y heridos.
- **Registro**: hora de inicio y de fin. Lo que se cortó antes de tiempo lo dice.

El número del botón cuenta obras, pedidos, la obra en espera y viajes propios.

## Cómo se guarda

El servidor borra una obra o una marcha cuando termina, así que hacía falta anotarlo aparte. [registro.ts](../servidor/src/registro.ts) usa la tabla `report`, la de los partes, con el tipo `registro`. No hay tablas ni migraciones nuevas.

- No se manda como parte, no cuenta como novedad y no ocupa el lugar de ninguno de los 40 partes.
- Quedan las últimas 40 obras y pedidos y los últimos 30 viajes de cada uno. Van por separado para que los viajes no tapen las obras.
- Solo viaja con la ventana abierta: el pedido lleva `registro: true`.
- Los chasquis no se anotan: salen solos muy seguido y tienen su lista en la posta.
- El destino de un viaje se nombra al leerlo, con lo que su dueño conoce en ese momento.
- De un pedido de soldados que había empezado antes de esta versión no se sabe cuántos eran ni cuándo empezó, y no se inventa.
