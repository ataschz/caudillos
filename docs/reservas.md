# Reservas

Un ejército puede ser del tamaño que quieras. En el campo pelean a la vez 90 de los que atacan y 110 de los que defienden. Los demás esperan atrás y van entrando a medida que caen los de adelante. Las reglas están en `reglas/reservas.blood`.

| Qué                    | Cómo                                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Quién empieza adelante | De cada tropa, en la misma proporción en que vino. Los cañones y el caudillo van siempre adelante. Un cañón ocupa 3 lugares y el caudillo ninguno      |
| Cuándo entran          | De a 14, cuando hay lugar para todos ellos, o los que queden                                                                                           |
| Por dónde              | Por el borde de su lado. Si hay enemigos en esa entrada, por otra                                                                                      |
| Adónde van             | Con el grueso de los suyos, peleando con lo que encuentren                                                                                             |
| Qué se ve              | Cuántos te quedan y de qué tropa. La reserva del otro no se ve                                                                                         |
| Cuándo se pierde       | Un bando no está vencido mientras le quede gente en la reserva. Pero si cae la comandancia, se pierde igual                                            |
| Los que no entraron    | Vuelven enteros, con su parte en la comida, los caballos y el botín. Si la que cae es una ciudad, los que no entraron se van a otro pueblo de su dueño |
| Vecinos con lanza      | Salen solo hasta completar 110 defensores, como antes                                                                                                  |
| Auxiliares             | Los que esperan cuentan como presentes. Si cae la mitad, se vuelven todos, también los de la reserva                                                   |
| Topes que quedan       | 999 de cada tropa y 30 cañones por ejército, que son los números que entran en la cuenta                                                               |

Una batalla en la que entran todos no cambia en nada: la reserva solo existe si alguno de los dos bandos no cabe.

## Cuando no la dirige nadie

Quién gana se calcula igual que siempre, contando a todos. Lo que cambia es cuánto le cuesta al que gana, porque los que esperan todavía no pegan:

- El que gana pierde más cuanta más gente suya haya esperando, y menos si el otro también tenía gente que no llegó a pelear. Si `x` es la parte del otro bando que cabe en el campo, se multiplica por `√(gente propia / lugares propios · x · (2 − x))`, y lo de adentro de la raíz nunca baja de 1.
- El que ataca paga un 15 % más: su reserva cruza todo el campo, y la del que defiende sale del pueblo.

En 210 batallas grandes entre lugartenientes, el papel acierta quién gana 96 de cada 100 veces. En los que quedan vivos se equivoca en 7,6 puntos de cada 100. En las batallas que ya entraban, esos números son 91 y 10,6.

## Medido con el motor

Un pueblo con todas las obras del mismo nivel, atacado de dos maneras: con ejércitos de 90 uno atrás del otro, que es lo que se podía antes, y con todos juntos. Dirigen lugartenientes de los dos lados.

Cada casilla dice cuántas veces gana el que ataca y cuántos soldados pierde, antes → ahora. Con 90 no cambia nada, salvo contra un pueblo de más de 110.

### Con lugartenientes en el campo

| Contra                            | 90         | 180                      | 300                       |
| --------------------------------- | ---------- | ------------------------ | ------------------------- |
| Pueblo 3, 30 soldados y 5 vecinos | 100 % y 11 | 100 % y 12 → 100 % y 12  | 100 % y 11 → 100 % y 11   |
| Pueblo 5, 54 y 15 vecinos         | 100 % y 31 | 100 % y 30 → 100 % y 30  | 100 % y 30 → 100 % y 30   |
| Pueblo 5 lleno, 107               | 0 % y 82   | 100 % y 112 → 100 % y 89 | 100 % y 112 → 100 % y 85  |
| Pueblo 8, 90 y 20 vecinos         | 0 % y 86   | 100 % y 104 → 100 % y 77 | 100 % y 110 → 100 % y 73  |
| Pueblo 8 lleno, 180               | 0 % y 76   | 12 % y 156 → 12 % y 170  | 100 % y 202 → 100 % y 170 |
| Ciudad de peso 4, 84              | 94 % y 62  | 100 % y 58 → 100 % y 54  | 100 % y 59 → 100 % y 54   |
| Ciudad de peso 5, 110             | 0 % y 80   | 100 % y 108 → 100 % y 97 | 100 % y 112 → 100 % y 97  |

### Resuelta sola

| Contra                            | 90         | 180                     | 300                      |
| --------------------------------- | ---------- | ----------------------- | ------------------------ |
| Pueblo 3, 30 soldados y 5 vecinos | 100 % y 12 | 100 % y 12 → 100 % y 15 | 100 % y 13 → 100 % y 15  |
| Pueblo 5, 54 y 15 vecinos         | 99 % y 34  | 100 % y 33 → 100 % y 38 | 100 % y 34 → 100 % y 38  |
| Pueblo 5 lleno, 107               | 0 % y 85   | 98 % y 112 → 100 % y 86 | 100 % y 114 → 100 % y 89 |
| Pueblo 8, 90 y 20 vecinos         | 2 % y 84   | 99 % y 111 → 100 % y 83 | 100 % y 113 → 100 % y 84 |
| Pueblo 8 lleno, 180               | 0 % y 85   | 0 % y 170 → 13 % y 164  | 42 % y 252 → 100 % y 179 |
| Ciudad de peso 4, 84              | 36 % y 69  | 100 % y 77 → 100 % y 59 | 100 % y 76 → 100 % y 60  |
| Ciudad de peso 5, 110             | 0 % y 85   | 97 % y 114 → 100 % y 88 | 100 % y 114 → 100 % y 87 |

De 8 a 30 batallas en el campo por casilla y de 320 a 1.200 en el papel. Contra un pueblo chico no cambia nada. Contra uno lleno se gana lo mismo que con ataques separados y se pierde menos gente, porque los que caen adelante se reponen en el momento.

La batalla más larga, con 515 contra 740, duró 198 segundos. El tope es de 480.
