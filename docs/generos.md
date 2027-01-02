# Los géneros de cada región y las metrópolis

Qué es cada cosa, por qué vale lo que vale y de dónde sale. Cómo se juega está en la cartilla: [los géneros](cartilla/generos.md) y [las metrópolis](cartilla/metropolis.md). Cómo se usa desde otra parte del código, en [generos-interfaz.md](generos-interfaz.md).

**Cómo leer las fuentes.** Como en [ciudades.md](ciudades.md): **[T]** se bajó y se consultó el texto. **[R]** se conoce por el resumen o por el fragmento que muestra un buscador. **Criterio** es una decisión del juego y no un dato.

## La idea

Cada tierra hace una cosa y necesita las de las demás. Así hay un motivo para comerciar con gente lejana, para salirle al cruce a una carreta y para vivir lejos de Buenos Aires.

Ninguno es obligatorio. Los vicios solo suman. La ropa y los efectos de ultramar siempre se pueden reemplazar con oro. Y en los primeros siete días de cada caudillo no se pide nada de eso.

## Los siete

| Género              | Dónde se hace                                             | Para qué sirve                         | Vale en oro |
| ------------------- | --------------------------------------------------------- | -------------------------------------- | ----------- |
| Tabaco              | Corrientes, Tucumán y Salta                               | Vicio: suma lealtad                    | 2           |
| Aguardiente y vino  | Mendoza, San Juan y Catamarca                             | Vicio                                  | 2           |
| Yerba               | Paraguay y Misiones                                       | Vicio                                  | 2           |
| Coca                | La Paz                                                    | Vicio, solo en el Alto Perú            | 2           |
| Tejidos             | Córdoba, Santiago del Estero y San Luis                   | Viste a la tropa                       | 20          |
| Tasajo              | Buenos Aires, Santa Fe, Entre Ríos y la Banda Oriental    | Comida para viajar y para vender lejos | 5           |
| Efectos de ultramar | Ninguna: entran por Buenos Aires, Montevideo y Valparaíso | Armas y herramientas                   | 40          |

Las demás provincias no tienen oficio. Es parte de la elección de dónde vivir: La Rioja, Potosí o Chile ya tienen lo suyo en las minas, en las ciudades o en el puerto.

### De dónde sale

- **La yerba y el tabaco del Paraguay** eran lo que bajaba por el río: unas 270.000 arrobas de yerba por año entre 1803 y 1807 [8] [T]. Corrientes casi no la hacía y la revendía, sobre todo entre 1822 y 1833 [7] [T]. Con el Paraguay cerrado, Buenos Aires tomó yerba del Brasil desde 1813 [6] [T]: por eso los puertos la venden siempre.
- **El tabaco** se sumó en Tucumán, Salta y Catamarca después de 1810 [1] [T].
- **El vino de Mendoza y el aguardiente de San Juan** se vendían en Buenos Aires, Córdoba y Santa Fe [1] [2] [T]. El de Catamarca, en el interior [1] [T].
- **Los ponchos, jergas y frazadas** de Córdoba y de Santiago del Estero iban a todos lados [11], y con bayetas de San Luis se hizo el uniforme del Ejército de los Andes [9] [T].
- **La coca** es de las Yungas de La Paz. Casi toda se consumía dentro del Alto Perú [3] [T].
- **El tasajo** salía del Litoral y de la Banda Oriental, para Brasil y Cuba y para la ración de tropa y barcos [4] [T]. A San Martín le mandaron 1.389 arrobas de charqui en enero de 1816 [9] [T].
- **Los fusiles llegaban por mar.** Dos grupos de comerciantes entregaron unas 22.500 armas en Buenos Aires entre 1815 y 1818. La fábrica de Buenos Aires llegó como mucho a 80 por mes, en buena parte con llaves importadas, y las del interior reparaban [10] [17] [T]. De ahí que la herrería **recomponga y no haga** armas.
- **Los «vicios»** eran parte de la ración: yerba, tabaco y papel son un renglón del presupuesto de guerra de Buenos Aires en 1840 y 1841, y el vestuario, el más grande [5] [T].

Cuánto más caro era un fusil tierra adentro **no se sabe**: no apareció ningún precio. Que llegue al doble es criterio.

## El oficio de la tierra

Es una obra como las demás, en el lugar 34. Da 24 por hora por nivel hasta el 5, y 36 por cada uno de los otros: 120 en el nivel 5 y 300 en el 10. El telar da la décima parte, porque un tejido vale diez veces más. Ocupa un vecino por nivel, como los negocios, y rinde según la gente y la lealtad.

