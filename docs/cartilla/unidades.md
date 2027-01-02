---
titulo: Milicia, línea y unidades de cada tierra
grupo: tropa
resumen: Cada tierra tiene su unidad, y la milicia sale barata.
buscar: lancero, fusilero, jinete, blandengues, montoneros, correntinos, infantes montados, cazadores, llaneros, granaderos, gauchos, milicia, triángulo, contra
rige: revision
---

## Qué es

El triángulo manda: el lancero le gana al jinete, el jinete al fusilero y el fusilero al lancero. El lancero pelea a caballo, y por eso los lanceros solos no cierran el cerco de una [ciudad](ciudades) ni la asaltan. Los infantes montados sí: se bajan para pelear. El que pelea a pie con una lanza es el vecino que defiende su pueblo.

Hay {fijo dos} calidades de tropa:

- **La línea** cobra sueldo, pelea formada y aguanta. El que cae o se dispersa no vuelve, salvo que lo cure el hospital.
- **La milicia** cuesta poco y no cobra. Pelea suelta y pierde una batalla formal. Pero muchos de los que caen solo se dispersan, y a las horas se juntan de nuevo en su pueblo.

Además, **cada tierra tiene su unidad**. La recluta cualquiera que tenga un pueblo ahí, sea de la facción que sea. Si tomás un pueblo en otra tierra, ahí podés reclutar la de esa tierra.

Y cada facción pelea [a su manera](doctrinas).

## Cómo hago

### Cómo reclutar la unidad de mi tierra

1. Abrí el cuartel. {ir cuartel}
2. Buscá la ficha que dice «De esta tierra».
3. Mirá a quién le gana y con quién pierde antes de gastar.
4. Elegí cuántos y tocá «Reclutar».

### Cómo elegir quiénes van a una salida

1. Elegí el destino en el mapa. {ir mapa}
2. Cada clase de tropa tiene su renglón: poné cuántos van de cada una.
3. Mandalos. Los que no nombraste se quedan en casa.

### Cómo saber qué unidad tengo enfrente

1. En la batalla, cada unidad lleva encima un cartel con sus letras y cuántos quedan. Por ejemplo, Bl son blandengues.
2. Un cuadrado es tuyo. Un rombo es del otro lado.
3. Tocá uno de los tuyos para darle una orden a toda esa unidad.

### Cómo defender un pueblo con poca plata

1. Entrená milicia con lanza y con fusil: en su pueblo pega más fuerte.
2. Hacé una zanja, que frena la carga. {ir zanja}
3. No la mandes a atacar tropa de línea en campo abierto.

## Números

A quién le gana y con quién pierde cada una:

| Unidad               | Le gana a                                               | Pierde con                                                                              |
| -------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Milicia              | Sigue el triángulo y rinde en su pueblo                 | La tropa de línea en campo abierto                                                      |
| Blandengues          | Malones, montoneros, gauchos y milicia a caballo        | Lanceros, y fusileros en fila cerrada                                                   |
| Montoneros           | Fusileros sueltos en campo abierto                      | Lanceros, y quien los espera en fila cerrada. El monte, las lomas y la zanja los frenan |
| Lanceros correntinos | Jinetes, más en el monte, en las lomas y en la zanja    | Fusileros                                                                               |
| Infantes montados    | Montoneros, gauchos y milicia a caballo                 | Jinetes y lanceros de línea. No le sacan ventaja a quien cierra filas                   |
| Cazadores            | Aguantan de frente a los jinetes                        | Montoneros, granaderos y quien los ataca por la espalda                                 |
| Llaneros             | Jinetes, milicia y vecinos con lanza                    | Fusileros                                                                               |
| Granaderos a caballo | Fusileros que no cerraron filas                         | Lanceros, y fusileros en fila cerrada                                                   |
| Gauchos              | Fusileros en el monte, y ahí no les ceden a los jinetes | Lanceros y, en campo abierto, jinetes de línea                                          |

| Qué                                            | Cuánto                   |
| ---------------------------------------------- | ------------------------ |
| Milicia que se vuelve a juntar después de caer | {regla(680, 1, 2) \| %}  |
| Cuánto tarda en juntarse                       | {regla(681) \| horas}    |
| Sueldo de la milicia                           | Nada                     |
| Lo que pega de más la milicia en su pueblo     | {regla(686, 6) - 1 \| %} |

Lo que cuesta cada una, y por qué cambia de un pueblo a otro, está en [la tabla de precios](unidades-tabla).
