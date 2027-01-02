---
titulo: Milicia, línea y unidades de cada tierra
grupo: tropa
resumen: Cada tierra tiene su unidad, la milicia sale barata y cada facción pelea a su manera.
buscar: lancero, fusilero, jinete, blandengues, montoneros, correntinos, infantes montados, cazadores, llaneros, granaderos, gauchos, milicia, doctrina, triángulo, contra
---

## Qué es

El triángulo manda: el lancero le gana al jinete, el jinete al fusilero y el fusilero al lancero. El lancero pelea a caballo. El que pelea a pie con una lanza es el vecino que defiende su pueblo.

Hay {fijo dos} calidades de tropa:

- **La línea** cobra sueldo, pelea formada y aguanta. El que cae o se dispersa no vuelve, salvo que lo cure el hospital.
- **La milicia** cuesta poco y no cobra. Pelea suelta y pierde una batalla formal. Pero muchos de los que caen solo se dispersan, y a las horas se juntan de nuevo en su pueblo.

Además, **cada tierra tiene su unidad**. La recluta cualquiera que tenga un pueblo ahí, sea de la facción que sea. Si tomás un pueblo en otra tierra, ahí podés reclutar la de esa tierra.

Y **cada facción tiene una manera de pelear**, que vale para toda su tropa.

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

Lo que cuesta cada uno cerca del puerto, sin contar la facción:

| Unidad               | Dónde                                   | Alimento                                    | Madera                                    | Oro                                    | Cueros                                    | Cuartel          |
| -------------------- | --------------------------------------- | ------------------------------------------- | ----------------------------------------- | -------------------------------------- | ----------------------------------------- | ---------------- |
| Milicia con lanza    | En todas                                | {regla(673, 20, alimento, 2, 0 - 1, 0 - 1)} | nada                                      | {regla(673, 20, oro, 2, 0 - 1, 0 - 1)} | nada                                      | {regla(675, 20)} |
| Milicia con fusil    | En todas                                | {regla(673, 21, alimento, 2, 0 - 1, 0 - 1)} | {regla(673, 21, madera, 2, 0 - 1, 0 - 1)} | nada                                   | nada                                      | {regla(675, 21)} |
| Milicia a caballo    | En todas                                | {regla(673, 22, alimento, 2, 0 - 1, 0 - 1)} | nada                                      | {regla(673, 22, oro, 2, 0 - 1, 0 - 1)} | {regla(673, 22, cueros, 2, 0 - 1, 0 - 1)} | {regla(675, 22)} |
| Blandengues          | Buenos Aires                            | {regla(673, 23, alimento, 2, 0 - 1, 0 - 1)} | {regla(673, 23, madera, 2, 0 - 1, 0 - 1)} | {regla(673, 23, oro, 2, 0 - 1, 0 - 1)} | {regla(673, 23, cueros, 2, 0 - 1, 0 - 1)} | {regla(675, 23)} |
| Montoneros           | Santa Fe y Entre Ríos                   | {regla(673, 24, alimento, 2, 0 - 1, 0 - 1)} | nada                                      | {regla(673, 24, oro, 2, 0 - 1, 0 - 1)} | {regla(673, 24, cueros, 2, 0 - 1, 0 - 1)} | {regla(675, 24)} |
| Lanceros correntinos | Corrientes                              | {regla(673, 25, alimento, 2, 0 - 1, 0 - 1)} | nada                                      | {regla(673, 25, oro, 2, 0 - 1, 0 - 1)} | nada                                      | {regla(675, 25)} |
| Infantes montados    | Banda Oriental                          | {regla(673, 26, alimento, 2, 0 - 1, 0 - 1)} | {regla(673, 26, madera, 2, 0 - 1, 0 - 1)} | {regla(673, 26, oro, 2, 0 - 1, 0 - 1)} | nada                                      | {regla(675, 26)} |
| Cazadores            | Córdoba, Santiago del Estero y San Luis | {regla(673, 27, alimento, 2, 0 - 1, 0 - 1)} | {regla(673, 27, madera, 2, 0 - 1, 0 - 1)} | nada                                   | nada                                      | {regla(675, 27)} |
| Llaneros             | La Rioja y Catamarca                    | {regla(673, 28, alimento, 2, 0 - 1, 0 - 1)} | nada                                      | {regla(673, 28, oro, 2, 0 - 1, 0 - 1)} | nada                                      | {regla(675, 28)} |
| Granaderos a caballo | Mendoza y San Juan                      | {regla(673, 29, alimento, 2, 0 - 1, 0 - 1)} | nada                                      | {regla(673, 29, oro, 2, 0 - 1, 0 - 1)} | {regla(673, 29, cueros, 2, 0 - 1, 0 - 1)} | {regla(675, 29)} |
| Gauchos              | Salta y Tucumán                         | {regla(673, 30, alimento, 2, 0 - 1, 0 - 1)} | nada                                      | {regla(673, 30, oro, 2, 0 - 1, 0 - 1)} | {regla(673, 30, cueros, 2, 0 - 1, 0 - 1)} | {regla(675, 30)} |