Un pueblo de 150 vecinos gasta 6 por hora de cada vicio. Con el oficio en nivel 5 le sobran más de cien para vender. Un soldado gasta un tejido cada cinco días: 100 soldados, 20 por día. Un telar en nivel 5 viste a 1.440.

En las tierras de ganado, que son la pampa y el Litoral, el oficio es el saladero. Va en este mismo lugar 34, así que los lugares de negocios quedan todos para otros. Trabaja y rinde igual que cuando era un negocio: compra el alimento que sobra y elige entre vender la carne o guardarla. El que tenía uno en un lugar de negocios lo conserva, corrido a este lugar con su nivel, y el otro queda libre. Lo mismo si estaba en obra, cerrado o en espera. En las demás tierras sigue siendo un negocio más. Tres de alimento dan uno de tasajo, que alimenta como tres: no se gana comida, se gana peso. Una marcha lleva la tercera parte de mulas.

Todo se cuenta dentro de `live`, hora por hora, junto con la comida y los sueldos. No hay relojes nuevos ni nada que despierte al mundo.

## Las armas y la ropa

- Hasta 25 leguas de un puerto abierto, la tropa con fusil, los cañones y las mejoras de la herrería cuestan lo de siempre. De ahí sube parejo hasta el doble, a 95 leguas. Son las leguas que le cuesta el viaje a una carreta: por el camino cuenta menos, a campo abierto cuenta el triple, y los ríos grandes y la cordillera se cruzan por sus pasos.
- El puerto de un pueblo es el que queda más cerca por ese camino. Cuyo y el noroeste miran a Valparaíso, así que un bloqueo de Buenos Aires no les pega.
- Si el puerto más cercano está bloqueado, se mide hasta el que sigue abierto y se suma la mitad.
- En vez de ese oro se pueden gastar efectos de ultramar: uno por fusilero, blandengue, infante montado, cazador o granadero, diez por cañón, y 5, 20, 80 y 160 por cada nivel de una mejora (el cuarto lo enseñan las [obras mayores](obras-mayores.md) de la herrería). Se gastan solos, y únicamente donde el oro costaría más que lo que valen.
- Cada recluta de línea se lleva un tejido, y el granadero dos. La milicia, los montoneros, los llaneros y los gauchos traen su ropa y sus armas: no piden nada de esto ([unidades](unidades.md)). Sin tejidos suma en oro la mitad de todo su precio, y todo con el puerto bloqueado. Un lancero pasa de 30 de oro a 100, y a 170. La tropa sin ropa cobra la mitad más de sueldo, y pelea igual.
- La herrería recompone un 4 % de las armas de fuego de los muertos propios por nivel. El que gana una batalla contra otro caudillo se queda con el 30 % de las armas del vencido, y también de las de quien lo estaba ayudando. Las de la tropa prestada las recompone la herrería de su pueblo. Entre las dos cosas nunca se recupera todo: una guerra siempre gasta armas.

### Por qué conviene vivir lejos

El recargo solo sería un castigo. Del otro lado está esto:

- **Lo que se hace lejos vale más.** Una metrópoli paga hasta dos veces y media lo que vale un género, según cuán lejos esté la provincia más cercana que lo hace.
- **En la tierra de los oficios hay algo para vender.** En la del puerto solo hay tasajo, que ahí vale lo mínimo.
- **Las metrópolis del interior ayudan con cosas que el puerto no da:** mulas, jinetes, armas de fuego, carretas, Cabildo.
- **Buenos Aires tiene 333 pueblos con dueño y cinco capítulos de bloqueo.** Lejos hay lugar.

## Las catorce metrópolis

Nadie las ataca ni las gobierna. Compran y venden, ayudan a los pueblos de cerca y favorecen a una facción.

