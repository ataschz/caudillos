---
titulo: Árbol de la lealtad
grupo: arboles
orden: 40
resumen: Qué hace que un pueblo te quiera, qué lo enoja y qué ganás con eso.
buscar: qué suma lealtad, qué resta lealtad, para qué sirve la lealtad
rige: revision
---

## Qué es

Cada pueblo tuyo arranca en {regla(504, 0)} de [lealtad](lealtad). Lo que está en el árbol suma o resta, y el pueblo va de a poco hacia el resultado.

## Cómo hago

### Cómo saber qué le falta a mi pueblo

1. Abrí el panel del pueblo y tocá la lealtad. {ir pueblo}
2. Arreglá primero lo que más resta.
3. Después buscá en el árbol qué te falta sumar.

## Números

::: arbol

- La comida y la paga
  - [Comida](comida) para todos: +{regla(500, 0, 1)}. Con hambre: −{0 - regla(500, 0, 0)}
  - [Sueldos](trabajo) al día: +{regla(500, 1, 1)}. Si debés: −{0 - regla(500, 1, 0)}
  - Sin [leña](comida): −{0 - regla(500, 2, 1)}
  - Cada [vicio](generos) que no falta: +{regla(500, 11, 1)}
- Quién los cuida
  - Tu caudillo vive ahí: +{regla(500, 4, 0)}, y más con [respeto](respeto)
  - [Tropa](tropa) propia en el pueblo: +{regla(500, 5, 1, 1)}
  - Tropa prestada por [un amigo](ayuda): +{regla(500, 6, 1)}
  - Una [capilla](iglesia): +{regla(500, 3, 1)}
    - Si ya es una iglesia, hasta +{regla(724, 31, 5, 0)} más
- Lo que les pasó
  - [Defendieron](defender) el pueblo y ganaron: +{regla(500, 7, 1)}
  - Los saquearon: −{0 - regla(500, 8, 1)}
  - Llamaste a [los muchachos](leva): −{0 - regla(500, 9, 1)}
  - {rige pelea} Perdieron contra un asalto: −{regla(550, 14)}
  - {rige pelea} [Lo tomaste](conquista) y le falta guarnición: −{0 - regla(500, 14, 0, 60)}
  - Hay [sequía](sequias): −{0 - regla(500, 10, 1)}
- Lo que se descuida
  - Un pueblo sin atender: hasta −{0 - regla(500, 13, 9999)}
  - Tener muchos [pueblos](fundar): hasta −{0 - regla(500, 12, 99)}
- {rige pelea} Mientras lo [sitian](sitio)
  - Baja hora por hora, y en {fijo 0} el pueblo se subleva
- Lo que ganás
  - Con {fijo 100}, las [obras](campo) y los [negocios](negocios) rinden {regla(501, 100) - 1 | %} más. Con {fijo 0}, {1 - regla(501, 0) | %} menos
  - Si no es tu capital, rinde según su lealtad, salvo alimento y negocios
  - {rige pelea} Y sin guarnición se subleva, con menos de {regla(509, 1)}
  - Con menos de {regla(509, 1)}, llega menos [gente](gente)
  - Con menos de {regla(509, 0)}, salen menos [vecinos con lanza](vecinos)

:::

Cuánto dura cada cosa y cada cuánto cambia está en [la lealtad](lealtad).

::: tuyo
{mi_lealtad}

:::
