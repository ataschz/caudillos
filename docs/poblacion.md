# La gente de los pueblos

Cada pueblo y cada ciudad guarda su gente por edad y sexo. Las reglas están en [reglas/poblacion.blood](../reglas/poblacion.blood). Acá se cuenta de dónde salen las proporciones, qué es una estimación nuestra y por qué los números del juego son los que son.

Lo que se ve en el pueblo sale de estos números: cuántas casas hay, cuántas están ocupadas y cuántos chicos, mayores, mujeres y hombres andan por la calle. Cómo se dibuja está en [docs/figuras.md](figuras.md#el-barrio).

## Las proporciones

De cada mil personas de un pueblo en el que no pasó nada raro:

| Edad     | Mujeres | Hombres |
| -------- | ------- | ------- |
| 0 a 9    | 144     | 151     |
| 10 a 13  | 46      | 49      |
| 14 a 17  | 45      | 45      |
| 18 a 49  | 220     | 240     |
| 50 y más | 30      | 30      |

**Este corte por edades es una estimación nuestra.** Ninguna fuente que hayamos leído usa estos tramos: los interpolamos de las tablas de abajo. Lo que sí dicen las fuentes es la forma general: una población muy joven, con pocos mayores, algo más de hombres que de mujeres y cerca de un cuarto de hombres en edad de pelear.

Había diferencias grandes que el juego no cuenta. La ciudad tenía más mujeres que la campaña, y la frontera, muchos más hombres.

### Lo que leímos

- **Censo nacional de 1869.** De 0 a 14 años, 41,3 %; de 15 a 64, 56,2 %; de 65 en adelante, 2,5 %. Había 105 varones cada 100 mujeres. En «El Censo Nacional de 1869», en A. D. Leiva (coord.), _Los días de Sarmiento_, Dunken, 2010, cuadro 17, que lo toma de Torrado (2003). [Repositorio UCA](https://repositorio.uca.edu.ar/bitstream/123456789/14948/1/censo-nacional-1869.pdf).
- **Buenos Aires en 1827.** Dmitruk y Guzmán, 2017, corrigen el padrón: 28.078 varones y 30.823 mujeres, por grupos de diez años. De ahí estimamos que los varones de 18 a 49 eran cerca del 25 % de todos. [Acta Académica](https://www.aacademica.org/xivjornadasaepa/54).
- **Lo que hace una guerra con un padrón.** Según Dmitruk, en 1827, con la guerra contra el Brasil, figuraban 65 varones cada 100 mujeres de 10 a 19 años, y 55 de 20 a 29. Faltaban por las levas, porque se iban y porque se escondían. También avisa que los chicos se contaban de menos. [2013](https://www.aacademica.org/xiijornadasaepa/64) y [2015](https://www.aacademica.org/xiiijornadasaepa/91).
- **Campaña de Buenos Aires.** Garavaglia, «Ejército y milicia: los campesinos bonaerenses y el peso de las exigencias militares, 1810-1860», _Anuario IEHS_ 18, 2003: entre 50 y 55 % de los varones tenía 20 años o más en 1813, y el contingente pedía cerca de un hombre adulto de cada seis. [Anuario IEHS](https://ojs2.fch.unicen.edu.ar/ojs-3.1.0/index.php/anuario-ies/article/download/2308/2179/6518).
- **La Paz, Entre Ríos, en 1869.** Ferreyra y Cian, 2020: de 0 a 14 años, 47,3 %; de 15 a 64, 51,2 %; de 65 en adelante, 1,5 %. [Ejes](https://pcient.uner.edu.ar/index.php/ejes/article/download/1240/1339/7288).

### Lo que leímos en parte

- **Quilmes en 1815.** Santilli, _Anuario IEHS_ 15, 2000: 136,8 varones cada 100 mujeres, y 149,3 entre los de 20 a 59. Los de 65 en adelante eran el 2 %.
- **Pergamino en 1815.** Toscani, 2005: había más mujeres que hombres, y 38 encabezaban una unidad censal y respondían por su producción. [Acta Académica](https://www.aacademica.org/000-006/100). Por eso en el juego las mujeres trabajan las obras igual que los hombres, y las sostienen cuando ellos faltan.

No leímos las tablas del padrón de 1778 ni las del censo de Buenos Aires de 1855.

## Los muchachos en la guerra

La leva de muchachos del juego es de 14 a 17 años. El servidor rechaza cualquier otra edad, y el mínimo está escrito en un solo lugar, `levyAge`, en [servidor/src/mundos.ts](../servidor/src/mundos.ts). **El corte en 14 es una decisión del juego, no un dato histórico.** Lo que hay documentado:

- Durante el gobierno de Alvear se mandó reclutar a «los niños de 10 a 12 años y los muchachos "que dibagan por la ciudad sin destino"». Di Meglio, «Soldados de la Revolución», _Anuario IEHS_ 18, 2003, nota 31, que cita AGN, X, 30-10-1. [Anuario IEHS](https://ojs2.fch.unicen.edu.ar/ojs-3.1.0/index.php/anuario-ies/article/download/2304/2175/6514).
- Los niños tambores eran frecuentes. Un decreto de 1814 mandó juntar muchachos para músicos, y uno de Rosas de 1851 llevaba de tambores a chicos de 12. Cowen, 2006. [Memoria Académica](https://www.memoria.fahce.unlp.edu.ar/art_revistas/pr.54/pr.54.pdf).
- El servicio en las milicias empezaba, en los papeles, a los 16 o 17 años (Di Meglio 2003; Garavaglia 2003).

En el juego es un último recurso y se cuenta sin adornos: no hay imágenes ni premios.

## Los números del juego

Son decisiones de juego, no datos históricos. Se eligieron con una simulación de 14 días de quien empieza de cero, y de pueblos chicos, medianos y grandes, con y sin mina.

| Qué                      | Cuánto                                                                                                                            | Por qué                                                                                                                 |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Lugar                    | 24, más las casas (40 el nivel 1 y 2 más cada nivel siguiente, hasta 58 el 10), 16 por nivel de comandancia y 2 por nivel de obra | Con un cuarto de hombres, reclutarlos a todos da un ejército algo mayor que el máximo de antes de que hubiera población |
| Peones por nivel de obra | 3 en el ejido y 2 en las afueras                                                                                                  | Con 4, casi cualquier tropa dejaba obras sin gente. Con 3, un pueblo parejo cuida todo con un 17 % del lugar en armas   |
| Sueldo por hora          | Peón 1, conchabado 4, soldado 1, jinete 2                                                                                         | El oro pesa todos los días                                                                                              |
| Compras e impuestos      | 0,4 de oro por hora cada habitante                                                                                                | Sin esto, un pueblo sin mina quedaba trabado al pagar a los peones                                                      |
| Comida por hora          | 0,3 cada uno; los de 0 a 13, la mitad                                                                                             | Hay más gente que antes, y entre todos comen parecido                                                                   |
| Peón que no cobra        | Rinde la mitad                                                                                                                    | Nunca cero, para poder salir del pozo                                                                                   |
| Gente que llega          | 4 % del lugar por hora, por lo que atrae el pueblo                                                                                | Un pueblo más grande crece más rápido                                                                                   |
| Chicos que nacen         | 0,03 por hora cada mujer de 18 a 49, si hay lugar y comida                                                                        | A más gente, más hijos. Más que en la vida real, porque acá las semanas pasan en horas                                  |
| Hombres que se reponen   | 1 % por hora de los que tendría que haber                                                                                         | Perder un ejército se nota unos cuatro días                                                                             |
| Hambre                   | 0,5 % por hora; 1 % los menores de 14 y los mayores de 49                                                                         | Avisa y da tiempo a corregir                                                                                            |
| Piso del hambre          | 20 personas o un quinto del lugar                                                                                                 | Todo pueblo se puede recuperar                                                                                          |
| Leva de muchachos        | Doble de tiempo, −10 con la Iglesia, 48 horas sin gente nueva                                                                     | Tiene que doler                                                                                                         |

La tropa se cuenta entre los hombres de su pueblo, esté donde esté. La gente entra, se va o muere solo cuando se cumple una hora del mundo, así que da lo mismo cuántas veces se mire.

## Menos peones y mejores casas

El 29 de diciembre de 2026 se tocaron tres números, porque a los pueblos grandes les faltaba gente casi siempre. Con las afueras y los negocios, un pueblo con todo en nivel 10 pedía más brazos de los que podía tener.

| Qué                               | Antes       | Ahora                                   |
| --------------------------------- | ----------- | --------------------------------------- |
| Peones por nivel en las afueras   | 3           | 2                                       |
| Dependientes por nivel de negocio | 2           | 1                                       |
| Lugar por nivel de casas          | 40 cada uno | 40 el primero, 2 más cada uno, 58 el 10 |

El ritmo al que llega la gente no cambió, y tampoco el de los hombres que se reponen después de una guerra.

Con todo el pueblo en el mismo nivel, lleno y sin tropa:

| Nivel | Hombres para la tropa, antes | Ahora | Gente que sobra tras cubrir las obras, antes | Ahora |
| ----- | ---------------------------- | ----- | -------------------------------------------- | ----- |
| 1     | 24                           | 24    |                                              |       |
| 3     | 62                           | 63    |                                              |       |
| 5     | 102                          | 107   | 33                                           | 65    |
| 8     | 167                          | 180   |                                              |       |
| 10    | 212                          | 234   | −44                                          | 96    |

Se simularon 14 días de un pueblo que empieza, con los precios de las obras de ese momento. Horas en que faltaron peones, y cuánto se perdió de cosecha:

| Cómo juega                               | Antes          | Ahora          |
| ---------------------------------------- | -------------- | -------------- |
| Parejo, 8 % en la tropa, entra cada hora | 19,1 h, 10,5 % | 0,7 h, 0,2 %   |
| Parejo, 20 %, entra cada 6 horas         | 17,8 h, 10,7 % | 15,2 h, 5,1 %  |
| Parejo, 20 %, entra cada 12 horas        | 11,3 h, 3,9 %  | 7,6 h, 1,8 %   |
| Con pocas casas, entra cada 6 horas      | 21 h, 16,9 %   | 20,4 h, 12,6 % |
| Guerrero, entra cada 6 horas             | 19 h, 15,4 %   | 18,2 h, 9,8 %  |

Quien arma mucha tropa todavía elige entre soldados y cosecha. Esa decisión se quiere conservar.

### Las batallas

Se pelearon batallas completas de un pueblo de nivel 10 contra uno de nivel 5, con zanja, vecinos con lanza, cañones y monte. El grande gana en promedio lo mismo que antes: 87 de cada 100 pasó a 84 con cañones, y sin ellos quedó cerca de la mitad. Hay un caso donde el grande mejora: si manda dos tandas sin cañones y los dos tienen el 20 % de su lugar en armas, pasó de ganar 88 de cada 100 a 98. Los malones y las ciudades quedaron iguales o un poco más fáciles.

## Qué trae gente

Sobre el ritmo normal, cada cosa suma o resta. Todo junto nunca llega a duplicarlo ni a frenarlo del todo, y quien recién empieza no tiene nada en contra.

| Qué                    | Suma hasta | Resta hasta | Cómo se mide                                                            |
| ---------------------- | ---------- | ----------- | ----------------------------------------------------------------------- |
| Nombre en las ciudades | 20 %       | 20 %        | La ciudad que mejor te conoce y la que peor, desde donde empezaste      |
| Trato con la Iglesia   | 15 %       | 15 %        | De 0 a 100; en 50 no cambia nada                                        |
| Pueblos originarios    | 15 %       | 15 %        | La nación más amiga y la más enojada, desde donde empezó con tu facción |
| Alimento de sobra      | 15 %       |             | Al máximo si sobra la mitad de lo que se come                           |
| Capilla                | 10 %       |             | Mientras la Iglesia no esté ofendida                                    |
| Tropa en el pueblo     | 10 %       |             | Al máximo con un soldado cada cinco habitantes                          |
| Misión cercana         | 10 %       |             | A diez leguas o menos de un pueblo guaraní de misión                    |

Cuando algo cambia tu nombre, lo que ya creció no se toca: cuenta desde ese momento.