- **Los puntos** van a la facción que suma más entre sus diez mejores reputaciones en esa ciudad, desde 40, repartidos en partes iguales entre esos caudillos. Diez, para que pese la facción entera y no una persona sola. No cuenta quien tiene protección de bienvenida ni quien está suspendido: si no, alcanzaría con abrir cuentas. La época no cambia esto.
- **La ayuda** la da solo la que queda más cerca. Es entera hasta 12 leguas en línea recta y se acaba a las 40. La mitad viene con el lugar y la otra mitad se gana con reputación.
- **Cada día compran y venden hasta cierta cantidad a cada uno.** Así nadie se queda con todo.
- **La que está cerrada está cerrada.** No compra, no vende, no cambia, no tiene feria de animales ni deja abrir casas de comercio. Las carretas que ya iban vuelven con todo, y las casas que había siguen juntando hasta su tope. Solo se la puede ayudar en una crisis. Están cerradas Potosí y Santiago en manos realistas y Montevideo en la guerra con el Brasil. Las del Alto Perú que el plan pone «casi siempre» cerradas quedan abiertas y cambian un 15 % peor.
- **Quien gobernaba una se lleva una casa de comercio ahí.** No cuenta para el tope de tres ni encarece la siguiente, y si la cierra no le devuelven nada.
- **Nadie gana ni pierde un soldado ese día.** Los que tenía en la ciudad van a su pueblo, los prestados vuelven con su dueño y los que están en viaje o aprendiendo siguen siendo suyos. La ciudad queda con sus vecinos de guardia, los de siempre cuando nadie la gobierna (`rule(25)`, 849 entre las catorce), que no son de nadie. Por eso, contando todo el mundo, hay más soldados después que antes.

### Nadie fabrica oro dando vueltas

Una metrópoli pide unas tres veces lo que vale un vicio o un tejido, y ninguna llega a pagar tanto, ni con la mejor reputación ni con toda la ayuda. Ninguna compra efectos de ultramar. El cambio de recursos nunca pasa de 0,95. Lo vigilan dos pruebas. Una recorre en las reglas todas las ciudades, los capítulos, los géneros y las reputaciones. La otra hace dos vueltas típicas en el servidor, con carretas de verdad: tejidos de Córdoba y mulas de Salta, vendidos donde mejor los pagan.

El tasajo sale solo de lo que sobra de la cosecha: comprar alimento no da más. Y de los fusiles que se pierden en una batalla, entre lo que recompone uno y lo que se lleva el otro nunca vuelve todo.

### En un trato entre dos personas

Un vicio cuenta como 5, aunque en las cuentas de las metrópolis valga 2, y rige el tope de 2 a 1 de cualquier trato: se paga entre 2,5 y 10 de oro. Un tejido va de 10 a 40, un tasajo de 2,5 a 10 y un efecto de ultramar de 20 a 80. Así, quien quiera pasarle oro a otra cuenta con una venta cara y una recompra barata deja pasar tres cuartos en cada vuelta, lo mismo que con caballos o con madera, y nunca más.

### Las épocas

Empiezan con un capítulo de la crónica y son las mismas para todos. Ningún capítulo cambia más de dos ciudades a la vez, salvo dos, que cambian tres: el de abril de 1825, cuando nace Bolivia, y el de febrero de 1827, cuando la escuadra del Brasil bloquea el río y lo sienten juntas Buenos Aires, Montevideo y Corrientes. Por eso alguna fecha corre un capítulo de la real. En el juego se ve solo la de hoy.

