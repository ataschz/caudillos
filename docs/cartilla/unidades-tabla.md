---
titulo: Cuánto cuesta cada unidad
grupo: tropa
resumen: Dónde se recluta cada unidad, qué cuesta y por qué el precio cambia según la tierra.
buscar: precio de los blandengues, precio de los granaderos, precio de la milicia, precio de los gauchos, precio de los montoneros, precio de los cazadores, precio de los llaneros, dónde se recluta, tropa más cara, caballería más cara, más barata
rige: revision
---

## Qué es

Lo que pide cada clase de [milicia y cada unidad de una tierra](unidades). El precio cambia de un pueblo a otro.

## Cómo hago

### Cómo saber cuánto me sale en mi pueblo

1. Abrí el cuartel. {ir cuartel}
2. Cada ficha dice el precio de ese pueblo, con tu facción y tu tierra ya contadas.

### Cómo pagar menos

1. Reclutá la caballería en un pueblo del llano.
2. Reclutá a los que llevan fusil cerca de un puerto.
3. Tené [tejidos](generos) en el galpón.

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

**El precio cambia según dónde estás.** Los de la tabla son cerca de un puerto y con tejidos en el galpón. Lejos, los que llevan fusil o carabina cuestan más o piden [efectos de ultramar](generos): blandengues, infantes montados, cazadores y granaderos. Esos mismos y los correntinos se llevan además un [tejido](generos) cada uno, y los granaderos {regla(682, 29)}. La milicia, los montoneros, los llaneros y los gauchos traen lo suyo y no piden nada de eso.

La tropa a caballo pide un {1 - regla(678, 129, 185) | %} menos de madera, oro y cueros en la pampa, el Litoral y la Banda Oriental, y un {regla(678, 73, 96) - 1 | %} más en el norte y la cordillera. El alimento no cambia. La lanza sale lo mismo en todos lados.

## Palabras

- **Línea:** la tropa que sirve todo el año, cobra y pelea formada.
- **Milicia:** los que se juntan para pelear y después se vuelven a su casa.
- **Fila cerrada:** la tropa formada hombro con hombro. Aguanta mejor la carga de la caballería.
- **Montonera:** gente a caballo que ataca, se dispersa y se vuelve a juntar.

## De dónde sale

La diferencia entre milicia y línea es de las más firmes de la época: en 1817 Mendoza tenía unos pocos cientos de hombres de línea y miles de milicianos. También que el lancero iba a caballo, y que las armas de fuego eran más caras lejos del puerto. Las unidades de cada tierra existieron. A cuánto le gana cada una, cuánto cuesta y cuántos se vuelven a juntar lo decidió el juego, probando miles de batallas para que ninguna les gane a todas.
