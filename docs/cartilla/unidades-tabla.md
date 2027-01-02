---
titulo: Cuánto cuesta cada unidad
grupo: tropa
resumen: Dónde se recluta cada unidad, qué cuesta y por qué el precio cambia según la tierra.
buscar: precio de los blandengues, precio de los granaderos, precio de la milicia, precio de los gauchos, dónde se recluta, caballería más cara en el norte
rige: revision
---

## Qué es

Lo que pide cada clase de [milicia y cada unidad de una tierra](unidades).

## Cómo hago

### Cómo saber cuánto me sale en mi pueblo

1. Abrí el cuartel. {ir cuartel}
2. Cada ficha dice el precio de ese pueblo, con tu facción y tu tierra ya contadas.

### Cómo pagar menos

1. Reclutá la caballería en un pueblo del llano.
2. Reclutá a los que llevan fusil cerca de un puerto.
3. Tené [tejidos](generos) en el galpón. {ir galpon}

## Números

Lo que cuesta cada uno cerca del puerto, con tejidos y sin contar la facción:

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

**Lejos de un puerto**, blandengues, infantes montados, cazadores y granaderos cuestan más o piden [efectos de ultramar](armas), porque llevan arma de fuego. Ellos y los correntinos gastan además un [tejido](generos) cada uno, y los granaderos {regla(682, 29)}. Los demás traen lo suyo.

La tropa a caballo pide un {1 - regla(678, 129, 185) | %} menos de madera, oro y cueros en la pampa, el Litoral y la Banda Oriental, y un {regla(678, 73, 96) - 1 | %} más en el norte y la cordillera. El alimento no cambia.

## Palabras

- **Línea:** la tropa que sirve todo el año, cobra y pelea formada.
- **Milicia:** los que se juntan para pelear y después se vuelven a su casa.

## De dónde sale

En 1817 Mendoza tenía unos pocos cientos de hombres de línea y miles de milicianos. Las unidades de cada tierra existieron. Cuánto cuesta cada una lo decidió el juego.