| Ciudad       | Desde             | Época                          | Por qué                                                                                   |
| ------------ | ----------------- | ------------------------------ | ----------------------------------------------------------------------------------------- |
| Buenos Aires | El comienzo       | Puerto abierto                 | Entran los efectos y salen los cueros [2] [4] [T]                                         |
|              | Febrero de 1827   | Bloqueo brasileño              | Se cierran los ríos [7] [T]                                                               |
|              | Diciembre de 1828 | Puerto abierto                 |                                                                                           |
|              | Marzo de 1838     | Bloqueo francés                | De 823.635 cueros en 1837 a 83.779 en 1840 [4] [T]                                        |
|              | Octubre de 1840   | El auge de los cueros          | 2.340.638 cueros en 1841 [4] [T]                                                          |
|              | Noviembre de 1845 | Bloqueo anglofrancés           | [4] [T]                                                                                   |
|              | Mayo de 1851      | Los años de la lana            | De 4 a 16 millones de libras entre 1837 y 1850 [2] [T]                                    |
| Montevideo   | El comienzo       | Puerto abierto                 |                                                                                           |
|              | Mayo de 1811      | Plaza realista sitiada         | Sitiada hasta 1814 [13]                                                                   |
|              | Junio de 1815     | Años revueltos                 | Ocupación portuguesa desde 1817                                                           |
|              | Febrero de 1827   | En manos del enemigo           | La guerra con el Brasil                                                                   |
|              | Diciembre de 1828 | Capital de un país nuevo       | De 19.364 habitantes en 1820 a 26.909 en 1836 [13] [T]                                    |
|              | Febrero de 1843   | El Sitio Grande                | Hasta 1851 [13]                                                                           |
|              | Febrero de 1852   | Puerto abierto                 |                                                                                           |
| Córdoba      | El comienzo       | Años flacos                    | Se corta la venta de mulas al Alto Perú [1] [15] [T]                                      |
|              | Enero de 1831     | La ciudad se recupera          | Cueros y lana reemplazan a los tejidos [15] [T]                                           |
| Tucumán      | El comienzo       | Ciudad de carretas             | Las carretas del camino al norte [16] [T]                                                 |
|              | Agosto de 1812    | Cuartel del Ejército del Norte | Su fábrica de fusiles sobre todo reparaba [17] [T]                                        |
|              | Enero de 1820     | Carretas y azúcar              |                                                                                           |
|              | Marzo de 1838     | Años de guerra civil           |                                                                                           |
|              | Febrero de 1843   | Carretas y azúcar              |                                                                                           |
| Salta        | El comienzo       | La guerra gaucha               | Frente de guerra, sin feria                                                               |
|              | Febrero de 1826   | La feria vuelve                | Unas 7.400 mulas por año, contra más de 50.000 antes de 1810 ([animales.md](animales.md)) |
| Mendoza      | El comienzo       | Vino para el Litoral           | [1] [2] [T]                                                                               |
|              | Junio de 1815     | El Ejército de los Andes       | Unas 300 personas en la maestranza y 7.000 mulas [9] [17] [T]                             |
|              | Abril de 1818     | Aduana en la cordillera        | 25 % de impuesto para pasar a Chile [1] [T]                                               |
|              | Octubre de 1841   | El engorde                     | Ganado en los alfalfares, para Chile [14]                                                 |
| Corrientes   | El comienzo       | Puerto del alto Paraná         | Cueros, suelas, maderas y tabaco [7] [T]                                                  |
|              | Julio de 1821     | La puerta de la yerba          | La revende, sobre todo entre 1822 y 1833 [7] [T]                                          |
|              | Febrero de 1827   | El río bloqueado               | Se cierran los ríos [7] [T]. Vende y compra la mitad                                      |
|              | Febrero de 1830   | La puerta de la yerba          | Vuelve como antes, un capítulo después que los puertos                                    |
|              | Febrero de 1835   | Guerra en el río               | Las guerras contra Rosas. La yerba también se paga con caballos y mulas                   |
| Asunción     | El comienzo       | Yerba y tabaco                 | [8] [T]                                                                                   |
|              | Agosto de 1812    | El Paraguay de Francia         | Comercio solo por trueque [8] [T]                                                         |
|              | Octubre de 1840   | El país se abre                | [8] [T]                                                                                   |
| Potosí       | El comienzo       | En manos realistas             |                                                                                           |
|              | Noviembre de 1810 | Los patriotas en Potosí        | Hubo comercio solo mientras la tuvieron: 1810–1811, 1813 y 1815 [1] [T]                   |
|              | Mayo de 1811      | En manos realistas             |                                                                                           |
|              | Febrero de 1813   | Los patriotas en Potosí        |                                                                                           |
|              | Julio de 1816     | En manos realistas             |                                                                                           |
|              | Abril de 1825     | Plata buena                    |                                                                                           |
|              | Febrero de 1830   | Moneda feble                   | Desde 1829, con menos plata [12] [T]                                                      |
| La Paz       | El comienzo       | La guerra                      |                                                                                           |
|              | Abril de 1825     | Coca y comercio con el Perú    | [3] [T]                                                                                   |
|              | Octubre de 1841   | La quina                       | 363.910 pesos de quina y cobre en 1846 ([comercio.md](comercio.md))                       |
| Cochabamba   | El comienzo       | La guerra                      |                                                                                           |
|              | Abril de 1825     | El granero de Bolivia          | Abastecía a La Paz y a Oruro ([comercio.md](comercio.md))                                 |
| Chuquisaca   | El comienzo       | La guerra                      |                                                                                           |
|              | Febrero de 1826   | Capital de Bolivia             | Universidad y gobierno [3] [T]                                                            |
| Santiago     | El comienzo       | En manos realistas             | Exagera: la reconquista fue de 1814 a 1817. **Criterio**                                  |
|              | Febrero de 1817   | Chile independiente            |                                                                                           |
|              | Febrero de 1835   | La plata de Chañarcillo        | Desde 1832 ([comercio.md](comercio.md))                                                   |
| Valparaíso   | El comienzo       | Puerto chico                   | 5.317 habitantes en 1813 [18] [R]                                                         |
|              | Febrero de 1817   | El puerto crece                | Crece desde la independencia de Chile. **Criterio**                                       |
|              | Enero de 1831     | El gran puerto del Pacífico    | 40.000 en 1842 [18] [R]. El único que nunca se cierra                                     |