A quién le gana y con quién pierde cada una:

| Unidad               | Le gana a                                               | Pierde con                                                                              |
| -------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Milicia              | Sigue el triángulo y rinde en su pueblo                 | La tropa de línea en campo abierto                                                      |
| Blandengues          | Malones, montoneros, gauchos y milicia a caballo        | Lanceros, y fusileros en fila cerrada                                                   |
| Montoneros           | Fusileros sueltos en campo abierto                      | Lanceros, y quien los espera en fila cerrada. El monte, las lomas y la zanja los frenan |
| Lanceros correntinos | Jinetes, más en el monte, en las lomas y en la zanja    | Fusileros                                                                               |
| Infantes montados    | Montoneros, gauchos y milicia a caballo                 | Jinetes de línea. No le sacan ventaja a quien cierra filas                              |
| Cazadores            | Aguantan de frente a los jinetes                        | Montoneros, granaderos y quien los ataca por la espalda                                 |
| Llaneros             | Jinetes, milicia y vecinos con lanza                    | Fusileros                                                                               |
| Granaderos a caballo | Fusileros que no cerraron filas                         | Lanceros, y fusileros en fila cerrada                                                   |
| Gauchos              | Fusileros en el monte, y ahí no les ceden a los jinetes | Lanceros y, en campo abierto, jinetes de línea                                          |

La manera de pelear de cada facción:

| Facción                | Manera                | Qué hace                                                                                                                                                                                    |
| ---------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unitarios porteños     | El puerto             | Las armas de fuego y los cañones cuestan un {1 - regla(686, 4) \| %} menos                                                                                                                  |
| Liga del Interior      | Las {fijo tres} armas | Con lanceros, fusileros y jinetes juntos, al menos un {regla(686, 5) \| %} de cada uno, todos pegan un {regla(686, 0) - 1 \| %} más. Los que siguen intactos, otro {regla(686, 1) - 1 \| %} |
| Federales bonaerenses  | Veteranos             | La línea aguanta un {regla(686, 2) - 1 \| %} más, y se van menos cuando falta comida o sueldo                                                                                               |
| Federales del Litoral  | La montonera          | De la milicia que cae se vuelve a juntar el {regla(680, 1, 3) \| %}, y de la línea el {regla(680, 0, 3) \| %}                                                                               |
| Federales del Interior | Caballos de remonta   | La tropa montada marcha un {regla(686, 7) - 1 \| %} más rápido y cada carga descansada pega un {regla(686, 3) - 1 \| %} más                                                                 |

| Qué                                            | Cuánto                   |
| ---------------------------------------------- | ------------------------ |
| Milicia que se vuelve a juntar después de caer | {regla(680, 1, 2) \| %}  |
| Cuánto tarda en juntarse                       | {regla(681) \| horas}    |
| Sueldo de la milicia                           | Nada                     |
| Lo que pega de más la milicia en su pueblo     | {regla(686, 6) - 1 \| %} |

**El precio cambia según dónde estás.** Los de la tabla son cerca de un puerto y con tejidos en el galpón. Lejos, los que llevan fusil o carabina cuestan más o piden [efectos de ultramar](generos): blandengues, infantes montados, cazadores y granaderos. Esos mismos y los correntinos se llevan además un [tejido](generos) cada uno, y los granaderos {regla(682, 29)}. La milicia, los montoneros, los llaneros y los gauchos traen lo suyo y no piden nada de eso.

Los jinetes cuestan un {1 - regla(678, 129, 185) | %} menos en la pampa, el Litoral y la Banda Oriental, y un {regla(678, 73, 96) - 1 | %} más en el norte y la cordillera. La lanza sale lo mismo en todos lados.

## Palabras

- **Línea:** la tropa que sirve todo el año, cobra y pelea formada.
- **Milicia:** los que se juntan para pelear y después se vuelven a su casa.
- **Fila cerrada:** la tropa formada hombro con hombro. Aguanta mejor la carga de la caballería.
- **Montonera:** gente a caballo que ataca, se dispersa y se vuelve a juntar.
- **Remonta:** los caballos de repuesto.

## De dónde sale

La diferencia entre milicia y línea es de las más firmes de la época: en 1817 Mendoza tenía unos pocos cientos de hombres de línea y miles de milicianos. También que el lancero iba a caballo, y que las armas de fuego eran más caras lejos del puerto. Las unidades de cada tierra existieron. A cuánto le gana cada una, cuánto cuesta y cuántos se vuelven a juntar lo decidió el juego, probando miles de batallas para que ninguna les gane a todas.
