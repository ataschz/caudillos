---
titulo: Niebla, lomas y monte
grupo: guerra
orden: 50
resumen: Cómo cambia la pelea según dónde estés parado.
buscar: loma, altura, bosque, árboles, emboscada, visión, terreno, escondite
---

## Qué es

En la batalla ves **lo que ven los tuyos**, y nada más. Desde una loma se ve más lejos y se pega más fuerte hacia abajo. En el monte te escondés, pero marchás lento.

Cada mapa tiene sus lomas, las mismas de cada lado. El monte aparece en el norte, el Chaco y el Litoral.

## Cómo hago

### Cómo preparar una emboscada

1. Meté fusileros en el monte, que son los árboles oscuros, y dejalos en **Mantener**. {ir mapa}
2. Esperá a que el otro pase cerca. Mientras no tiren, no los ven.
3. Apenas tiran se delatan: tené lanceros al lado para cuidarlos.

## Números

| Dónde                   | Qué cambia                                                                             |
| ----------------------- | -------------------------------------------------------------------------------------- |
| Desde una loma          | Fusiles y torres pegan hasta {codigo(reglas/lomas, PLUNGE) \| %} más                   |
| Desde abajo             | Pegan hasta {codigo(reglas/lomas, PLUNGE) \| %} menos                                  |
| Adentro del monte       | Se ve y te ven a {regla(362, 0)} pasos                                                 |
| A pie en el monte       | {1 - regla(362, 1) \| %} más lento                                                     |
| A caballo en el monte   | {1 - regla(362, 2) \| %} más lento, y los jinetes pegan {1 - regla(362, 4) \| %} menos |
| Con cañones en el monte | {1 - regla(362, 3) \| %} más lento                                                     |

## Palabras

- **Loma:** una elevación suave del terreno.
- **Monte:** un lugar con muchos árboles. No es una montaña.