Los renglones sin nota siguen la crónica del juego ([historia.md](historia.md)).

Donde el plan y la historia no alcanzaban, se decidió esto:

- Montevideo sigue vendiendo algunos efectos mientras está sitiada en 1811, porque vivía del mar.
- La yerba se puede comprar en los puertos todo el tiempo. Cuánta entraba del Brasil **no se sabe**.
- El norte queda flojo media temporada, que es lo que pasó. Por eso Salta y Tucumán ayudan con jinetes y armas de fuego en esos años. La fábrica de Tucumán abarata todo lo que paga el recargo por arma de fuego: fusileros y cañones. Las mejoras de la herrería no.

## Las misiones

A diez leguas o menos de un pueblo guaraní de misión llega gente un 10 % más rápido: se muda a los pueblos de alrededor. Son Itatí y Yaguarón, los dos del mapa donde todavía vivían guaraníes. No cuentan los conventos, los santuarios ni las ruinas. Tampoco Salinas de Tarija, porque no hay certeza de que la misión siguiera en pie. En el pueblo se ve en su propio renglón, «Misión cercana», aparte del trato con la Iglesia. Sin los jesuitas desde 1767, mucha gente de las misiones guaraníes se fue yendo a otras provincias [2] [T]. La lealtad que da una capilla está en [lealtad.md](lealtad.md).

## Qué se midió

Con una copia del mundo del 2 de enero de 2027: 831 pueblos con dueño. Son totales, sin nombres.

En la copia del 1 de enero, de 866 pueblos con dueño, 497 están en tierra de ganado y 30 de ellos tienen saladero. Son los que se corren al lugar del oficio, 2 de ellos cerrados. De esos 30, 25 tenían todos sus lugares de negocios ocupados. Otros 21 están en otras tierras, y ahí quedan como negocio.

| Oficio que les toca | Pueblos |
| ------------------- | ------- |
| Saladero            | 491     |
| Telar               | 146     |
| Bodega              | 63      |
| Tabacal             | 63      |
| Ninguno             | 53      |
| Yerbal              | 10      |
| Cocal               | 5       |

| Provincia           | Pueblos | Recargo típico en armas |
| ------------------- | ------- | ----------------------- |
| Buenos Aires        | 333     | 11 %                    |
| Córdoba             | 113     | 37 %                    |
| Santa Fe            | 69      | 23 %                    |
| Entre Ríos          | 56      | 16 %                    |
| Mendoza             | 43      | 3 %                     |
| Corrientes          | 35      | 61 %                    |
| Banda Oriental      | 33      | 0 %                     |
| La Rioja            | 22      | 46 %                    |
| San Luis            | 17      | 29 %                    |
| Santiago del Estero | 16      | 66 %                    |
| Salta               | 16      | 100 %                   |
| San Juan            | 13      | 17 %                    |
| Tucumán             | 12      | 80 %                    |
| Paraguay            | 10      | 83 %                    |
| Catamarca           | 7       | 54 %                    |

El Alto Perú queda en 100 %; Santiago de Chile, sin recargo, y Concepción, en 20 %. Lo que tarda buscar los tres puertos de un pueblo son un par de milésimas de segundo, una sola vez: queda guardado en la base, también cuando el mundo se reinicia. Un bloqueo no obliga a medir de nuevo, porque solo cambia cuál de los tres se usa. Un pueblo típico tiene 97 vecinos, que gastan 93 de cada vicio por día, y 8 soldados en casa, que gastan 1,6 tejidos.

En todas las provincias menos una hay un vecino que puede hacer algún vicio, o una metrópoli que lo vende a menos de 37 leguas. La excepción es Concepción, en el sur de Chile, con 5 pueblos.

## Fuentes

