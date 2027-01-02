# Mirar un pueblo ajeno

Un chasqui puede ir a espiar un pueblo de otro jugador o ir de visita al de un aliado. Las reglas están en [reglas/miradas.blood](../reglas/miradas.blood), lo que se guarda en [servidor/src/miradas.ts](../servidor/src/miradas.ts) y las pantallas en [juego/src/miradas.js](../juego/src/miradas.js).

**Los números son una decisión del juego.** No salen de ninguna fuente de la época.

## Criterio

- La vista del mapa no se comparte. Lo que traen es una foto de ese momento, con su hora, solo para quien los mandó. No se actualiza sola.
- Usa los chasquis, los viajes y los partes que ya había. No hay edificio ni tropa nueva, ni avisos al teléfono.
- Mandar más tiene que ser una decisión: cuentan mejor, pero se notan más y quedan menos para otra cosa.
- Los chasquis que salen solos nunca espían ni visitan.

## Qué trae cada uno

|                    | Espiar                                         | Visitar                                |
| ------------------ | ---------------------------------------------- | -------------------------------------- |
| Edificios          | Cuáles hay, sin el nivel                       | Cuáles hay, con su nivel               |
| Tropa              | Entre cuántos y cuántos                        | Nada                                   |
| Recursos           | Nada                                           | Nada                                   |
| Cuántos van        | De 1 a 3                                       | 1                                      |
| El dueño se entera | Solo si los descubre                           | Siempre                                |
| A quién no         | Los de la propia facción, aliados y protegidos | Quien no recibe visitas de esa persona |

Quien tiene protección de principiante tampoco puede espiar.

## La chance de que los descubran

De cada 100 veces, 10 siempre. El segundo chasqui suma 10 y el tercero, 15 más. Cada nivel del mangrullo suma 4 y cada 5 soldados en el pueblo, 1, hasta 20. Nunca pasa de 90.

| Pueblo                            | Uno | Dos | Tres |
| --------------------------------- | --- | --- | ---- |
| Sin mangrullo y con 10 soldados   | 12  | 22  | 37   |
| Mangrullo 3 y 40 soldados         | 30  | 40  | 55   |
| Mangrullo 8 y 100 soldados        | 62  | 72  | 87   |
| Mangrullo 10 y 100 soldados o más | 70  | 80  | 90   |

En la pantalla se ve entre cuánto y cuánto, porque el número justo delataría el mangrullo y la guardia. Con una foto anterior el margen se achica.

Si los descubren, vuelven sin noticias. No se pierde ninguno.

## Cuánta tropa

Se dice entre qué dos marcas está. Las marcas son fijas, así que mandar muchas veces no dice más que mandar una.

- **Uno:** 0, 10, 60, 250 y 1000.
- **Dos:** suma 30, 100, 160, 400 y 650.
- **Tres:** suma 5, 20, 40, 80, 130, 200, 300, 500 y 800.

## Límites

- Entre un envío y otro al mismo caudillo pasan 6 horas, la mitad en el mundo rápido. Cuenta para todos sus pueblos juntos. Si se los hace volver a tiempo, no cuenta.
- Desde que se abre la revisión general, a los de la propia facción se los puede espiar, y las visitas abiertas son para quienes tienen un pacto y la Coalición ([pactos.md](pactos.md)).
- Un espía que no descubren también puede enterarse de los pactos del dueño.
- Las visitas están abiertas para la facción y la Coalición. Se pueden cerrar, y se puede sumar hasta 20 personas por nombre.

## Que nadie lea de más

El servidor guarda lo que vieron y no lo manda hasta que los chasquis vuelven. Antes de eso, el navegador tampoco sabe si los descubrieron. Lo que manda ya viene sin niveles y con la tropa en marcas. [servidor/tests/miradas.test.mjs](../servidor/tests/miradas.test.mjs) lo comprueba leyendo todo lo que recibe quien los mandó.
