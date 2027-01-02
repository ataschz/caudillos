# Caudillos · Alpha

Estrategia en línea por navegador, ambientada en las guerras civiles del Río de la Plata. Fundás un pueblo en un mapa que comparten todos, lo hacés crecer aunque no estés y, cuando hay una batalla, podés dirigirla en tiempo real.

**[Jugar en caudillos.xyz](https://caudillos.xyz)** · Conservás la cuenta de Dominios. Hace falta un navegador con WebGL 2 y WebAssembly. También funciona en el teléfono.

![Una villa vista desde la plaza](docs/pueblo.jpg)

## El mundo

Llegás con seis lanceros y dos fusileros, elegís una provincia de la tierra de tu facción y fundás tu pueblo. Desde ahí todo sigue en el servidor: los recursos entran por hora, las obras y la tropa tardan, y los ejércitos marchan de verdad por el mapa.

- **Pueblo.** Once edificios y hasta quince obras del campo, hasta nivel 10, con dos obras a la vez y una más en espera ([docs/espera.md](docs/espera.md)). La comandancia habilita edificios y acelera las obras. El galpón limita cuánto guardás y protege una parte de los saqueos. El mangrullo te dice cuántos vienen.
- **Se ve crecer.** Empieza como un asentamiento con toldos, fogón y animales sueltos, y pasa a pueblo, villa, ciudad y metrópoli. Con cada etapa aparecen calles, casas mejores, capilla o iglesia, mercado y faroles. Y entre etapa y etapa el barrio crece solo: por cada seis o siete habitantes nuevos se levanta una casa, sobre calles que se van estirando, con ranchos en las orillas, azoteas y tejas cerca de la plaza, y patios, hornos, parrales y corrales en el medio. Si la gente se va, las casas quedan un tiempo, vacías. Todo eso es ambientación y no cambia ninguna regla; cuántos viven ahí, sí.
- **Gente.** Cada pueblo y cada ciudad guarda su gente por edad y sexo, con proporciones sacadas de los padrones y censos de la época. Llegan de a poco mientras haya lugar y comida. Nacen más chicos cuantas más mujeres haya, y llega más gente si tenés buen nombre en las ciudades, buen trato con la Iglesia y los pueblos originarios, una capilla, alimento de sobra y tropa que cuide el pueblo. Las casas, la comandancia y las obras del campo dan lugar. Trabajan las mujeres y los hombres de 14 a 49 años: cada obra toma sola los peones que necesita, tres por nivel y dos en las afueras, y si faltan, todo rinde menos. A los que sobran los podés **conchabar**, que es tomarlos por un sueldo mayor para que una obra rinda hasta la mitad más. Los niños y los mayores no trabajan, pero comen. Las fuentes y los números están en [docs/poblacion.md](docs/poblacion.md). Los pueblos grandes gastan un poco de leña por hora, más en invierno ([docs/lena.md](docs/lena.md)).
- **Sueldos y hambre.** Peones, conchabados y soldados cobran en oro, y la gente deja una parte en compras e impuestos. Sin oro, primero paran los conchabados, después los peones trabajan a media fuerza y la tropa se va yendo. Sin alimento, además, la gente muere de a poco. El juego avisa cuántas horas quedan. Al tocar la gente, el oro o el alimento, arriba, se ve qué entra y en qué se gasta.
- **Tropa.** Los soldados salen de los hombres de 18 a 49 años: el que reclutás deja de trabajar, y si reclutás de más faltan brazos en el campo. En el cuartel los podés **licenciar** y vuelven al pueblo. Los que se pierden en la guerra dejan un hueco que tarda días en cerrarse. Cuando no queda ningún hombre, se puede llamar a los muchachos de 14 a 17, con un costo que se muestra antes de confirmar. A los menores de 14, nunca.
- **Lealtad.** Cada pueblo tiene una lealtad de 0 a 100 que se mueve de a poco. La suben la comida, los sueldos al día, la capilla, la tropa que lo cuida y que el caudillo viva ahí. La bajan el hambre, los saqueos, la leva de muchachos, tener muchos pueblos y pasar más de un día sin darle una orden. Por encima de 60 todo rinde más; por debajo, menos, y salen menos vecinos a defenderlo. Las causas, los números y cómo se midió están en [docs/lealtad.md](docs/lealtad.md).
- **Establo.** Cada pueblo tiene su tropilla de yeguas, caballos y mulas. Las yeguas crían, y vos elegís para qué son las crías. Cada jinete nuevo usa un caballo; si lo licenciás, el caballo vuelve, y el que gana una batalla se queda con la mitad de los caballos de los caídos. Los animales comen el pasto de tu tierra y, cuando no alcanza, alimento del galpón. Si falta, dejan de criar y se pierden de a poco. Las fuentes y los números están en [docs/establo.md](docs/establo.md).
- **A caballo.** Cuando sale un ejército elegís cuántos caballos del pueblo lleva la gente de a pie. Si hay uno para cada uno, marchan al paso de los jinetes; si no, al de los que caminan. Los lanceros montados pelean a caballo, más flojos que un jinete, y los fusileros se bajan. En el cuartel, los lanceros pueden **especializarse** en fusileros o jinetes pagando la diferencia. Las fuentes y los números están en [docs/tropas.md](docs/tropas.md).
- **Vecinos con lanza.** La herrería guarda lanzas. Cuando atacan el pueblo, los hombres que están en casa las toman y pelean al lado de la tropa. Siguen trabajando, no cobran ni marchan, y valen la mitad que un lancero. De los que caen, la mitad muere y la otra queda herida. Las fuentes y los números están en [docs/tropas.md](docs/tropas.md).
- **Artillería.** El parque de artillería cuida un cañón por nivel, con sus tres hombres. Para salir lo tiran cuatro mulas del Establo. El cañón rompe mangrullos y edificios desde donde no le contestan, pero va despacio, tarda en acomodarse y no se defiende de cerca. Si perdés la batalla, el otro se queda con la mitad. No se puede llevar contra los pueblos que empiezan. Las fuentes y los números están en [docs/artilleria.md](docs/artilleria.md).
- **Zanja y palo a pique.** Una obra más del pueblo, para defenderlo. Los primeros niveles cavan una zanja alrededor de la comandancia y desde el cuarto se suman estacas. Quien ataca tiene que entrar por un portón, meterse en la zanja o abrir una brecha, a mano o a cañonazos. Los tuyos pasan sin trabarse. Los pueblos que ya existen empiezan sin ella. Las fuentes, los números y cómo se midió están en [docs/zanja.md](docs/zanja.md).
- **Lugares ricos.** En el mapa aparecen vetas de plata y de piedra, montes, hacienda alzada y campos fértiles. Mandás gente de tu pueblo a trabajarlos, con soldados que la cuiden, y lo que sacan vuelve solo en carretas. Lo que se saca de una mina se termina para siempre y aparece otra veta en otro lado; el resto vuelve a crecer. En las sierras hay muchos más minerales que en la pampa. Otro caudillo puede disputarte el lugar. Las minas y canteras del pueblo bajan de rendimiento hasta un piso. Mejorarlas frena la caída y dejarlas descansar recupera el rendimiento. Las fuentes, los números y cómo se midieron están en [docs/vetas.md](docs/vetas.md).
- **Mejoras.** La herrería también mejora, de a una cosa por vez, lo que lleva la tropa (armas y ropa) y las herramientas del pueblo (arados, hachas y sierras, picos). Los soldados pelean con lo que había cuando salieron. El equipo no ayuda contra la tropa que te gana, así que el triángulo queda igual. Las fuentes, los números y cómo se midieron están en [docs/herreria.md](docs/herreria.md).
- **Heridos.** Una parte de los que caen no muere: queda herida, vuelve a su pueblo y se repone sola, con tiempo y comida. Mientras tanto no cobra, no pelea ni trabaja. El hospital sube la parte que se salva y acorta la espera, y la capilla suma cuando te atacan. Nunca se salva más de la mitad. Las fuentes y los números están en [docs/salud.md](docs/salud.md).
- **Campo.** De ahí salen los cinco recursos: alimento, madera, oro, piedra y cueros. Todo pueblo tiene lugar para una chacra, un aserradero, una mina y una cantera, y seis lugares más que dependen de su tierra. Al este están **las afueras**: un monte, un llano y una sierra con ocho lugares más. Se abre uno cada dos niveles de comandancia, hasta cinco, así que hay que elegir a qué se dedica el pueblo. La vaquería caza ganado cimarrón y da cueros, que hacen falta para los jinetes y las carretas de colonos. Mejorar una obra nunca pide el recurso que da, y cada edificio pide solo dos o tres recursos ([docs/costos.md](docs/costos.md)). Pasás de una zona a la otra con **Centro | Campo | Afueras** o arrastrando.
- **Negocios.** Entre las casas hay cuatro lugares, que se abren con el mercado, para siete negocios que no se repiten: pulpería, fonda, tahona, saladero, curtiembre, platería y almacén. Dan trabajo a los vecinos y dejan oro solos, según la gente, los caminos o lo que sobra de la cosecha. A cambio, el galpón esconde menos. Las fuentes, los números y cómo se midieron están en [docs/negocios.md](docs/negocios.md).
- **Tierras.** Cada facción arranca en la suya, y si se llena se abren las provincias de al lado ([docs/tierras.md](docs/tierras.md)). El primer pueblo tiene la misma tierra en cualquier provincia: dos lugares para cada cosa. Desde la comandancia en nivel 5 podés mandar una expedición a fundar otro: se van familias enteras con sus recursos, y hasta que eche raíces hay que mandarle alimento. Cada pueblo más pide más y rinde menos ([docs/fundar.md](docs/fundar.md)). Antes de que salga ves todo lo que cuesta. Con más de un pueblo hay un límite de tropa para todos juntos, y cada pueblo nuevo suma poco ([docs/limite.md](docs/limite.md)). El mapa muestra qué chance tiene ese lugar de dar cada obra. En las **tierras ricas**, marcadas en el mapa, casi todo sale de una sola cosa.
- **Mercado.** Cambia un recurso por otro, manda carretas entre tus pueblos, una vez o solas cada tantas horas o a una hora fija, y, desde el nivel 3, hace tratos con los vecinos. A los de tu facción les llegás desde el doble de lejos, y podés ofrecerles algo solo a ellos. Podés pedir hasta el doble de lo que das, y lo que nadie acepta vuelve a los dos días.
- **Todo lo tuyo en una lista.** Con más de un pueblo, el panel muestra la suma de recursos y de tropa. Al tocarla se ve lo que hay en cada uno, y la tropa que está en camino, de guardia, en batalla o entrenando. Si te falta algo para una obra, ofrece traerlo de los que lo tengan, con lo que tarda cada uno. El pueblo que manda se guarda un día de comida y de sueldos si gasta más de lo que le entra. Las cuentas están en [juego/src/reservas.js](juego/src/reservas.js).
- **Mapa.** El Virreinato del Río de la Plata, Chile y el sur del Imperio del Brasil. Hay bandoleros para saquear, 36 ciudades históricas y lugar para miles de pueblos. No se puede fundar en tierras del Imperio.
- **Coordenadas y buscador.** Cada casillero tiene su X, que crece hacia el este, y su Y, que crece hacia el sur. Los números están en los bordes del mapa. En el buscador ponés «120, 85», el nombre de un lugar o el de un jugador, y elegís de la lista adónde va el mapa. Al tocar un casillero, sus coordenadas se copian para pasárselas a alguien. Por nombre aparece solo lo que ya conocés, y de un jugador, solo los pueblos suyos que ya viste: la niebla vale también para el buscador. Está en [juego/src/buscador.js](juego/src/buscador.js).
- **Géneros.** Cada tierra hace lo suyo: tabaco, aguardiente, yerba, coca, tejidos o tasajo. Los vicios ponen contenta a la gente, los tejidos visten a la tropa y los efectos de ultramar, que llegan por mar, abaratan las armas lejos de un puerto. Ninguno es obligatorio. Las fuentes, los números y lo que se midió están en [docs/generos.md](docs/generos.md).
- **Metrópolis.** Las catorce ciudades más grandes no se atacan ni se gobiernan. Compran y venden géneros, ayudan a los pueblos de cerca y dan sus puntos a la facción con mejor nombre ahí. Cada una cambia con la historia.
- **Ciudades históricas.** Las demás tienen guarnición y se toman con un sitio, más largo que el de un pueblo. Le dan recursos y voluntarios a quien las toma, y una ventaja a toda su facción.
- **El Cabildo.** Desde la comandancia en nivel 3, los vecinos de la capital traen asuntos con dos respuestas, y cada una deja algo distinto: recursos, gente, tropa, tiempo de obra o respeto. Llega uno cada 20 horas, esperan hasta tres y nadie pierde nada por no contestar ([docs/cabildo.md](docs/cabildo.md)).
- **Invitar amigos.** Cada jugador tiene un link, en el menú. Quien crea su cuenta con él puede elegir la misma facción y fundar en el lugar libre más cercano al pueblo de quien lo invitó, hasta diez casilleros. Si elige otra facción, arranca en la tierra de esa. Una invitación cuenta cuando el amigo sigue jugando a la semana y ya tiene una comandancia en nivel 5; se revisa cada noche. Da un título y laureles en el escudo y en la charla, nunca recursos ni tropa. El servidor lo lleva en [servidor/src/invitaciones.ts](servidor/src/invitaciones.ts).
- **Pueblos.** En un ataque se saquean, y cambian de dueño solo en un sitio. Los primeros tres días nadie puede atacarte, salvo que ataques vos a otra persona. No se puede atacar a alguien de la misma facción hasta 72 horas después de que empiece la revisión general: desde ahí, lo que une a dos caudillos es un pacto.
- **Pactos.** Dos caudillos de cualquier facción acuerdan no atacarse, no saquearse ni espiarse, y se ayudan. Se propone con un chasqui, lo saben solo los dos y se puede romper. También se puede pagar un tributo a cambio de protección ([docs/pactos.md](docs/pactos.md)).
- **Sitios.** Un ejército puede acampar alrededor de un pueblo y cortarle todo. Si la lealtad de adentro llega a cero, el pueblo se subleva y, si nadie vence a los de afuera en 24 horas, lo toma el que sitia, con un obsequio y una guarnición. Hay tiempo para pedir ayuda, salir a pelear o negociar. Quien pierde su último pueblo puede empezar de nuevo. La capital, que rinde entera, se puede mudar. Cómo funciona, los números y cómo se midió están en [docs/sitio.md](docs/sitio.md).

### Lo que se sabe y lo que no

El mapa tiene niebla. La geografía, los caminos, las ciudades históricas y los campamentos de bandoleros (también cuáles están vacíos) se ven siempre; los pueblos ajenos, sus puestos y sus ejércitos, solo si alguien tuyo los vio.

- **Lo que tenés a la vista.** Cada pueblo tuyo ve ocho casilleros alrededor, y más con el mangrullo mejorado. Un **mangrullo de campaña** ve catorce. Se levanta en el mapa con madera, gente y comida; si se quedan sin comida, se vuelven. Lo que se ve desde ahí está al día.
- **Lo que viste una vez.** Una columna o una carreta anota lo que tiene cerca y lo cuenta cuando vuelve, o antes si manda un chasqui. Queda en el mapa apagado y con fecha: «avistado hace 3 días». Si después cambia de dueño, no te enterás hasta que alguien pase de nuevo.
- **Chasquis.** Se entrenan en la **posta**. Van a mirar un lugar, hacen de correo cada seis horas y alcanzan a un ejército en marcha para cambiarle el rumbo.
- **La Cartilla del caudillo.** Explica cada mecánica, con árboles, recetas paso a paso y los números que dan las reglas. Está en el menú, detrás de cada «?» y en [caudillos.xyz/cartilla](https://caudillos.xyz/cartilla), sin cuenta. Con tu pueblo abierto, dice qué tenés y qué te falta ([docs/cartilla.md](docs/cartilla.md)).
- **Mirar un pueblo ajeno.** Se lo puede espiar, con riesgo de que descubran a los chasquis, o visitar si el dueño quiere. Lo que traen es una foto con fecha, solo de quien los mandó. Los números están en [docs/miradas.md](docs/miradas.md).
- **Provisiones.** Para atacar lejos hay que cargar comida para la ida y la vuelta en mulas. Cerca van con lo puesto. En el camino la gastan, y al volver lo que sobra va al galpón. Si llevan de más, algunos de los vencidos se suman a tu pueblo. Las cuentas y las fuentes están en [docs/provisiones.md](docs/provisiones.md).
- **Caminos.** Todos van por la ruta que se dibuja antes de mandarlos. Por camino se tarda menos que a campo traviesa. Los ríos grandes y la cordillera se cruzan solo por un paso, y se puede elegir por dónde ir ([docs/caminos.md](docs/caminos.md)).
- **Tener un paso.** El primero que llega decide quién cruza, quién paga y quién no. Alcanza con apostar tropa, que come de lo que llevó, o con tener un pueblo pegado. Sacárselo es una batalla en la que el que ataca empieza a medio cruzar. Los pasos de las ciudades más grandes no se cierran ([docs/pasos.md](docs/pasos.md)).
- **Puestos de avanzada.** Se fundan sobre un camino o en un paso, con ocho soldados o más. Dejan pasar gratis, cobran peaje o cierran el paso, por separado a carretas y ejércitos, a tu facción, al resto y a quien nombres. Quien manda elige si paga, rodea o pelea. Lo cobrado queda en el puesto hasta que lo mandás a buscar, y se puede saquear. El dueño ve los últimos 10 que pasaron y qué dejaron o por qué pasaron gratis. No dice cuántos eran, cuándo ni a dónde iban, y los chasquis y quienes vuelven a su casa son un mismo renglón sin nombre: si no, delataría a los que espían.

Las amenazas a tus pueblos se avisan siempre, aunque no sepas de dónde vienen. La tropa que vuelve a casa y los malones no pagan peaje.

![Los recursos, en el campo](docs/campo.jpg)

![El mapa](docs/mapa.jpg)

## Las batallas

Al mandar un ejército, o cuando ves venir uno, elegís si la vas a dirigir.

La salida siguiente arranca como la última: quién dirige y si en los puestos del camino pagan o rodean. Arriba del botón dice qué quedó elegido. Se guarda en el aparato ([costumbre.js](juego/src/costumbre.js)). Pelear con un puesto se elige siempre a mano, y las carretas empiezan siempre pagando.

| Quién está | Cómo se define                                          |
| ---------- | ------------------------------------------------------- |
| Los dos    | En tiempo real, uno contra otro                         |
| Uno solo   | En tiempo real, y la IA maneja al ausente               |
| Nadie      | Se calcula con la fuerza de cada bando y algo de suerte |

Un ejército no tiene tope, y pelean todos a la vez: si atacás con 200, los 200 están en el campo desde el principio. Lo mismo vale para el que defiende. Cómo entran y cuánto cuesta en el servidor y en la pantalla está en [docs/aforo.md](docs/aforo.md).

Importa qué tropa mandás. A igual costo, cada una le gana a otra y pierde con la tercera:

| Tropa    | Le gana al | Por qué                                 |
| -------- | ---------- | --------------------------------------- |
| Lancero  | Jinete     | Le pega un 60 % más                     |
| Jinete   | Fusilero   | Llega rápido, pega fuerte y aguanta más |
| Fusilero | Lancero    | Le pega el triple, y desde lejos        |

El cálculo de las batallas sin nadie tiene en cuenta lo mismo.

Al tocar un lugar en el mapa ves cuánto se tarda en llegar. Un ataque se puede cancelar mientras va en camino: la tropa vuelve sin pelear y tarda lo que llevaba de viaje.

Entre tus pueblos y ciudades la tropa se mueve desde el panel del pueblo, con **Mandar tropa** y **Traer tropa**. Puede ir tu caudillo. Queda ahí, come de ese pueblo y sale a pelear desde ahí. Mientras va en camino también la podés hacer volver. Lo mismo con las carretas entre tus pueblos: vuelven con toda la carga y tardan lo que llevaban de viaje. Lo que ya acordaste con otro caudillo llega igual.

Desde que el ejército llega hay dos horas para entrar. Si te vas en el medio, la IA sigue por vos. Los que caen, caen de verdad: el parte cuenta quiénes quedaron y qué se llevaron. Si cae tu caudillo, se repone en seis horas.

![Una batalla dirigida en persona](docs/batalla.jpg)

### Eventos

Cada 21 a 43 horas pasa algo en uno de tus pueblos. Podés ocuparte vos o dejar que se resuelva solo.

| Evento              | Qué pasa                                                                     | Qué podés hacer                                                            |
| ------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| **Malón**           | Sale de una toldería y cruza el mapa. Avisa ocho horas antes, como mínimo    | Parlamentar con raciones y plata, dirigir la defensa o dejarla al teniente |
| **Bandoleros**      | Lo mismo, donde no hay naciones en guerra con vos                            | Lo mismo                                                                   |
| **Contrabandistas** | Se quedan doce horas y ofrecen lo que te falta a mejor precio que el mercado | Aceptar el trato, mandar tropa a decomisar la carga o dejarlos seguir      |

Si el malón gana se lleva lo que el galpón no esconde, nunca el pueblo. Si lo rechazás, deja animales y plata. Los primeros tres días solo aparecen contrabandistas, y a quien no entra por diez días no le pasa nada.

![Un malón camino al pueblo](docs/malon.jpg)

**La sequía** no es de nadie: cae sobre una provincia entera, 4 o 5 veces por temporada, y dura dos días en los que las chacras rinden la mitad. Se anuncia un día antes, en el pueblo y en el mapa, y los pozos que caves desde el aviso la suben al 85 %. La cuenta está en [docs/sequias.md](docs/sequias.md).

### Lo que pasa en las ciudades

A las 36 ciudades históricas les pasan cosas que no dependen de quién las gobierna: unas cinco por semana, repartidas por el mapa, nunca dos a la vez en la misma y con dos semanas de descanso entre una y otra. Se anuncian 24 horas antes y las ve todo el mundo, en el mapa y en la ficha. La ficha no dice quién gobierna ni cuánta tropa hay si no lo sabías. Las fuentes, los números y lo que está en duda están en [docs/ciudades.md](docs/ciudades.md).

| Qué          | Cuánto dura  | Qué cambia en la ciudad                                                                            | Cómo se ayuda     |
| ------------ | ------------ | -------------------------------------------------------------------------------------------------- | ----------------- |
| **Hambruna** | De 24 a 48 h | Se defiende con un 20 % menos de tropa y las chacras rinden el 60 %. Más probable donde hay sequía | Mandando alimento |
| **Epidemia** | De 36 a 60 h | Se defiende con un 15 % menos, produce un 25 % menos y no llega gente nueva                        | Mandando alimento |
| **Motín**    | De 12 a 18 h | Se defiende con un 30 % menos                                                                      | Mandando oro      |
| **Feria**    | De 24 a 48 h | Se cambia a 95 por cada 100, también desde otro pueblo, con carretas que van y vuelven             |                   |

- **La guarnición no pierde a nadie.** Los que faltan no pelean y vuelven a su puesto cuando termina. Si la ciudad cae mientras tanto, van a otro pueblo de su dueño.
- **Ayudar.** Cualquiera manda carretas desde un pueblo con mercado, y puede hacerlas volver. Cuando se junta lo que hace falta, la crisis termina, aunque nunca antes de las primeras 6 horas. A cambio solo hay un parte de agradecimiento y algo de reputación en esa ciudad. Lo que sobra o llega tarde vuelve.
- **Caseros.** En los últimos tres días de la temporada no empieza ninguna.

### Comerciar con las ciudades

Un camino para quien prefiere comerciar a pelear. Cada ciudad histórica vende algo suyo, como la cal de Paraná o la plata de Potosí, y compra dos cosas que le faltan. Está en la ficha de cada una y en la pestaña **Ciudades** del mercado. Las fuentes, los números y los abusos que se pensaron están en [docs/comercio.md](docs/comercio.md).

| Reputación         | Desde | Cambian a       | Además                    |
| ------------------ | ----- | --------------- | ------------------------- |
| **Desconocido**    | 0     | 70 por cada 100 |                           |
| **Conocido**       | 25    | 78              |                           |
| **De confianza**   | 60    | 86              | Podés abrir una casa      |
| **Vecino ilustre** | 85    | 92              | Tu casa junta un 23 % más |

- **La reputación** es una por ciudad y arranca en 10. Sube al cambiar ahí, hasta 6 puntos por día, y al ayudar en una crisis. Baja 30 si atacás la ciudad y 8 si saqueás un pueblo a menos de 8 celdas. Si no entrás, baja muy de a poco y nunca del todo.
- **La casa de comercio** junta lo típico de la ciudad al ritmo de una obra de nivel 5, hasta lo de un día. Lo traen tus carretas, que pagan peaje como cualquiera, cuando las mandes o solas cada tantas horas. Una por ciudad, y hasta tres según el nivel del mercado: 3, 6 y 9.
- **Quien gobierna la ciudad** les cobra a todas el mismo impuesto, de 0 a 20 %, y puede cerrar una con 24 horas de aviso. En ese caso vuelven lo guardado y la mitad de lo que costó. Sin caudillo, nadie cobra ni cierra.
- **Comerciar o conquistar.** Cuando sale tu tropa contra una ciudad, tu casa de ahí cierra y perdés lo que guardaba. El juego lo avisa antes.

### Pueblos originarios

Quince naciones tienen su territorio en el mapa, cada una con sus tolderías o sus aldeas. No son monstruos ni un desastre natural: tienen intereses, aliados y rivales, y cada una te trata según lo que hiciste. Las fuentes, y lo que está en duda, están en [docs/pueblos.md](docs/pueblos.md).

- **Dónde viven.** Las que eran nómades mudan las tolderías con la estación, por las rastrilladas, entre el agua y el pasto. Las que cultivaban la tierra se quedan. El territorio se ve siempre; las tolderías, solo si alguien tuyo las vio o si esa nación es tu aliada.
- **Cómo están con vos.** De la guerra a la alianza. Mejora con obsequios, trueques y tratados cumplidos; empeora si fundás en su tierra, levantás un puesto ahí o rompés lo acordado. Lo que hacés con una llega a sus aliadas y a sus rivales. Cada facción arranca donde la ubica la historia.
- **Tratados.** Mientras hay uno en vigor, esa nación no te ataca. Una nación aliada te avisa lo que ve y te puede mandar **auxiliares**: de 2 a 8 jinetes que pelean con vos sin cobrar. No son tuyos: se vuelven a su tierra si se vence o se rompe el tratado, si falta comida o si cae la mitad. Cómo se midió está en [docs/auxiliares.md](docs/auxiliares.md).
- **Malones.** Solo salen de naciones en malos términos con vos y que te tienen a su alcance. Los ven venir tus mangrullos, tus puestos, tus chasquis y tus aliados. Si se llevan algo, podés perseguirlos y recuperarlo antes de que lleguen.
- **Lo que no se puede.** Ninguna toldería se saquea, se arrasa ni se conquista.
- **El sur.** Del río Negro para abajo es tierra mapuche, manzanera y tehuelche. Se ve en el mapa y todavía no se puede fundar ahí.

### La Iglesia

Un poder neutral: no tiene tropa, no ataca y nadie la puede atacar. En el mapa hay quince lugares reales, entre conventos, parroquias, santuarios y dos ruinas jesuíticas. Las fuentes, los números y lo que está en duda están en [docs/iglesia.md](docs/iglesia.md).

- **Encontrarla.** Cada misión se ve recién cuando alguien tuyo pasa cerca. De la más próxima a tus pueblos te hablaron, y podés mandarle un chasqui.
- **El trato.** Va de 0 a 100 y es uno solo con todas. Sube con visitas y limosnas, baja si saqueás un pueblo con capilla, y con el tiempo vuelve al medio.
- **La parcela.** Con buen trato te piden un lugar para una capilla, una por pueblo. No ocupa tierra ni frena las obras. Podés decir que no sin perder nada, y sacarla después con costo en el trato. Es la misma capilla que se ve en el pueblo.
- **Para qué sirve.** En ese pueblo el caudillo herido se repone en la mitad del tiempo, se salva un 15 % más de los que caen defendiéndolo y los malones se ven venir 4 horas antes.
- **Las ciudades.** La ficha de cada ciudad histórica cuenta cuántas capillas tiene cerca cada facción. Por ahora no da ventajas.
- **Los jesuitas.** Los habían expulsado en 1767. Lo que dejaron aparece como ruinas o como pueblos con otros religiosos.

### Charla

Los jugadores hablan en **Mundo**, en su **Facción**, en **grupos** cerrados o en privado, de a dos. Tocando un mensaje se puede reaccionar, responderlo en su propio hilo, silenciar a quien lo escribió o denunciarlo. Con `@nombre` se llama a alguien: le aparece en **Para vos**, junto con las respuestas en sus hilos.

En **Ajustes de la charla** cada uno elige si participa en Mundo, si lo pueden nombrar ahí y quién le escribe en privado: todos, solo aliados o nadie. Un aliado es alguien de la misma facción o alguien a quien ya le escribió en los últimos 30 días. El servidor hace cumplir esas reglas. Los mensajes se borran a los 30 días.

Un **grupo** es una charla cerrada, de hasta 20 personas. Quien lo arma le pone nombre e invita por nombre de usuario, y nadie entra sin aceptar. Solo quienes están adentro saben que existe y leen lo que se dice, cada uno desde que entró. Vale en todos los mundos y admite gente de cualquier facción, como los mensajes privados, y una invitación llega solo a quien recibiría un mensaje privado de esa persona. Quien lo lleva puede cambiar el nombre, sacar gente y cerrarlo; si se va, pasa a quien entró primero. Un grupo no comparte el mapa ni los partes. Los límites son constantes en [charla.ts](servidor/src/charla.ts).

Desde un grupo se puede **pedir ayuda**: qué recurso, cuánto y para qué pueblo. El pedido queda en la charla como una tarjeta, que leen solo los de la misma facción en ese mundo, y ellos mandan desde ahí lo que quieran con las carretas de su mercado. Dice dónde queda ese pueblo porque su dueño lo pide, y nada más del mapa. Dura dos días y hay uno por pueblo. En un día se puede recibir hasta lo que los pueblos propios producen en seis horas, y 1.500 como mínimo, sumando a todos los que mandan. Quien está bajo la protección de principiante puede pedir, pero no mandar. Está en [apoyo.ts](servidor/src/apoyo.ts) y [apoyo.js](juego/src/apoyo.js).

Del mismo modo se pide **tropa para defender** un pueblo: los que hagan falta, por el tiempo que haga falta. Siguen siendo de quien los manda, que les paga y los puede llamar; comen donde están, y ahí nadie puede atacar con ellos. Las bajas se reparten en proporción. Todo lo que pasa con ellos está en [docs/auxilio.md](docs/auxilio.md).

También se puede **mandar a defender** un pueblo conocido de la misma facción sin que nadie lo pida, desde el mapa. No hay tope de soldados ni de tiempo: esa tropa come solo los víveres que le dio su pueblo y vuelve sola cuando se terminan. Quien la recibe la puede mandar de vuelta, o cerrarle la tranquera en la Comandancia.

### Avisos en el celular

Quien quiere se entera con el juego cerrado de tres cosas: sale un **ataque** hacia un pueblo o un puesto suyo, termina una **obra** o se llena un **galpón**. Se activan en el menú, en **Avisos en el celular**, y cada equipo elige los suyos. Andan en Android, en computadoras y en iPhone desde iOS 16.4, si el juego está agregado a la pantalla de inicio.

- **Ataques:** suenan cuando el ejército sale o cambia de rumbo, con la hora de llegada. Si el mismo jugador insiste con el mismo lugar, una vez cada diez minutos.
- **Obras y galpones:** no suenan si tenés el juego a la vista. Los galpones se miran cada diez minutos, y cada pueblo avisa como mucho una vez cada seis horas.

Son notificaciones web push, sin otra empresa en el medio: el servidor le habla directo al navegador de cada uno (Google, Apple, Mozilla o Microsoft), y el texto viaja cifrado hasta el equipo. El cifrado está en [sobre.ts](servidor/src/sobre.ts), qué se manda y a quién en [avisos.ts](servidor/src/avisos.ts), y lo que corre en el navegador en [avisos.js](juego/public/avisos.js). La clave que firma sale de `DOMINIOS_AUTH_SECRET`, así que no hay otro secreto que cuidar; si ese cambia, cada equipo se vuelve a anotar solo al abrir el juego.

### Sin conexión

Si se corta mientras alguien juega, una franja debajo de la cabecera lo dice hasta que vuelve, con la hora de lo último que contestó el servidor. Si hay internet y el que falla o tarda es el servidor, dice «El juego no contesta»: lo decide [corte.js](juego/src/corte.js). Si abre el juego sin señal, ve una página propia en vez del error del navegador, y entra sola cuando hay conexión. Esa página es [sin-conexion.html](juego/portada/sin-conexion.html), con todo lo que muestra adentro, y la guarda [avisos.js](juego/public/avisos.js) la primera vez que se entra. No guarda nada más. Si la página cambia, hay que subir el número de `KEPT` en ese archivo.

### Instalar el juego

Se ofrece en la tarjeta de avisos y en el menú, solo donde se puede y mientras no esté instalado. Donde el navegador presta su ventana, como Chrome en Android y en la compu, el botón la abre. En iPhone y iPad no hay forma de abrirla desde la página, así que se muestran los pasos. Está en [instalar.js](juego/src/instalar.js).

### La Crónica

Cada mundo empieza el 25 de mayo de 1810 y llega a febrero de 1852, a la batalla de Caseros, en noventa días. La fecha se ve arriba, junto al escudo. Cada dos o tres días se abre un capítulo de un libro que cuenta cómo se formó el país, con pinturas y grabados de época, y lo lee la voz de un viejo. Los anteriores quedan en **Crónica**, en el menú. Cada capítulo cambia una cosa mientras dura, igual para todos: con el cruce de los Andes se marcha más rápido en Cuyo y Chile, con el bloqueo francés la pulpería paga peor. Lo que sigue después de Caseros llegará en otras entregas. Las fuentes, las láminas y la voz están explicadas en [docs/historia.md](docs/historia.md).

### El marcador

Las facciones compiten durante toda la temporada. Cada ciudad histórica le da a la facción de quien la gobierna de 1 a 5 puntos por día, según su importancia, y los últimos tres días, desde Caseros, el triple. Una ciudad sin dueño no da nada. Pasado el día 90 el marcador queda quieto, no se ataca más y el libro suma una última página con lo que pasó en ese mundo. Una semana después empieza [otra temporada](#las-temporadas).

Desde el día 63,5, la facción que va primera ocupa el lugar de Rosas, **el Restaurador**: a los suyos la pulpería les da un 15 % más y al resto un 15 % menos. Los demás se pueden sumar a **la Coalición**, desde el marcador: entre ellos no se atacan, y al sacarle una ciudad histórica al Restaurador se les suman voluntarios.

Se abre desde **Marcador**, en la cabecera o en el menú: los puntos de cada facción, cuántas ciudades gobierna, cuánto suma por día y los diez caudillos que más le dieron a la suya. No dice qué ciudad tiene quién: eso hay que ir a verlo.

### Los mundos

| Mundo   | Velocidad | Dura    | Cuándo                                   |
| ------- | --------- | ------- | ---------------------------------------- |
| Mundo 1 | Normal    | 90 días | Abierto                                  |
| Mundo 2 | El doble  | 45 días | Abre cuando `DOMINIOS_DOBLE` tenga fecha |

La cuenta, el caudillo y los mensajes privados son los mismos en todos. Los pueblos, la facción, la charla general, el marcador y el momento de la historia son de cada mundo. En el segundo, y en el primero desde su segunda temporada, la facción se elige al llegar y queda fija con el primer pueblo.

En esas mismas temporadas el juego sugiere fundar **cerca de la propia facción**: junto a un grupo de los que llegaron último y siguen jugando, lejos de los rivales, y siempre adentro de su tierra ([arraigo.ts](servidor/src/arraigo.ts)). Quien viene invitado por alguien de su facción arranca cerca de su amigo, y cualquiera puede elegir otra provincia de su tierra. Antes de fundar no se dice dónde están los demás.

En un mundo al doble de velocidad las obras, el entrenamiento, los viajes y la producción van al doble, y la protección de quien recién llega dura la mitad. No se aceleran las dos horas para entrar a una batalla, los diez días sin jugar que duermen a un pueblo ni la batalla misma.

Con más de un mundo abierto, el juego pregunta la primera vez a cuál ir y después recuerda el último en ese navegador. Se cambia desde **Mundos**, en el menú. El panel de quien administra también elige qué mundo cuenta; las visitas, los registros y las órdenes se cuentan sumando todos.

### Las temporadas

Cuando una temporada termina, el mundo queda abierto una semana real para leer el final. Después empieza otra, con el mapa vacío y en 1810 otra vez.

- **Se conserva:** la cuenta, el caudillo, los mensajes privados y un recuerdo de la partida: con qué facción, en qué puesto terminó, cuántos puntos diste y con cuántos pueblos y ciudades. Los recuerdos se ven en **Mi cuenta**.
- **Empieza de nuevo:** pueblos, tropa, recursos, marcador, tratos con las naciones, charla de Mundo y de facción. La facción se elige al llegar y queda fija con el primer pueblo.

Cada temporada vive en un Durable Object propio y la anterior queda guardada como terminó. Cuál toca sale del reloj, en [mundos.ts](servidor/src/mundos.ts): nada tiene que correr en ese momento. Antes de pasar, [temporadas.ts](servidor/src/temporadas.ts) le pregunta al mundo anterior si de verdad terminó; si las fechas no coinciden, se sigue jugando en el de antes. Los recuerdos se escriben de noche en la tabla `recuerdo`, una vez por persona y temporada, y si una noche falla se leen después del mundo viejo.

El nombre del objeto de la primera temporada (`virreinato-2`, `virreinato-doble`) y la fecha en que empezó el Mundo 1 no se cambian nunca: son los que encuentran los pueblos.

### Abrir un mundo

La lista está en [mundos.ts](servidor/src/mundos.ts). Para abrir el segundo, poné la fecha en `DOMINIOS_DOBLE`, en [wrangler.jsonc](servidor/wrangler.jsonc), y publicá: hasta ese momento el juego anuncia cuándo abre. Su temporada empieza a contar ese día, así que después no se cambia.

El calendario todavía no cambia otras reglas, y no hay alianzas.

## Tu caudillo

Al entrar por primera vez, elegí facción, nombre y apellido, uno de ocho retratos, un escudo y una habilidad. Podés escribir una historia de hasta 280 caracteres. El perfil se guarda en la cuenta y se puede modificar desde **Editar caudillo** desde el menú. La facción queda fija cuando fundás tu primer pueblo.

- **Logística** suma 100 de madera al inicio.
- **Veteranía** aumenta un 15 % la vida de tus soldados, incluido el caudillo.
- **Baqueano** acelera el desplazamiento de tus unidades un 10 %.

En cada escaramuza nueva, ambos bandos empiezan con un líder montado. Pulsá **C** o hacé clic en tu escudo sobre el jinete para seleccionarlo. Si cae, no se puede volver a reclutar en esa partida. Tu habilidad sigue activa y el personaje vuelve en la siguiente escaramuza.

La facción y la habilidad se conservan al cargar una partida. El nombre, el escudo y el retrato corresponden al perfil actual. Las partidas de la primera Alpha se pueden retomar con sus posiciones, colas y recursos, usando las facciones y reglas nuevas. Esas partidas no incorporan un caudillo a mitad del combate.

## Practicar una batalla

En el menú, **Practicar una batalla** abre una escaramuza suelta con economía propia, que no cambia nada en tu provincia. Los controles son los mismos que en las batallas del mundo. Elegí el campo de batalla y el rival de IA. Pulsá **Comenzar**.

![Escaramuza en la Llanura del Litoral](docs/partida.png)

Cuatro peones ya están recogiendo alimento, madera, oro y piedra. Con **I** encontrás al quinto. Usalo para construir un segundo cuartel en terreno libre y, cuando termine, mandalo a la granja con clic derecho.

Desde la comandancia podés entrenar peones y ordenar la movilización. La movilización mejora el ataque un 20 % y desbloquea los jinetes. En el cuartel podés poner hasta cinco soldados en cola. Los lanceros son especialmente efectivos contra los jinetes. Cuando tengas suficientes tropas, usá **G** y elegí **Asaltar**. En el minimapa, los tuyos tienen borde claro y los rivales borde oscuro.

| Acción                                                  | Control                                                                                    |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Seleccionar                                             | Clic izquierdo o arrastrar un rectángulo                                                   |
| Añadir o quitar unidades                                | Mayús y clic                                                                               |
| Elegir un tipo dentro del grupo                         | Clic en su retrato encima del panel de selección                                           |
| Seleccionar las unidades visibles del mismo tipo        | Doble clic                                                                                 |
| Guardar un grupo del 1 al 9                             | N y el número, el botón +, o mantener apretado un grupo que ya existe                      |
| Llamar a un grupo                                       | Su número o un toque. Dos seguidos llevan la cámara y Mayús lo suma a lo seleccionado      |
| Avanzar peleando                                        | F, o Avanzar, y clic en el lugar                                                           |
| Dar una orden para después                              | Mayús y clic derecho, o Mayús y clic si elegiste Avanzar. Hasta doce por grupo             |
| Cambiar la postura                                      | Botones Ataque, Defensiva, Mantener y Alto el fuego                                        |
| Cambiar la formación                                    | Botones Línea, Abierta y Cerrada                                                           |
| Mover, atacar, recoger, terminar una obra o reparar     | Clic derecho sobre el destino                                                              |
| Desplazar la cámara                                     | Llevar el mouse al borde, arrastrar con el botón central, usar el minimapa, WASD o flechas |
| Acercar y alejar                                        | Rueda del mouse, hacia donde apunta, o dos dedos                                           |
| Cambiar el tamaño de los paneles                        | − y + para ajustar, 0 para volver al 100 %                                                 |
| Caudillo, comandancia, cuartel, ejército, peón inactivo | C, H, B, G, I                                                                              |
| Acciones de la selección                                | Q, E, R, T, Y                                                                              |
| Pausa, ayuda y menú                                     | Espacio, F1 y Esc                                                                          |

Ctrl, Cmd o Alt y un número también guardan un grupo, si el navegador no usa esas teclas para cambiar de pestaña. N y el número anda en todos.

La postura dice qué hace cada soldado por su cuenta:

| Postura           | Qué hace                                                                               |
| ----------------- | -------------------------------------------------------------------------------------- |
| Ataque            | Persigue a quien vea, hasta donde sea                                                  |
| Defensiva         | Sale a pelear cerca y vuelve a su lugar si el enemigo se aleja o cae. Es la de entrada |
| Mantener posición | No se mueve y pelea con quien tenga a tiro                                             |
| Alto el fuego     | No ataca, ni aunque le peguen. Con cualquier otra postura vuelve el fuego a discreción |

Una orden directa de atacar se cumple en cualquier postura, y al terminar se quedan ahí. **Avanzar** marcha a un lugar y pelea con lo que encuentra en el camino. La marcha común no se detiene a pelear, así que también sirve para retirarse. Cuando manda la IA, el que ataca avanza peleando y el que defiende cuida su línea cerca de los muros.

Un grupo marcha en filas que miran hacia donde va: lanceros adelante, fusileros atrás, jinetes a los dos costados y cañones al fondo. Se acomodan mientras caminan y llegan juntos, al paso del más lento. Al cañón no lo espera nadie. Si un enemigo a la vista viene hacia ellos, los jinetes dejan de esperar y salen a su encuentro, para que los lanceros no queden solos adelante. Para ir rápido, mandá a los jinetes solos. Si atacan a alguien, si usás **Cargar** o si alguno tiene un enemigo a la vista a menos de 12 pasos, no hay filas y cada uno va a su propio paso: por eso retirarse no lleva más que antes. Mientras marchan, unos aros chicos muestran dónde va a quedar cada uno. Los números están en [reglas/filas.blood](reglas/filas.blood).

La formación dice cómo se paran y cómo marchan:

| Formación | Cuándo sirve                                                                                                                                   | Qué cuesta                                                   |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Línea     | Contra un poco de todo. Es la de entrada                                                                                                       | Nada: no da ni quita                                         |
| Abierta   | Contra fusiles, torres y la comandancia. Los fusileros reciben 30 % menos de daño, los jinetes 10 % y los lanceros 20 % hasta llegar al choque | Los jinetes les hacen 15 % más                               |
| Cerrada   | Contra jinetes. Los lanceros reciben 22 % menos de daño y los fusileros 15 %. Es solo para los de a pie                                        | Fusiles y torres les hacen 15 % más, y marchan 8 % más lento |

La presa natural se protege menos: el lancero del fusil y el fusilero del jinete. Así la formación suaviza quién le gana a quién, pero no lo da vuelta. Pasar de la línea a otra lleva 4 segundos, y de abierta a cerrada, 8. Mientras tanto cuenta solo la parte que ya hicieron. Cuando manda la IA, elige cada diez segundos: abierta si dos de cada cinco enemigos son fusileros, cerrada si son jinetes, y si no, línea.

El campo tiene niebla. Cada bando ve alrededor de su gente y de sus edificios, y a quien no ve no lo puede atacar:

| Quién                    | Hasta dónde ve |
| ------------------------ | -------------- |
| Jinete, caudillo y torre | 16             |
| Comandancia              | 15             |
| Lancero y fusilero       | 11             |
| Peón                     | 9              |
| Otros edificios          | 8              |
| Edificio en obra         | 4              |

El campo mide 78 por 62 y el fusil llega a 6. Los ejércitos arrancan a 23, así que al principio no se ven. Quien se aleja se pierde un punto más lejos de donde se lo encontró, para que no parpadee en el borde.

- El terreno, los recursos y la comandancia rival se conocen desde el principio. Los demás edificios quedan recordados cuando los viste una vez.
- El que defiende ve todo lo que rodea a los edificios de su pueblo. Es su ventaja: conoce dónde está parado.
- Quien persigue a alguien y lo pierde de vista va peleando hasta el último lugar donde lo vio.
- La IA juega con lo mismo que ve su bando. Si ataca y no sabe dónde están, recorre la línea enemiga, el campamento y el resto de esa mitad.
- En una batalla, si un bando pasa 45 segundos sin ver a nadie, la polvareda le muestra a los soldados de enfrente durante 6. Así dos ejércitos siempre se encuentran.
- Al terminar se levanta la niebla.

El campo también tiene lomas. En la pantalla y en el minimapa, las rayas y el contorno marcan dónde empieza lo alto:

| Qué cambia           | Cuánto                                                                                                                                 |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Vista                | 2 puntos más por cada unidad de altura, hasta 4                                                                                        |
| Fusiles y torres     | Hasta 15 % más de daño hacia abajo y hasta 15 % menos hacia arriba. Es todo con 1,2 de diferencia de altura, y en proporción con menos |
| Marcha cuesta arriba | Hasta 28 % más lenta, según la pendiente. Bajar no acelera                                                                             |

El cuerpo a cuerpo no cambia, y las lomas no tapan la vista. Cada loma tiene su gemela del otro lado del campo, a la misma distancia del otro bando, y el agua, los puentes y los campamentos son llanos. La altura depende del mapa, y el mapa, del lugar del país donde se pelea: hasta 1,5 en la Llanura del Litoral, cerca de 2 en el Paso del Salado y en las Lagunas del Sur, y 3 en las Sierras de Córdoba.

Donde la tierra lo tiene, el campo también tiene monte: en el norte, el Chaco y el Litoral, y nunca en la pampa. Son las manchas de árboles tupidos y oscuros, que también están en el minimapa. Los árboles sueltos son adorno:

| Entre los árboles  | Cuánto                                                                   |
| ------------------ | ------------------------------------------------------------------------ |
| Ver y ser visto    | Hasta 5. Quien tira o pega se delata                                     |
| Marcha a pie       | 28 % más lenta                                                           |
| Marcha a caballo   | 58 % más lenta, y los jinetes pegan 20 % menos: no hay lugar para cargar |
| Marcha con cañones | 70 % más lenta                                                           |

Los jinetes y los cañones lo rodean solos y no se meten salvo que los mandes. La máquina puede dejar fusileros emboscados. Cada monte tiene su gemelo del otro lado del campo. En los duelos y en la práctica hay solo en la Llanura del Litoral. Los números, las fuentes y las mediciones están en [docs/monte.md](docs/monte.md).

Si el pueblo atacado tiene zanja, rodea la comandancia y las casas de al lado y deja tres portones. También se ve en el minimapa:

| La zanja y el palo a pique | Cuánto                                                                                                               |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Zanja, nivel 1 a 3         | A quien ataca lo frena entre 46 y 58 % a pie, 66 y 78 % a caballo y 76 y 88 % con cañón. Desde abajo pega 20 % menos |
| Portones                   | Quien ataca pasa entre 31 y 40 % más lento, según el nivel                                                           |
| Estacas, desde el nivel 4  | Nadie las cruza. Tapan entre 35 y 53 % de los tiros de afuera. Cada tramo aguanta 500, y 60 más por nivel            |

Cada nivel se ve distinto, igual en el pueblo y en la batalla: los tres primeros ensanchan y ahondan la zanja y levantan el terraplén, en el cuarto llegan las estacas, y después son más altas y parejas, con varas y mejores portones. El panel dice qué suma el próximo nivel, y **Ver cómo queda** lo muestra en tu pueblo. La tabla está en [docs/zanja.md](docs/zanja.md).

Para abrir una brecha, elegí tropa y tocá un tramo de estacas. El cañón lo hace desde lejos y mucho más rápido que diez lanceros. En los duelos y en la práctica no hay zanja.

Las prácticas guardadas y las batallas empezadas antes de la niebla, las lomas, el monte, la zanja y las filas siguen sin ellos.

En **Esc → Tamaño de interfaz** ajustás los paneles del 70 % al 130 % sin cambiar el zoom del mapa. **Gráficos** elige entre completos, a 60 cuadros por segundo; livianos, a 30 y con menos detalle; y mínimos, a 10 en el pueblo y 20 en batalla, sin humo ni pájaros. Tras 20 segundos sin tocar nada, el pueblo baja a 10 cuadros y vuelve apenas movés el mouse o tocás la pantalla. Si el equipo no alcanza, el juego baja la nitidez y, en último caso, pasa solo a los livianos. Lo que elijas a mano se respeta. Hay música, ruidos del lugar y voces, que empiezan con el primer toque. En el menú se apagan por separado con **Música**, **Ambiente** y **Voces**, y **Volumen** regula todo junto. Todas las preferencias quedan guardadas en este navegador.

Cuando el juego cambia, un aviso muestra las **Novedades** con un video corto de cada una. Se abre solo una vez, al entrar a tu provincia, y no molesta a quien recién se registra. Después queda en el menú. Con los gráficos en mínimos, o si el equipo pide menos movimiento, los videos esperan a que los toques.

## Producción y destinos

Seleccioná la **comandancia** o el **cuartel**. Cada clic en el retrato de una unidad la añade a la cola. **Mayús + clic** añade hasta cinco si tenés recursos y población disponibles. El primer puesto está en producción. Hacé clic sobre cualquier puesto ocupado para cancelarlo y recuperar su coste.

Con el edificio seleccionado, hacé **clic derecho** en el campo o en el minimapa. La bandera y la línea indican el destino de las próximas unidades. Podés cambiarlo mientras se entrenan o quitarlo con la cruz junto al destino.

- En terreno libre, las unidades se reúnen en ese punto.
- En una granja o un recurso, los nuevos peones empiezan a recolectar.
- En una obra o un edificio propio dañado, los peones construyen o reparan.
- En una unidad o edificio rival, las nuevas unidades atacan.

El destino es independiente para cada edificio. Las unidades que ya salieron conservan sus órdenes. El guardado incluye las colas y sus destinos.

## Cuenta y partida en la nube

En [caudillos.xyz](https://caudillos.xyz) elegí **Crear cuenta** o iniciá sesión. Usá un nombre de 3 a 20 caracteres y una contraseña de 8 a 128 caracteres, y un correo: te llega un código para confirmar que es tuyo. Con Google no hace falta el código.

Cada correo sirve para una sola cuenta, y los temporales no se aceptan. Las cuentas que ya existían sin correo tienen una semana para agregarlo desde que el juego se los pide. Después quedan suspendidas, sin perder nada, hasta que lo agregan.

Guardá el código de recuperación en un gestor de contraseñas. Se muestra una sola vez. Si te olvidás la contraseña, elegí **Olvidé mi contraseña** e ingresá el nombre y el código. Al recuperar el acceso se cierran las sesiones anteriores y recibís un código nuevo.

Desde tu perfil, usá **Guardar en la nube** antes de cerrar sesión. Para continuar en otro dispositivo, iniciá sesión y elegí **Cargar partida**. Cada cuenta tiene una partida en la nube y el guardado es manual. El menú de pausa permite guardar otra copia local en este navegador para el usuario actual. Al eliminar la cuenta se borra también la partida en la nube.

## Facciones y mapas

Los referentes, las especialidades y las ventajas se usan para diferenciar estilos de juego. Las unidades y los edificios de facción comparten las funciones de su tipo base.

| Facción                | Referente            | Ventaja                                                                                        |
| ---------------------- | -------------------- | ---------------------------------------------------------------------------------------------- |
| Federales bonaerenses  | Juan Manuel de Rosas | Producción de alimentos +50 %                                                                  |
| Federales del Litoral  | Estanislao López     | Velocidad +15 %, madera +20 %, resistencia de comandancia, casas, cuarteles y mangrullos +35 % |
| Federales del Interior | Facundo Quiroga      | Cada lancero cuesta 20 alimentos menos y la extracción de oro aumenta un 20 %                  |
| Unitarios porteños     | Juan Lavalle         | Ataque de caballería +35 %                                                                     |
| Liga del Interior      | José María Paz       | Ataque de fusileros +35 %                                                                      |

**Paso del Salado** tiene dos puentes. **Llanura del Litoral** deja espacio para rodear al rival. **Sierras de Córdoba** concentra el combate en dos desfiladeros. **Lagunas del Sur** ofrece oro en un corredor central.

La práctica tiene partidas 1 contra 1 frente a la IA o contra otra persona. Hay cuatro tipos de unidad, cinco tipos de edificio y un máximo de 60 habitantes por bando. El mapa es visible desde el comienzo. La física modela aceleración, separación de unidades e impactos de proyectiles. Los escombros son visuales. Los montes de donde se saca madera llevan troncos apilados y los árboles sueltos son decorativos.

## Jugar contra otra persona

En la pantalla de preparación elegí el mapa, tocá **Jugar contra otra persona** y después **Crear sala**. Pasale el enlace o el código de cinco letras a tu rival, que necesita su propia cuenta y su caudillo. La partida empieza sola cuando entra.

- No hay pausa ni cambio de velocidad, y abrir el menú no detiene la partida. Los duelos no se guardan.
- Si se corta la conexión o recargás la página, volvés a la misma partida. Cada jugador tiene 90 segundos de ausencia en total. Si se terminan, gana el otro.
- Si los dos eligieron la misma facción, cada uno ve a su rival de otro color.

## Métricas y panel dev

- **Panel dev** (F2, o el menú para quien administra): cuadros por segundo, tirones, costo del procesador y de la placa, resolución, memoria, red, sala y equipo, con un botón que copia el informe. Solo mide la placa mientras está abierto.
- **[Panel](https://panel.caudillos.xyz)** (iniciá sesión en el juego con una cuenta del equipo). Cada rol ve las secciones que le corresponden.
  - **Denuncias y mensajes al equipo**. Moderación puede leer los recados y resolver denuncias. Para silenciar a alguien necesita una denuncia pendiente y un motivo. Puede elegir uno o siete días.
  - **Equipo y actividad**. El propietario asigna administradores. Ambos pueden asignar moderación. El historial se filtra por fecha, persona y acción.
  - **Ahora**: quiénes están en línea, dónde y desde cuándo, con la curva de las últimas 24 horas y el pico del día. En línea es haber dado señales en los últimos 3 minutos.
  - **Cómo viene**: activos, nuevos, tiempo de juego y regreso al día siguiente, a los 3 y a los 7 días.
  - **Nuevos**: hasta qué paso llegan los que se registran y dónde se pierden más.
  - **Jugadores**: los más activos por período, los que dejaron de venir y la ficha de cada uno, con lo que construyó.
  - **País**: pueblos en el mapa, facciones, batallas y quién las gana, producción y gasto, obras, órdenes y charla.
  - **Links** y **Cómo anda**: de dónde llegan, errores, respuesta del servidor, fluidez y nivel de gráficos.
- **Links con origen**: `caudillos.xyz/?de=x-video` cuenta cuántos llegaron, cuántos se registraron y cuántos siguen jugando a la semana. El nombre lleva minúsculas, números y guiones, y no hay que crearlo antes. El navegador lo recuerda 30 días y vale el último link.

Estos números quedan en la base del juego, sin cookies nuevas. Aparte, Cloudflare Web Analytics cuenta las visitas a la página, también sin cookies; se activa y se mira en el panel de Cloudflare. Las visitas están atadas a la cuenta y se borran con ella. Las muestras de rendimiento, los errores y la cuenta de conectados cada 5 minutos no dicen de quién son y se guardan 90 días. La pantalla en la que está cada uno vive solo en la memoria del mundo. El día se cuenta en hora argentina.

Las cuentas apartadas y las antiguas cuentas de `staff` quedan fuera de las estadísticas. Dar un rol no cambia esa selección. Cada comparación espera a que el período anterior se haya contado entero. El panel pregunta quién está en línea cada 20 segundos y el resto cada 5 minutos, y nada mientras está escondido. Los nombres de los bienes, las obras y las órdenes están en [admin/src/nombres.js](admin/src/nombres.js); el contorno del mapa se rehace con `node admin/tools/pais.mjs`.

El propietario y los administradores pueden escribir `@todos` o `@all` en Mundo, su facción y sus grupos. El permiso histórico de anuncios se conserva por separado y por sí solo no da acceso al panel.

[Roles, permisos, auditoría y publicación del panel](docs/panel.md).

## Desarrollo

¿Querés aportar? Empezá por [CONTRIBUTING.md](CONTRIBUTING.md): cómo levantar el juego, hacer un edificio o una animación, y mandarlo.

El repositorio tiene cuatro partes, con una sola instalación:

| Carpeta              | Qué hay                                                                                             |
| -------------------- | --------------------------------------------------------------------------------------------------- |
| [reglas](reglas)     | Todas las reglas, en Blood. Compilan a `reglas/engine.wasm`, que usan igual el juego y el servidor. |
| [juego](juego)       | Lo que descargan los jugadores: interfaz, dibujo, sonido y arte.                                    |
| [admin](admin)       | Aplicación independiente de panel.caudillos.xyz para administración y moderación.                   |
| [servidor](servidor) | Cuentas, mundo, batallas, charla y métricas en Cloudflare Workers, con D1 y Durable Objects.        |

Se ha probado con [Bun 1.3](https://bun.sh), Node.js 22 y [Blood 0.0.23](https://github.com/anomalyco/blood). El módulo WebAssembly está en el repositorio, así que solo necesitás Blood para modificar las reglas.

```sh
bun install
bun run build     # panel, juego y servidor
bun run build:game  # solo el juego y su servidor
bun run build:panel # solo el panel
bun run test      # necesita el build anterior
bun run local 8   # el juego entero acá, con un pueblo de prueba al nivel 8
```

Para regenerar el módulo, instalá Blood y agregá su directorio bin a PATH. La versión está fijada en `reglas/package.blood`. La compilación se ha probado en Linux x86-64 con Clang 18 y wasm-ld 18.

```sh
bun run reglas
```

`bun run package` actualiza además `Dominios.html` en la raíz. Al abrir ese archivo directamente se ofrece un enlace al sitio. La aplicación requiere una sesión válida para obtener el motor de Blood.

**Para publicar:** `servidor/` se despliega en el Worker `caudillos`, que atiende caudillos.xyz y guarda el mundo. Los secretos están en [ataschz/me](https://github.com/ataschz/me), así que el despliegue sale de ahí y toma lo último de `main` de este repositorio:

```sh
gh workflow run caudillos.yml -R ataschz/me
```

**Los códigos por correo** salen de `cuentas@caudillos.xyz` con [Cloudflare Email Sending](https://developers.cloudflare.com/email-service/). El dominio se habilita una sola vez, antes de publicar: `bunx wrangler email sending enable caudillos.xyz`. Sin eso nadie puede crear una cuenta con contraseña. Los dominios temporales están en [vedados.ts](servidor/src/vedados.ts); para sumar uno sin publicar, ponelo en el secreto `DOMINIOS_CORREO_VEDADOS`, separados por comas.

**Para anunciar una novedad:** agregá la actualización al principio de `UPDATES` en [juego/src/novedades.js](juego/src/novedades.js), con la fecha como `id`, y dejá los videos y sus imágenes en [juego/public/caudillos/novedades](juego/public/caudillos/novedades). Cada video va en mp4 H.264 de 960×540, sin sonido, de 4 a 8 segundos y hasta 900 KB; la imagen, en JPEG de hasta 60 KB. Una prueba lo comprueba. El sitio no sirve archivos por partes, algo que Safari exige para los videos, así que el juego los baja enteros y los reproduce desde la memoria.

**Para poner un aviso en la tarjeta de abajo a la derecha:** agregá una entrada al principio de `NOTICES` en [juego/src/tarjeta.js](juego/src/tarjeta.js), con un `id` que no se haya usado, un título, un texto corto y, si hace falta, una acción: `href` abre un enlace en otra pestaña y `open: "novedades"` abre las Novedades. Cada uno lo ve hasta que lo cierra, y uno nuevo aparece aunque antes se hayan cerrado otros.

### El mundo de prueba

Un país aparte, con reloj propio y caudillos simulados, para medir un cambio antes de publicarlo: [docs/mundo-de-prueba.md](docs/mundo-de-prueba.md).

### La portada

Quien entra a caudillos.xyz sin una sesión abierta ve la portada, que cuenta de qué se trata. Con la sesión abierta ve el juego. Está en [juego/portada](juego/portada): HTML y CSS, sin el motor ni los dibujos del juego, y se lee también sin JavaScript.

| Dirección    | Qué muestra                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`          | El juego a quien tiene la sesión abierta en ese navegador (cookie `caudillos-juega`) o trae una invitación (`?sala=`). A los demás, la portada |
| `/login`     | El ingreso. Con `#cuenta` abre directo **Crear cuenta**, y con la sesión abierta pasa solo a `/`. `/jugar`, la dirección de antes, lleva acá   |
| `/portada`   | Siempre la portada, para verla con la sesión abierta                                                                                           |
| `/novedades` | Todos los cambios, por fecha                                                                                                                   |

Elige el servidor, en [worker.ts](servidor/src/worker.ts), así que quien juega no ve pasar la portada. Un `?de=` se cuenta una sola vez: lo cuenta la página a la que llega.

- **Novedades:** salen de [juego/src/novedades.js](juego/src/novedades.js), la misma lista que muestra el juego. Lo anterior a esa lista está en [juego/portada/historia.js](juego/portada/historia.js).
- **Lo que todavía no salió** se escribe en la portada entre `<!--si nombre-->` y `<!--fin-->`, y se prende en `LIVE`, en [juego/portada/vite.config.js](juego/portada/vite.config.js).
- **Capturas:** [juego/tools/capturas.mjs](juego/tools/capturas.mjs) las saca de una copia local del juego, con jugadores inventados. Necesita ffmpeg, Chromium y puppeteer-core.

```sh
bun run build
PUPPETEER=<carpeta con puppeteer-core> CHROME=<chromium> node juego/tools/capturas.mjs campo mapa
```

Todas las noches el mundo deja una copia en la tabla `backup` de la base, y se guardan las últimas siete.

**Discord:** [discord/plan.js](discord/plan.js) dice qué canales, roles, textos y filtros tiene el servidor, y [discord/armar.js](discord/armar.js) agrega lo que falte. Lee el token del bot de la variable `DISCORD_BOT_TOKEN`, se puede repetir y nunca borra nada.

```sh
node discord/armar.js             # muestra los cambios sin hacerlos
node discord/armar.js --aplicar
node discord/foro.js                       # quién espera respuesta en #ideas y #errores
node discord/foro.js responder HILO texto.md  # contesta en ese hilo
node discord/foro.js contestar MENSAJE texto.md  # contesta un mensaje de #general
node discord/foro.js marcar HILO Hecha     # le pone la etiqueta de cómo va
node discord/ensayo.js                     # prueba modelos con la cartilla y la guía, sin tocar Discord
node discord/ensayo.js paginas "¿cómo fundo?"  # qué páginas leería el bot, sin preguntarle a nadie
```

**Respuestas en Discord.** Caudillos · Comunidad responde a los jugadores con la cuenta de caudi-bot. El [Worker del mismo nombre](discord/bot/worker.js) quedó sin cron. Aunque se publique con `CAUDI_PRENDIDO=si`, no lee Discord, no consulta Workers AI ni envía respuestas pendientes o avisos de preguntas a #moderación. Se conserva el Durable Object `Memoria` con sus datos.

Los avisos de «Mandar al equipo» a #moderación y las publicaciones en #novedades funcionan por separado. Las dudas se contestan con la [Cartilla](docs/cartilla.md): para cada pregunta se eligen unas pocas páginas públicas. De [guia.md](discord/bot/guia.md) se usa solo lo que la cartilla no cuenta. Está en [docs/bot-cartilla.md](docs/bot-cartilla.md).

## Cómo está hecho

- Todas las reglas están en Blood y corren en WebAssembly a 20 pasos por segundo, sobre memoria compartida con el navegador:
  - [reglas/game.blood](reglas/game.blood): economía, construcción, producción, movimiento, colisiones, combate y el paso completo de la partida.
  - [reglas/terrain.blood](reglas/terrain.blood): ríos, sierras y lagunas, terreno transitable, dónde se puede construir y la preparación de cada mapa.
  - [reglas/routes.blood](reglas/routes.blood): rutas con campos de distancia que comparte todo un grupo. Cada campo se calcula solo hasta donde alguien lo necesita, y hay lugar para uno por soldado: 41 KB cada uno, 2,3 MB en una batalla de 54.
  - [reglas/rival.blood](reglas/rival.blood): decisiones del rival y órdenes en formación.
  - [reglas/filas.blood](reglas/filas.blood): cómo marcha un grupo: qué lugar le toca a cada uno, hacia dónde mira y a qué paso va.
  - [reglas/orders.blood](reglas/orders.blood): comprueba que cada orden sea legítima antes de aplicarla. Es la única entrada para las órdenes de una persona.
  - [reglas/mundo.blood](reglas/mundo.blood): reglas del mundo (costos, tiempos, marchas, ciudades) y el cálculo de las batallas sin nadie presente. Las usan igual el servidor y el navegador.
  - [reglas/poblacion.blood](reglas/poblacion.blood): la gente de un pueblo por edad y sexo, los peones, los conchabados y la tropa: cuántos entran, quién trabaja, qué comen, qué cobran y quién se va o muere si no alcanza. Avanza de a una hora del mundo, así que da lo mismo cuántas veces se mire.
  - [reglas/establo.blood](reglas/establo.blood): las yeguas, los caballos y las mulas de un pueblo: cuánto crían, cuánto pasto hay, qué comen y cuántos se pierden si no alcanza. Se cuentan junto con la gente. Quien saca o trae animales lo hace por [servidor/src/establo.ts](servidor/src/establo.ts), y la ventana está en [juego/src/establo.js](juego/src/establo.js).
  - [reglas/lugares.js](reglas/lugares.js): la lista de los lugares del pueblo, una sola para el servidor, el juego y el panel. Ahí se suma un edificio nuevo.
  - [reglas/tierras.js](reglas/tierras.js): en qué provincias arranca cada facción y cuándo un invitado funda al lado de su amigo.
  - [reglas/caminos.blood](reglas/caminos.blood): caminos, postas, vados y pasos, cuánto cuesta cada terreno, el mejor camino entre dos lugares y los números de la niebla, los mangrullos, los chasquis y los puestos. La traza sale de [juego/tools/caminos.mjs](juego/tools/caminos.mjs).
  - [reglas/pueblos.blood](reglas/pueblos.blood): las naciones originarias, su territorio, por dónde se mueve cada toldería según la fecha, quién es aliado de quién y lo que cambia cada trato.
  - [reglas/iglesia.blood](reglas/iglesia.blood): dónde está cada misión, qué mejora o empeora el trato y qué da una capilla.
  - [reglas/respeto.blood](reglas/respeto.blood): cuánto respeto da o quita cada cosa, cuánto se puede ganar por día, qué batalla cuenta como pareja y cuántos siguen al caudillo.
  - [reglas/auxiliares.blood](reglas/auxiliares.blood): qué naciones mandan jinetes, con cuántos caídos se vuelven, cómo dejan la batalla y cuánto le pesan los muertos a su nación.
  - [reglas/milicia.blood](reglas/milicia.blood): cuántas lanzas entran en la herrería, qué cuestan, quién sale a defender, cuánto pelea un vecino y cuántos de los que caen mueren.
  - [reglas/generos.blood](reglas/generos.blood) y [reglas/metropolis.blood](reglas/metropolis.blood): qué hace cada tierra, qué se gasta, cuánto suben las armas lejos de un puerto, y qué compra, vende y ayuda cada metrópoli en cada época.
  - [reglas/herreria.blood](reglas/herreria.blood): qué mejora la herrería, cuánto cuesta y tarda cada nivel, y por qué el equipo no cambia quién le gana a quién.
  - [reglas/artilleria.blood](reglas/artilleria.blood): el cañón en la batalla, a quién apunta, cuánto rompe, cómo ataca con él la IA, qué cuesta, cuánta gente lo sirve y cuántos se queda el que gana.
  - [reglas/ciudades.blood](reglas/ciudades.blood): qué les pasa a las ciudades históricas, cuánto dura, cuánta tropa falta y cuánto hace falta para cortarlo.
  - [reglas/comercio.blood](reglas/comercio.blood): qué vende y qué compra cada ciudad, cómo sube y baja la reputación, a cuánto cambian y qué cuesta y rinde una casa de comercio.
  - [reglas/country.blood](reglas/country.blood): la tabla del mapa, generada por [juego/tools/mapa.mjs](juego/tools/mapa.mjs) a partir de Natural Earth.
  - [reglas/batalla.blood](reglas/batalla.blood): despliegue de los ejércitos y la IA que manda a la tropa del ausente.
  - [reglas/niebla.blood](reglas/niebla.blood): qué ve cada bando en una batalla y cómo busca la IA a quien no ve.
  - [reglas/lomas.blood](reglas/lomas.blood): dónde están las lomas de cada campo y qué cambia con la altura.
  - [reglas/monte.blood](reglas/monte.blood): dónde hay monte, a quién esconde, cuánto frena a cada uno y dónde espera emboscada la defensa.
  - [reglas/vetas.blood](reglas/vetas.blood): los lugares ricos del mapa, dónde aparece cada uno, cuánto tienen, cuánta gente los trabaja y cuánto tardan en volver a crecer.
  - [reglas/zanja.blood](reglas/zanja.blood): por dónde pasa la zanja, a quién frena, cuánto aguantan las estacas, por dónde entra la IA que ataca y dónde espera la que defiende.
- El mundo vive en un Durable Object, [mundo.ts](servidor/src/mundo.ts), que sólo se despierta cuando pasa algo. Cada batalla dirigida corre en [otro](servidor/src/batalla.ts), que ejecuta el mismo motor y decide el resultado.
- El servidor solo manda lo que cada uno sabe: [niebla.ts](servidor/src/niebla.ts) guarda los recuerdos con fecha, [camino.ts](servidor/src/camino.ts) las rutas y [peaje.ts](servidor/src/peaje.ts) lo que pide cada puesto.
- [poblacion.ts](servidor/src/poblacion.ts) les pone nombre a los números de la población para el servidor. [juego/src/poblacion.js](juego/src/poblacion.js) hace las mismas cuentas en el navegador, para avisar qué va a pasar antes de reclutar o conchabar, y dibuja esos paneles. Desde qué edad se puede llamar a alguien a la guerra lo dice solo [mundos.ts](servidor/src/mundos.ts).
- [pueblos.ts](servidor/src/pueblos.ts) lleva el trato de cada jugador con cada nación y los malones. Los textos están en [juego/src/naciones.js](juego/src/naciones.js) y las pantallas en [juego/src/pueblos.js](juego/src/pueblos.js), y lo que se dibuja en el mapa en [juego/src/territorios.js](juego/src/territorios.js). Las tolderías no gastan alarmas: su lugar se calcula con el reloj.
- [iglesia.ts](servidor/src/iglesia.ts) ubica las misiones y lleva el trato y las capillas. Los textos están en [juego/src/misiones.js](juego/src/misiones.js), las pantallas y el dibujo del mapa en [juego/src/iglesia.js](juego/src/iglesia.js). Los dibujos los arma `node tools/iglesia.mjs` con figuras que ya estaban.
- [miradas.ts](servidor/src/miradas.ts) guarda quién puede visitar a cada uno y cuándo se mandó por última vez a cada caudillo. Lo que vieron los chasquis se anota en su viaje, y el navegador no recibe nada hasta que vuelven. Las pantallas están en [juego/src/miradas.js](juego/src/miradas.js).
- [respeto.ts](servidor/src/respeto.ts) lleva el respeto de cada caudillo y su partida. La gente de la partida ya está contada en la tropa del pueblo donde para, y ahí solo se anota cuántos son, de dónde salieron y dónde están. Las pantallas están en [juego/src/respeto.js](juego/src/respeto.js).
- [auxiliares.ts](servidor/src/auxiliares.ts) anota los jinetes que mandó una nación. Nunca están en la tropa del pueblo ni de la marcha: van aparte, y así no pueden terminar siendo soldados de nadie. Las pantallas están en [juego/src/auxiliares.js](juego/src/auxiliares.js).
- [herreria.ts](servidor/src/herreria.ts) guarda las lanzas de cada pueblo y cuenta quién salió y quién cayó. La ventana está en [juego/src/herreria.js](juego/src/herreria.js), hecha de secciones: cada cosa nueva que se forje es otra sección, con su propia tabla.
- [generos.ts](servidor/src/generos.ts), [lonja.ts](servidor/src/lonja.ts), [favor.ts](servidor/src/favor.ts) y [regiones.ts](servidor/src/regiones.ts): los géneros de un pueblo, el comercio con las metrópolis, a quién favorecen y qué puerto y qué ciudad le quedan cerca ([docs/generos-interfaz.md](docs/generos-interfaz.md)).
- [registro.ts](servidor/src/registro.ts) anota lo que cada uno puso en marcha y cuándo terminó, y [juego/src/enmarcha.js](juego/src/enmarcha.js) lo muestra junto con las colas de todos los pueblos. Ninguna regla lo lee. Está explicado en [docs/registro.md](docs/registro.md).
- [mejoras.ts](servidor/src/mejoras.ts) guarda lo que mejoró cada pueblo. Cada marcha se lleva anotado con qué salió, y cada batalla, con qué pelea cada lado. La ventana está en [juego/src/mejoras.js](juego/src/mejoras.js).
- [artilleria.ts](servidor/src/artilleria.ts) cuenta los cañones de un ejército, que van en quinto lugar después de las carretas, y dice qué fue de ellos después de una batalla. Las ventanas están en [juego/src/artilleria.js](juego/src/artilleria.js). La figura la arma `node tools/canon.mjs` y el estampido `node tools/canonazo.mjs`, los dos desde `juego/`.
- [ciudades.ts](servidor/src/ciudades.ts) sortea lo que les pasa a las ciudades y anota quién ayudó a cada una. Los textos están en [juego/src/crisis.js](juego/src/crisis.js), y la ficha, los partes y la marca del mapa en [juego/src/ciudades.js](juego/src/ciudades.js).
- [comercio.ts](servidor/src/comercio.ts) lleva la reputación en cada ciudad, las casas de comercio y los impuestos. Lo guardado en una casa se calcula recién cuando alguien lo mira. Los textos están en [juego/src/trato.js](juego/src/trato.js) y las pantallas en [juego/src/comercio.js](juego/src/comercio.js).
- [vigia.ts](servidor/src/vigia.ts) anota cuándo una cuenta parece manejada por un programa, y [juicio.ts](servidor/src/juicio.ts) hace la cuenta. No rechaza ni demora ninguna orden, y no guarda direcciones, textos ni lugares del mapa. Si está bastante seguro, le manda una alerta al jugador. [sanciones.ts](servidor/src/sanciones.ts) guarda esas alertas, las respuestas y las suspensiones, que siempre pone y levanta una persona del equipo desde el panel. Sin sus claves en el servidor no hace nada. [lazos.ts](servidor/src/lazos.ts) le avisa al equipo, y solo al equipo, cuando dos cuentas que comparten equipo o red tienen un pacto o un tributo. Cómo se dio cada orden lo dice [juego/src/senal.js](juego/src/senal.js). [juego/tools/bot.mjs](juego/tools/bot.mjs) juega solo en una copia local para probarlo; necesita Chromium y playwright-core.
- [juego/src/mundo.js](juego/src/mundo.js) es la interfaz del mundo y [juego/src/mapa.js](juego/src/mapa.js) dibuja el mapa: el relieve lo pone [juego/src/terreno.js](juego/src/terreno.js) y los nombres, [juego/src/rotulos.js](juego/src/rotulos.js). De qué datos sale el relieve, sus licencias y cómo volver a pintarlo está en [docs/mapa.md](docs/mapa.md).
- [juego/src/vista.js](juego/src/vista.js) dice qué cambiaría en el dibujo con un nivel más de una obra. Con eso el botón **Ver cómo queda** aparece solo si hay algo para ver, y arma el pueblo con esa obra hecha. No sale ningún pedido al servidor y el estado guardado no se toca. La función `raise` de `mundo.js` guarda el pueblo de verdad y lo repone al volver.
- [juego/src/plano.js](juego/src/plano.js) tiene el trazado de cada etapa y [juego/src/vida.js](juego/src/vida.js) mueve a vecinos, animales, carretas y cuadrillas. [juego/src/barrio.js](juego/src/barrio.js) traza el barrio que crece con la población. Es sólo ambientación y no toca las reglas. [juego/src/sonido.js](juego/src/sonido.js) mezcla música, ambiente y voces según lo que está en pantalla. Las imágenes y los sonidos de los pueblos están en [juego/public/caudillos](juego/public/caudillos) y se bajan recién cuando hacen falta.
- En un duelo, los dos navegadores ejecutan el mismo motor con las mismas órdenes en los mismos turnos de 100 ms. [juego/src/duel.js](juego/src/duel.js) recibe los turnos. La sala es un Durable Object de Cloudflare que [ordena, guarda y reenvía las órdenes](servidor/src/sala.ts), y cada cinco segundos compara las huellas de ambos motores.
- La niebla de una batalla es de pantalla. Los dos navegadores tienen la batalla entera, porque ejecutan el mismo motor, así que un cliente modificado podría mostrarla. Las reglas, en cambio, no se saltean: una orden sobre alguien que tu bando no ve se rechaza en los dos lados. [juego/src/bruma.js](juego/src/bruma.js) la calcula cinco veces por segundo y la dibuja.
- La altura del campo la dice el motor. [juego/src/lomas.js](juego/src/lomas.js) la copia una vez en una textura, y con ella se levantan el suelo, la tropa, los edificios y los disparos.
- Dónde hay monte también lo dice el motor. [juego/src/monte.js](juego/src/monte.js) planta los árboles, aclara los que taparían a alguien que ves y los pone en el minimapa. A quien no ves, los árboles no lo delatan.
- Por dónde pasa la zanja en una batalla lo dice el motor. [juego/src/zanja.js](juego/src/zanja.js) la dibuja ahí, y en el pueblo traza otra más grande, con portones donde la cruza una calle. Cómo se ve cada nivel está en su tabla `LOOKS`, para los dos lados. La tierra cavada, con su hondura, la dibuja [juego/src/zanja-luz.js](juego/src/zanja-luz.js).
- La interfaz es JavaScript. [juego/src/game.js](juego/src/game.js) guarda los nombres y conecta la memoria del motor. [juego/src/main.js](juego/src/main.js) maneja los paneles, el guardado y las órdenes. [juego/src/shore.js](juego/src/shore.js) repite la forma de la orilla solo para dibujar los mapas antes de cargar el motor, y una prueba comprueba que coincida.
- [juego/src/grupos.js](juego/src/grupos.js) guarda los grupos, que no salen del navegador. Las posturas están en `quarry`, en game.blood; las formaciones, con todos sus números, en [reglas/formaciones.blood](reglas/formaciones.blood), y qué órdenes puede mandar un navegador, en [servidor/src/motor.ts](servidor/src/motor.ts).
- [juego/src/orders.js](juego/src/orders.js) presenta las colas y los destinos. [juego/src/icons.js](juego/src/icons.js) tiñe retratos e íconos con el color de cada facción.
- [juego/src/world.js](juego/src/world.js) dibuja el campo con WebGL 2 y sin bibliotecas: un plano para el terreno y una sola llamada para todos los sprites. [juego/src/terrain.js](juego/src/terrain.js) genera el suelo, los caminos, el agua y la vegetación de cada mapa.
- [juego/src/figuras.js](juego/src/figuras.js) dibuja a la gente y los animales como modelos con esqueleto, a los cuadros que dé la pantalla. El acuerdo entre modelos y dibujo está en [docs/figuras.md](docs/figuras.md).
- [juego/art/blender](juego/art/blender) contiene los modelos y las escenas de Blender 4.5 con los que se renderizaron tropas, edificios, íconos y portada. [juego/tools/atlas.mjs](juego/tools/atlas.mjs), [juego/tools/iconos.mjs](juego/tools/iconos.mjs) y [juego/tools/suelo.mjs](juego/tools/suelo.mjs) los empaquetan. Las texturas y plantas de base son de Poly Haven (CC0). El relieve, los ríos y el monte del mapa salen de Copernicus DEM, ESA WorldCover, Ecoregions2017, HydroSHEDS y Natural Earth; los créditos completos están en [caudillos.xyz/mapa](https://caudillos.xyz/mapa).
- Los retratos parten de ilustraciones creadas con un generador de imágenes, conservadas con sus [instrucciones](juego/art/prompts.txt), y [juego/tools/lito.mjs](juego/tools/lito.mjs) los convierte en litografías. Los efectos de selección, construcción y combate se produjeron con Sound.
- [juego/src/papel.css](juego/src/papel.css) viste la interfaz con papel, cuero y lacre encima de lo que ordena [juego/src/style.css](juego/src/style.css). Las texturas salen de `node tools/hud.mjs`, desde `juego/`: son ruido con una semilla fija, sin fotos ni material de otros.
- [juego/art/sonido](juego/art/sonido) contiene la música, compuesta como código, y las recetas de voces y ruidos. [juego/tools/sonido.mjs](juego/tools/sonido.mjs) los empaqueta. Las grabaciones y sus autores están en los avisos de terceros.
- [servidor/src/marcador.ts](servidor/src/marcador.ts) cuenta los puntos de la temporada y [juego/src/marcador.js](juego/src/marcador.js) los muestra. [reglas/epoca.blood](reglas/epoca.blood) dice qué cambia cada capítulo, [servidor/src/restaurador.ts](servidor/src/restaurador.ts) lleva la Coalición y [juego/src/epoca.js](juego/src/epoca.js) pone todo eso en palabras.
- [juego/src/cronica.js](juego/src/cronica.js) decide cuándo se abre el libro de la historia y [juego/src/historia.js](juego/src/historia.js) lo dibuja. Los textos están en [juego/src/capitulos.js](juego/src/capitulos.js), [juego/tools/laminas.mjs](juego/tools/laminas.mjs) prepara las láminas y [juego/tools/narrar.mjs](juego/tools/narrar.mjs) pide la voz.
- [juego/tests/game.test.js](juego/tests/game.test.js) ejecuta el módulo real, incluidas partidas completas que terminan en victoria y derrota en los cuatro mapas.
- [juego/tests/mundo.test.js](juego/tests/mundo.test.js) comprueba el mapa, los costos y las batallas del mundo.
- [juego/tests/plano.test.js](juego/tests/plano.test.js) comprueba que el plano coincida con Blood y que nadie camine sobre el agua, y [juego/tests/barrio.test.js](juego/tests/barrio.test.js), que el barrio crezca sin mover ninguna casa ni pisar edificios, calles o agua.
- [Avisos de terceros](THIRD_PARTY_NOTICES.txt).

## Licencia

- **Código:** [AGPL-3.0](LICENSE). Podés usarlo, estudiarlo y modificarlo. Si abrís al público un servidor con tu versión, tenés que ofrecer su código a quienes lo usan.
- **Arte, textos, nombre y logo:** reservados. [Qué se puede hacer con ellos](LICENSE-ARTE.md).
- **Lo de terceros:** conserva su licencia, en [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt).