1. C. S. Assadourian y S. Palomeque, «Los circuitos mercantiles del "interior argentino" y sus transformaciones durante la guerra de la independencia (1810-1825)», _Cuadernos de Historia. Serie economía y sociedad_ 13/14, Universidad Nacional de Córdoba, 2015. https://dialnet.unirioja.es/descarga/articulo/9136339.pdf [T]
2. W. Parish, _Buenos Ayres and the Provinces of the Rio de la Plata_, 2.ª ed., Londres, 1852. https://archive.org/details/buenosayresprovi00pari_0 [T]
3. J. M. Dalence, _Bosquejo estadístico de Bolivia_, Chuquisaca, 1851, con datos de 1846. https://archive.org/details/bosquejoestadist00dale [T]
4. M. Á. Rosal, «La exportación de cueros, lana y tasajo a través del puerto de Buenos Aires entre 1835 y 1854», _Anuario de Estudios Americanos_ LV-2, 1998. https://beta.acuedi.org/book/9151/pdf [T]
5. J. C. Garavaglia, «Ejército y milicia: los campesinos bonaerenses y el peso de las exigencias militares, 1810-1860», _Anuario IEHS_ 18, 2003. https://ojs2.fch.unicen.edu.ar/ojs-3.1.0/index.php/anuario-ies/article/download/2308/2179/6518 [T]
6. C. Wentzel, «El comercio del Litoral de los Ríos con Buenos Aires: el área del Paraná, 1783-1821», _Anuario IEHS_ 3, 1988. https://ojs2.fch.unicen.edu.ar/ojs-3.1.0/index.php/anuario-ies/article/download/2629/2480/6886 [T]
7. E. Schaller, «El comercio de la provincia de Corrientes durante la primera mitad del siglo XIX», _Folia Histórica del Nordeste_ 17, 2008. https://revistas.unne.edu.ar/index.php/fhn/article/view/3452/3099 [T]
8. M. Pastore, «Trade contraction and economic regression: the Paraguayan economy under Francia, 1814-1840», 1994. https://mpra.ub.uni-muenchen.de/27353/1/MPRA_paper_27353.pdf [T]
9. D. A. Soria, «La organización del Ejército de los Andes», _Investigaciones y Ensayos_ 64, Academia Nacional de la Historia, 2017. https://portal.amelica.org/ameli/journal/237/2371031005/html/index.html [T]
10. D. Besseghini, «The Weapons of Revolution: Global Merchants and the Arms Trade in South America (1808-1824)», _Journal of Evolutionary Studies in Business_ 8 (1), 2023. https://revistes.ub.edu/index.php/JESB/article/download/34043/39007/111574 [T]
11. J. C. Garavaglia y C. Wentzel, «Un nuevo aporte a la historia del textil colonial: los ponchos frente al mercado porteño, 1750-1850», _Anuario IEHS_ 4, 1989. https://ojs2.fch.unicen.edu.ar/ojs-3.1.0/index.php/anuario-ies/article/download/2619/2470/6876
12. V. Díaz, «Breve historia de la minería en Bolivia», CEDIB. https://www.cedib.org/wp-content/uploads/2012/03/Breve-historia-de-la-mineria-en-Bolivia-mineria.pdf [T]
13. R. Pollero y W. González Demuro, _Población y sociedad de Montevideo_, fascículo 4 de «Nuestra Montevideo». https://fhce.edu.uy/wp-content/uploads/2025/12/Fasciculo4-poblacion.pdf [T]
14. R. Richard-Jorba, «Comercio y producción en el proceso de desarrollo capitalista en la provincia de Mendoza, 1850-1915», _América Latina en la Historia Económica_ 33, 2010. https://www.redalyc.org/pdf/2791/279122161006.pdf [T, el resumen; el arranque en los años 1840 viene del buscador]
15. S. Tell, «El calendario de actividades y la participación mercantil campesina. Córdoba, 1750-1850», _Andes_ 17, 2006. https://www.redalyc.org/pdf/127/12701703.pdf [T]
16. C. Páez de la Torre (h), «Tiempo de las carretas», _La Gaceta_ (Tucumán), 10 de febrero de 2009. https://www.lagaceta.com.ar/nota/313001/informacion-general/tiempo-carretas.html [T]
17. J. M. Mariluz Urquijo, «La industria metalúrgica rioplatense en la primera mitad del siglo XIX», _Épocas_ 1, Universidad del Salvador, 2007. https://p3.usal.edu.ar/index.php/epocas/article/download/360/472/1278 [T]
18. Sobre Valparaíso, fragmentos de buscador sin abrir. [R]
