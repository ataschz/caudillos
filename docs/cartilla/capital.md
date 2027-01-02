---
titulo: La capital
grupo: pueblo
orden: 58
resumen: Es el pueblo que rinde entero. Se puede mudar, y si la perdés pasa a otro.
buscar: capital, primer pueblo, mudar, cambiar capital, rinde entero, pueblo principal
rige: pelea
---

## Qué es

Uno de tus pueblos es la capital: rinde entero y los demás rinden una parte. Al empezar es el primero que fundaste. Ahí te traen los asuntos del [Cabildo](cabildo).

Si la perdés en un [sitio](sitio), pasa a serlo el pueblo más viejo que te quede.

## Cómo hago

### Cómo mudar la capital

1. Mudá a tu caudillo al pueblo que querés. {ir pueblo}
2. En el panel de ese pueblo buscá **Capital** y tocá **Mudar la capital**.

No se muda con un sitio encima, ni a una ciudad histórica, ni antes de que se puedan sitiar pueblos.

## Números

| Qué                                | Cuánto                                                                        |
| ---------------------------------- | ----------------------------------------------------------------------------- |
| La capital rinde                   | {fijo 100} %                                                                  |
| El segundo, el tercero y el cuarto | {regla(285, 1, 99) \| %}, {regla(285, 2, 99) \| %} y {regla(285, 3, 99) \| %} |
| Entre una mudanza y otra           | {regla(550, 10) \| dias fijos}                                                |

El que era capital pasa a rendir como pueblo de más. Conviene que sea el que tiene más obras de campo.

## Palabras

- **Capital:** el pueblo que rinde entero.
