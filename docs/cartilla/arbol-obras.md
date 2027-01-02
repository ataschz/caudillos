---
titulo: Árbol de obras
grupo: arboles
orden: 10
resumen: Qué abre cada nivel de la comandancia y de las demás obras.
buscar: edificios, construir, desbloquear, niveles, requisitos, árbol tecnológico, habilita, abre, destraba
---

## Qué es

Cada obra pide que la comandancia esté en cierto nivel, y algunas abren cosas a medida que crecen. Empezá por arriba: lo de más adentro pide lo de afuera.

## Cómo hago

### Cómo saber qué me falta

1. Buscá en el árbol lo que querés levantar.
2. Subí por las ramas hasta la primera obra que no tenés: esa es la que sigue.
3. Tocala en tu pueblo para ver cuánto cuesta. {ir pueblo}

## Números

::: arbol

- {Pide comandancia 1}
  - [Chacra, aserradero, mina, cantera y vaquería](campo): no piden nada
  - [Galpón](galpon), [casas](gente) y [posta](chasquis)
  - {Pide comandancia regla(19, cuartel)}
    - [Cuartel](tropa)
      - {Pide cuartel regla(10, fusilero)}: [fusileros](arbol-tropas)
      - {Pide cuartel regla(10, jinete)}: [jinetes](arbol-tropas)
      - {rige revision} La [unidad de tu tierra](unidades) pide más nivel que los comunes
    - [Mangrullo](mapa)
    - [Mercado](mercado)
      - {Pide mercado codigo(reglas/negocios, STEP)}: el primer [negocio](negocios)
      - {Pide mercado codigo(servidor/mundo, DEALER)}: [tratos](tratos) y una [casa de comercio](comercio-ciudades)
    - [Herrería](herreria), [establo](establo) y [zanja](zanja)
      - {Pide zanja regla(370)}: la zanja suma los palos
    - {rige revision} [Oficio de la tierra](generos): tabacal, bodega, yerbal, cocal, telar o saladero, según dónde estés
    - El primer lugar de [las afueras](campo) y un [mangrullo de campaña](mangrullo)
  - {Pide comandancia regla(19, hospital)}
    - [Hospital](hospital)
    - [El Cabildo](cabildo) de tu pueblo principal
  - {Pide comandancia regla(55, 2, 2)}
    - Un [puesto de avanzada](puestos)
  - {Pide comandancia regla(19, parque)}
    - [Parque de artillería](canones)
    - [Fundar otro pueblo](fundar)
    - La platería, un [negocio](negocios)
  - {Pide comandancia regla(725, 2)}
    - Lugar para [un pueblo más](fundar)
    - {rige revision} Las [obras mayores](obras-mayores), del nivel {regla(725, 2) + 1} al {regla(725, 2) + regla(725, 0)} de cada edificio que ya esté en {regla(725, 2)}. [La tabla](obras-mayores-tabla) dice qué géneros pide cada uno
      - Comandancia: más gente en [la partida](respeto)
      - [Obras del campo](campo) y oficio de la tierra: rinden más
      - [Galpón](galpon): un depósito que nadie saquea
      - [Casas](gente): lugar para más gente
      - [Cuartel](tropa): otra tanda a la vez
      - [Mangrullo](mapa): ve más lejos
      - [Mercado](mercado): más negocios, tratos más lejos y más carga
      - [Posta](chasquis): carretas más rápidas
      - [Herrería](herreria): un nivel más en sus mejoras
      - [Hospital](hospital): salva a más
      - [Establo](establo): más animales
      - [Parque de artillería](canones): más cañones
      - [Zanja](zanja): muralla de adobe contra los sitios
      - [Negocios](negocios): rinden más
      - [Capilla](iglesia): pasa a ser iglesia

:::

Cada nivel de comandancia, además, acorta todas las obras: está en [Las obras](obras).

## Palabras

- **Comandancia:** el centro del pueblo. Su nivel abre las demás obras y es lo que hay que voltear en una batalla.
