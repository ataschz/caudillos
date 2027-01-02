---
titulo: Árbol de la gente
grupo: arboles
orden: 30
resumen: De dónde sale la gente de tu pueblo y a qué se dedica.
buscar: población, vecinos, habitantes, peones, trabajadores
---

## Qué es

Todo sale de los vecinos: los que trabajan el campo, los que atienden los negocios y los soldados. Si ponés a uno en un lado, falta en otro.

## Cómo hago

### Cómo ver en qué anda mi gente

1. Entrá a tu pueblo y tocá la gente, en la barra de arriba. {ir pueblo}
2. Ahí dice cuántos son, cuántos trabajan y cuántos hombres te quedan para el cuartel.
3. En **Crece** dice qué trae gente y qué la espanta.

## Números

::: arbol

- [Vecinos](gente): el lugar lo dan las casas, la comandancia y las obras del campo
  - {rige revision} Las [obras mayores](obras-mayores) de las casas suman lugar
  - Chicos hasta los {fijo 13} años y mayores de {fijo 49}
    - No trabajan y [comen](comida). Los chicos, {codigo(reglas/poblacion, CHILD) | parte}
  - Hombres y mujeres de {fijo 14} a {fijo 49} años
    - [Peones](trabajo): {regla(124, 1, 0)} por cada nivel de una obra del campo
    - [Conchabados](trabajo): hasta {regla(84, 1)} más por nivel, con mejor paga
    - [Negocios](negocios): {regla(307)} por cada nivel
  - Hombres de {fijo 18} a {fijo 49} años
    - [Soldados](tropa): dejan el pueblo y cobran sueldo
    - [Vecinos con lanza](vecinos): siguen trabajando y salen solo si te atacan
  - Muchachos de {fijo 14} a {fijo 17} años
    - [La leva](leva): el último recurso
  - Familias que se van
    - [A fundar otro pueblo](fundar)
    - [A un lugar rico del mapa](lugares-ricos)

:::
