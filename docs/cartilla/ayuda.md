---
titulo: Ayudar a un amigo
grupo: otros
orden: 20
resumen: Mandar recursos o soldados a quien está de tu lado.
buscar: pedir ayuda, prestar tropa, soldados, regalar, donar, defender aliado, refuerzos, víveres
---

## Qué es

En un grupo podés pedir recursos o soldados, y los ven los de tu facción. Los soldados **se prestan**: siguen siendo de quien los mandó, que les paga, y comen donde están. Los dirige el dueño del pueblo, y solo para defender.

También podés mandar tropa a defender un pueblo de tu facción sin que te la pidan. Esa come solo los víveres que le des.

{rige revision} Con quien tenés un [pacto](pactos) es igual, aunque sea de otra facción: tus pedidos le aparecen en **Pactos**, y le podés mandar tropa a defender.

## Cómo hago

### Cómo pedir ayuda

1. Abrí un grupo de la charla y tocá **Pedir ayuda**. {ir charla}
2. Elegí recursos o soldados, cuántos y para qué pueblo.

### Cómo mandar tropa a defender a otro

1. Tocá en el mapa un pueblo de los tuyos que conozcas. {ir mapa}
2. Elegí **Mandar a defender** y cuánta comida llevan.
3. Se quedan mientras dure la comida. Los podés hacer volver antes.

### Cómo no recibir tropa que no pedí

1. Abrí tu comandancia y buscá **Tropa que no pediste**. {ir comandancia}
2. Cerrá la tranquera: los que estén se vuelven.

## Números

| Qué                                                                           | Cuánto                                                                                                                    |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Un pedido dura                                                                | {codigo(servidor/apoyo, OPEN) \| ms}                                                                                      |
| Lo más que podés recibir en recursos cada {codigo(servidor/apoyo, DAY) \| ms} | Lo que tus pueblos producen en {codigo(servidor/apoyo, HOURS) \| horas}, y nunca menos de {codigo(servidor/apoyo, LEAST)} |
| Soldados prestados                                                            | Los que quieran, sin plazo                                                                                                |
| Mandar a defender sin que lo pidan                                            | {regla(344) \| por día} veces por día a cada pueblo                                                                       |
| Si te los devuelven                                                           | Esperás {regla(345) \| horas}                                                                                             |
| Sin comida aguantan                                                           | {regla(342) \| horas}, y después mueren {codigo(reglas/auxilio, FAMINE) \| % por hora} por hora                           |

Con la protección de los primeros días podés pedir, pero no mandar.
