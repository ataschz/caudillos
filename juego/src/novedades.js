// What changed in the game, told inside the game, with a short clip of it.
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide";

const AT = "caudillos/novedades/",
  GUIDE = "https://github.com/ataschz/caudillos/blob/main/CONTRIBUTING.md";
/** Newest first. The id is the date; a second one the same day ends in -2.
 * Clips: H.264 mp4 without sound, 960×540, 4 to 8 s, under 900 KB, and the
 * poster is one of its frames. A poster alone is a picture. `alt` says what is
 * seen in it. With `letter` it is a letter to somebody, on a single page, and
 * nobody misses it even if there is something newer. `more` are the pages of the
 * Cartilla that explain it, each one with what the link says. */
export const UPDATES = [
  {
    id: "2027-01-02-5",
    title: "Un pueblo de los de antes para cada uno",
    items: [
      {
        title: "Quién tiene que elegir",
        text: "Cuando fundar costaba una carreta, algunos levantaron varios pueblos. Hoy cuesta mucho más. Para emparejar, cada uno se queda con uno solo de esos. Los que se fundaron con una expedición y las ciudades no cuentan. Si te toca, el juego te los muestra lado a lado y tenés cinco días para elegir. Si no elegís, queda el de más niveles.",
      },
      {
        title: "Casi todo se muda",
        text: "Toda la tropa, los animales y tu caudillo van al pueblo que queda. Los recursos, hasta el doble de lo que guarda el galpón, y los vecinos, hasta llenar las casas. Las obras hechas se pierden. En el lugar queda una ruina que nadie puede saquear, y cualquiera puede volver a fundar ahí.",
      },
    ],
  },
  {
    id: "2027-01-02-4",
    title: "Cada facción, en su tierra",
    items: [
      {
        title: "Dónde se arranca",
        text: "El primer pueblo ahora se funda en la tierra de tu facción. Si se llena, se abren las provincias de al lado. A los Unitarios porteños se les ofrece primero la Banda Oriental, porque en Buenos Aires queda poco lugar. Los pueblos que ya están no se mueven, y las expediciones siguen yendo a cualquier lugar. La idea salió del Discord.",
      },
      {
        title: "Si te invitó un amigo",
        text: "Podés fundar cerca si elegís su misma facción. Si elegís otra, arrancás en la tierra de la tuya.",
      },
    ],
  },
  {
    id: "2027-01-02-3",
    title: "Una cuenta por persona",
    items: [
      {
        title: "La regla, por escrito",
        text: "Cada persona juega con una sola cuenta. En una casa, una escuela o un trabajo pueden jugar todos, cada uno con la suya: compartir la computadora o internet no es una falta. Lo preguntaron varios jugadores en el Discord.",
      },
      {
        title: "Si tenés más de una",
        text: "Elegí con cuál seguir. La otra la podés borrar entrando con ella, en Mi cuenta. Y si ves algo raro, contánoslo con la lamparita de la charla: le llega solo al equipo.",
      },
    ],
  },
  {
    id: "2027-01-02-2",
    title: "Si quien ataca se va, tu tropa vuelve",
    items: [
      {
        title: "Nadie se pierde en una batalla que se corta",
        text: "Arreglamos una falla que podía dejar a un pueblo, una ciudad o un puesto sin los soldados y cañones que habían salido a defender, y sin ningún parte. Ahora, si quien ataca ya no está, todos vuelven a su puesto y te llega un parte que lo cuenta. Lo avisaron jugadores en el Discord.",
      },
    ],
  },
  {
    id: "2027-01-02",
    title: "Un correo por cuenta",
    items: [
      {
        title: "Agregá el tuyo esta semana",
        text: "Desde ahora cada cuenta necesita un correo, y cada correo sirve para una sola. Así todos jugamos con la misma cantidad de cuentas. Si todavía no tenés uno, el juego te lo pide al entrar y tenés una semana. Con Google es un toque; si no, te mandamos un código.",
      },
      {
        title: "Si se pasa la semana",
        text: "La cuenta queda suspendida hasta que agregues el correo. No se borra nada: tu caudillo y tus pueblos siguen ahí. Los correos temporales no sirven. No lo ven los demás jugadores y podés cambiarlo en Mi cuenta.",
      },
    ],
  },
  {
    id: "2027-01-01-3",
    title: "Si te quedás sin conexión",
    items: [
      {
        title: "Un aviso mientras jugás",
        text: "Si se corta internet, una franja roja te lo dice hasta que vuelve, con la hora de lo último que llegó. Y si el que no contesta es el juego, también te avisa.",
      },
      {
        title: "Una página propia sin señal",
        text: "Si abrís el juego sin conexión, en vez del error del navegador ves una página que te cuenta que tu pueblo sigue andando, y entrás solo cuando vuelve. Para eso tu navegador guarda esa página. Lo hizo Fermin, un jugador. ¡Gracias!",
      },
    ],
  },
  {
    id: "2027-01-01-2",
    title: "Por qué no podés fundar todavía",
    items: [
      {
        title: "El motivo, arriba del botón",
        text: "Si el botón Fundar está apagado, un recuadro te dice qué falta: la gente, el lugar en el galpón o cuánto te falta juntar de cada recurso, y en cuánto te alcanza. Antes estaba abajo, en letra chica.",
      },
    ],
  },
  {
    id: "2027-01-01",
    title: "Qué pasó con tus vecinos con lanza",
    items: [
      {
        title: "Los que cayeron defendiendo el pueblo",
        text: "Tener lanzas no le saca gente al pueblo, pero los vecinos que caen en una defensa sí faltan: la mitad muere y la otra queda herida y no trabaja hasta reponerse. Ahora La gente te dice cuántos murieron, cuántos están heridos y cuándo vuelven. Lo avisó un jugador en el Discord.",
      },
      {
        title: "Cuándo vuelven, también en el parte",
        text: "El parte de la batalla dice cuánto falta para que los vecinos heridos vuelvan al trabajo. Y la herrería avisa, antes de que salgan, que si el pueblo pierde pueden caer todos. Las reglas son las de siempre.",
      },
    ],
  },
  {
    id: "2026-12-31-12",
    title: "Cancelar una obra empezada",
    items: [
      {
        title: "Si te equivocaste de obra",
        text: "Ahora una obra que ya empezó tiene el botón Cancelar, en su panel y en el resumen del pueblo. Vuelve la mitad de lo que costó, falte mucho o poco, hasta donde entre en tu galpón. Antes de hacerlo te pregunta y te dice cuánto vuelve. La cuadrilla queda libre y, si tenías una obra en espera, empieza esa. Lo pidió un jugador desde el juego.",
      },
    ],
  },
  {
    id: "2026-12-31-11",
    title: "Pelean todos",
    items: [
      {
        title: "Si atacás con 200, pelean los 200",
        text: "Ya no hay reserva ni un máximo de soldados en el campo. Todos los que mandás están desde el principio, y los que defienden también.",
      },
      {
        title: "Mandá toda la tropa que quieras a defender",
        text: "En el pueblo de un aliado ya no hay un máximo de 110 soldados que nadie pidió. Siguen comiendo lo que llevan, vuelven solos cuando se termina y el dueño los puede mandar de vuelta.",
      },
      {
        title: "Pedí los soldados que necesites",
        text: "Tampoco está el máximo de 55 por pueblo, ni se van a las 48 horas. Se quedan hasta que vos o su dueño los hagan volver. Mientras tanto comen de tu galpón.",
      },
    ],
  },
  {
    id: "2026-12-31-10",
    title: "La gente, más clara",
    items: [
      {
        title: "Lo que cuesta la leva, antes de confirmarla",
        text: "Al llamar a los muchachos, el último paso repite cuántos se van y todo lo que cuesta, ahora también el respeto. Ya lo bajaba, pero no lo decía ahí.",
      },
      {
        title: "Por qué no viene gente y cuánto falta",
        text: "Si por ahora no viene nadie, La gente lo dice arriba de todo, con el tiempo que falta. Y si perdiste hombres, te cuenta cuántos habría sin las bajas, por qué vuelven lento y cuándo se completan.",
      },
    ],
  },
  {
    id: "2026-12-31-9",
    title: "La leva, solo si la confirmás",
    items: [
      {
        title: "Por qué no viene gente",
        text: "Si habías mandado gente a fundar, La gente decía que no venía nadie por la leva de muchachos, aunque no la hubieras hecho. Ahora cuenta las dos causas posibles, y cuando se sabe que fue la fundación, lo dice.",
      },
      {
        title: "Ninguna leva sin confirmar",
        text: "El juego rechaza cualquier leva que no haya pasado por Confirmar la leva, y un doble toque en Llamarlos no la confirma. Lo que cuesta sigue igual.",
      },
    ],
  },
  {
    id: "2026-12-31-8",
    title: "La batalla, más a mano",
    items: [
      {
        title: "Un mando para el celular",
        text: "En pantallas chicas hay un botón grande por cada tropa y tres órdenes: Atacar, Aguantar y Retirarse. Los tres puntos abren las posturas y las formaciones. Los grupos numerados, Avanzar y Alto quedan para la computadora: con la postura en Ataque, tocar el piso ya es avanzar peleando.",
        poster: AT + "2026-12-31-8-mando.jpg",
        alt: "Una batalla en un celular acostado, con un botón por tropa abajo a la izquierda y las órdenes a la derecha",
      },
      {
        title: "Banderines en vez de barritas",
        text: "También en el celular, cada grupo lleva un banderín con cuántos son. El de los rivales tiene el borde cortado, y si lo tocás, los atacan. En las batallas grandes cada figura representa a varios soldados: pelean todos, y los números son los de siempre.",
      },
      {
        title: "Una tecla por tropa",
        text: "En la computadora, Q elige a los lanceros, W a los cañones, E a los fusileros, R a los jinetes y G a todos, y la cámara va hasta ellos. Si mantenés la letra, los sigue. Cargar es la Y y Alto, la U. En la batalla, WASD ya no mueve el mapa: usá las flechas o el borde de la pantalla. Todo esto lo hizo Tute, un jugador. ¡Gracias!",
      },
    ],
  },
  {
    id: "2026-12-31-7",
    title: "Una zanja de verdad",
    items: [
      {
        title: "La zanja y el palo a pique, redibujados",
        text: "Las estacas van pegadas, con corteza y la punta cortada a hachazos. La zanja muestra la tierra que se cavó, y las más hondas juntan agua. Se ve en tu pueblo y en las batallas. Es solo el dibujo: defiende y cuesta lo mismo. Lo hizo Tute, un jugador. ¡Gracias!",
        poster: AT + "2026-12-31-7-zanja.jpg",
        alt: "La esquina de un pueblo rodeado por estacas con punta, y delante la zanja con agua en el fondo",
      },
    ],
  },
  {
    id: "2026-12-31-6",
    title: "Tocá el signo de pregunta",
    items: [
      {
        title: "Las dudas se responden donde aparecen",
        text: "Cinco pantallas tienen ahora una pregunta con un signo. Tocala y se abre la respuesta, con los números de hoy. Ninguna regla cambió. Las cinco preguntas llegaron por el Discord.",
      },
      {
        title: "Por qué crece la población",
        text: "Tocá la gente, arriba, y bajá hasta Crece: ahí dice qué trae gente, cuánto pesa cada cosa y qué la frena.",
      },
      {
        title: "Malones y respeto",
        text: "En el aviso de un malón y en la ficha de cada nación, cómo funcionan y qué podés hacer. En la ficha de tu caudillo, cómo se gana y cómo se pierde respeto, más arriba que antes.",
      },
      {
        title: "La Coalición y las postas",
        text: "En el Marcador, qué es la Coalición, desde cuándo se puede entrar y cómo. En el mapa, tocá una posta, un vado o un paso: ahora dice su nombre y para qué sirve.",
      },
    ],
  },
  {
    id: "2026-12-31-5",
    title: "Tres cosas que confundían",
    items: [
      {
        title: "Cuántos vienen a atacarte",
        text: "Si un mangrullo tuyo ve al ejército, también el de campaña, el aviso dice cuántos son. Antes lo decía solo el mapa.",
      },
      {
        title: "Dónde están tus hombres",
        text: "En La gente y en el Cuartel, los heridos aparecen aparte de la tropa. Y si te faltan hombres, te cuenta por qué: cuando mueren en una batalla, su lugar lo llenan familias, y los hombres se reponen de a poco.",
      },
      {
        title: "Tu pueblo se guarda solo",
        text: "Mi cuenta ya no dice que falta una partida guardada. Eso era de las batallas de práctica, y ahora aparece solo si hay una.",
      },
    ],
  },
  {
    id: "2026-12-31-4",
    title: "Cada casa en su lugar",
    items: [
      {
        title: "Las casas ya no se enciman",
        text: "Al ampliar las casas, algunas quedaban dibujadas encima de la posta o de la casa de un vecino. Ahora cada una tiene su lugar, y la posta y su corral están un poco más abajo. Lo avisaron en el Discord.",
      },
      {
        title: "La zanja rodea el campo",
        text: "En la esquina de la izquierda, la zanja pasaba por encima de una parcela. Ahora la rodea, y los peones y las vacas ya no la pisan. Es solo el dibujo: las batallas siguen igual.",
      },
    ],
  },
  {
    id: "2026-12-31-2",
    title: "La tropa se luce en la batalla",
    items: [
      {
        title: "Una tropa distinguida por facción",
        text: "El Coracero de Lavalle, el Fusilero veterano, el Colorado del Monte, el Lancero del Litoral y el Montonero ahora tienen figura propia. Pelean igual que antes: cambia cómo se ven. Las hizo Tute, un jugador. ¡Gracias!",
        poster: AT + "2026-12-31-2-tropas.jpg",
        alt: "Las cinco tropas distinguidas, una al lado de la otra, cada una con su nombre",
      },
      {
        title: "La herrería, a la vista",
        text: "En la batalla, las armas y la ropa que mejoraste se notan en tu tropa: primero detalles blancos, después dorados, y en el nivel 3, capa y bandera o la mochila cargada. También ves la herrería del rival, y el rival ve la tuya. Hace falta tener los gráficos en Completos.",
        video: AT + "2026-12-31-2-herreria.mp4",
        poster: AT + "2026-12-31-2-herreria.jpg",
        alt: "Cuatro coraceros a caballo, sin herrería y con los niveles 1, 2 y 3, cada vez con más adornos",
      },
      {
        title: "Pelean con más cuerpo",
        text: "La caballería carga, los lanceros se arrodillan para esperarla y los fusileros se defienden con la bayoneta. Los soldados son un poco más grandes y tienen más color, para reconocerlos de lejos. También es obra de Tute.",
        video: AT + "2026-12-31-2-batalla.mp4",
        poster: AT + "2026-12-31-2-batalla.jpg",
        alt: "Tropa unitaria, con jinetes y fusileros, pelea contra otro ejército entre el humo de los tiros",
      },
    ],
  },
  {
    id: "2026-12-31",
    title: "Todo más a mano, sobre todo en el teléfono",
    items: [
      {
        title: "Reclutar y cambiar con un toque",
        text: "En el Cuartel, reclutar queda arriba, y la obra que todavía no podés pagar se pliega en un renglón. Con el dedo, la cantidad cambia con − y +. En el mercado tocás qué das y qué recibís, y Máx. pone lo más que podés cambiar.",
      },
      {
        title: "Un menú más corto",
        text: "Tamaño, gráficos, interfaz, papel, colores, sonido y Recargar el juego ahora están juntos, en el menú, en Ajustes.",
      },
      {
        title: "Pensado para el dedo",
        text: "En el teléfono los avisos empiezan chicos y no tapan el pueblo. La batalla y Cómo jugar dicen qué tocar, en vez de hablar del mouse. El botón En marcha ahora se llama Marcha, para entrar en cualquier pantalla. Y si tu teléfono tiene notch, el juego llega hasta los bordes.",
      },
      {
        title: "Instalá el juego",
        text: "En el menú, Instalar el juego lo deja con su ícono en tu teléfono o tu compu. En iPhone te muestra los pasos. Aparece solo si tu navegador lo permite.",
      },
      {
        title: "Detalles que se notan",
        text: "Las ventanas y los botones responden con movimientos cortos, que se apagan si tu equipo pide menos movimiento. La carta del final de una batalla lleva su sello de lacre. Y el juego se entiende mejor con lector de pantalla. Todo esto lo hizo Fermin, un jugador. ¡Gracias!",
      },
      {
        title: "Galpón lleno, a la vista",
        text: "Cuando de un recurso no entra más, arriba dice «lleno» en vez de lo que dan las obras por hora. Con el juego cerrado los recursos siguen entrando, hasta que se llena el galpón.",
      },
    ],
  },
  {
    id: "2026-12-30-36",
    title: "Buscar a un jugador en el mapa",
    items: [
      {
        title: "Poné su nombre y elegí el pueblo",
        text: "El buscador del mapa ahora también encuentra jugadores. Al escribir aparece una lista con los pueblos suyos que ya conocés, y al tocar uno el mapa va ahí. Lo que tapa la niebla no aparece.",
      },
    ],
  },
  {
    id: "2026-12-30-35",
    title: "Sin figuras cortadas",
    items: [
      {
        title: "Ya no titilan pedazos de otros",
        text: "A veces aparecían pedazos de soldados o animales encima de los vecinos y de la tropa, en el pueblo y en las batallas. Ya no pasa. Lo encontró y lo arregló Tute, un jugador. ¡Gracias!",
      },
    ],
  },
  {
    id: "2026-12-30-33",
    title: "Ejércitos de cualquier tamaño",
    items: [
      {
        title: "Ya no hay un tope de 90",
        text: "Mandá a todos los que quieras en un solo ataque. En el campo pelean 90 a la vez y los demás esperan en la reserva: entran por tu lado a medida que caen los de adelante. La idea salió del Discord.",
      },
      {
        title: "Los pueblos también se defienden con todos",
        text: "Pelean 110 a la vez y el resto va entrando. Antes, los que no tenían lugar se quedaban mirando.",
      },
      {
        title: "Cuántos te quedan",
        text: "Durante la batalla, debajo de tu tropa, dice cuántos hay en reserva. Tocalo para ver quiénes son. La reserva del otro no se ve.",
      },
    ],
  },
  {
    id: "2026-12-30-32",
    title: "Defender a los tuyos",
    items: [
      {
        title: "Sin que te lo pidan",
        text: "Tocá un pueblo de tu facción y elegí Mandar a defender. La tropa se queda mientras le dure la comida que le des, sin límite de tiempo. En cada pueblo entran hasta 110 soldados que nadie pidió, sumando los de todos. Cuando se termina la comida, vuelve sola: si no le alcanza para el camino, algunos mueren de hambre. La idea salió del Discord.",
      },
      {
        title: "Si la recibís vos",
        text: "Te avisa un parte cuando sale y otro cuando llega. No gasta tu comida y la podés mandar de vuelta cuando quieras, también en camino. Si preferís no recibirla, cerrale la tranquera en la Comandancia.",
      },
    ],
  },
  {
    id: "2026-12-30-29",
    title: "Las minas y canteras ya no se agotan",
    items: [
      {
        title: "Vale la pena ampliarlas",
        text: "Cada nivel da más por hora, frena la caída y sube el mínimo que podés sacar. Las que ya se habían agotado vuelven a producir en ese mínimo. Tocá el edificio para ver cuánto rinde y qué ganás al mejorarlo. La idea la propuso FArgie en la charla.",
      },
      {
        title: "Podés dejarlas descansar",
        text: "En descanso se libera a los peones y la veta se recupera sin producir. Del mínimo al 100 % tarda 30 días, o 15 en el mundo rápido. Tocá Volver a trabajar cuando quieras retomar la extracción.",
      },
    ],
  },
  {
    id: "2026-12-30-27",
    title: "Qué tenés en marcha",
    items: [
      {
        title: "Todo en un solo lugar",
        text: "Abajo, en cualquier pantalla, está el botón En marcha. Muestra las obras, las mejoras, la tropa que se entrena y los viajes de todos tus pueblos, con lo que falta para cada cosa y lo que sigue en la cola. Tocá una para ir al lugar. La idea salió del Discord.",
      },
      {
        title: "Qué pasó mientras no estabas",
        text: "Ahí mismo hay un registro con lo que empezó y lo que terminó, y a qué hora. Se anota desde hoy. Además, el cuartel, la posta y el parque de artillería ahora muestran su propia cola.",
      },
    ],
  },
  {
    id: "2026-12-30-25",
    title: "La interfaz de época, más prolija",
    items: [
      {
        title: "Papel, cuero y lacre, mejor terminados",
        text: "Es la misma interfaz que hizo Tute, repasada pantalla por pantalla. Lo que elegís se marca siempre en rojo, los botones de papel tienen su borde y los controles deslizantes son una gota de lacre. Si hay más para leer abajo, en casi todos los navegadores la hoja se desvanece en el borde en vez de cortarse.",
      },
      {
        title: "Más pueblo a la vista",
        text: "En el teléfono, la tarjeta de avisos ocupa mucho menos y los recursos de arriba respiran. Los carteles del pueblo que quedaban a medias detrás de una barra o de la tarjeta ahora se esconden, y vuelven cuando movés la vista. Esto también vale para la clásica.",
      },
    ],
  },
  {
    id: "2026-12-30-22",
    title: "Colores para daltónicos",
    items: [
      {
        title: "Colores bien distintos",
        text: "En el menú, en Colores, elegí Bien distintos. Las facciones usan paños que no se confunden entre sí, y los avisos cambian el verde por azul. Se cambia al momento, también en plena batalla, y queda guardado en tu aparato.",
        poster: AT + "2026-12-30-22-colores.jpg",
        alt: "El mismo mapa con los colores comunes y con los bien distintos",
      },
      {
        title: "Señales para todos",
        text: "Aunque no lo actives, ya no hace falta el color para entender. En batalla, los rivales pisan un aro cortado y su barra de vida va en tramos. Lo que te falta va subrayado, lo que podés mejorar lleva una flechita, y en el mapa cada facción tiene su escudo con un dibujo propio.",
      },
    ],
  },
  {
    id: "2026-12-30-21",
    title: "Quién defiende una ciudad libre",
    items: [
      {
        title: "La guarnición sigue ahí",
        text: "Podés mandar la tropa sin tu caudillo. Para tomar una ciudad libre tenés que vencer a su guarnición. Si rechaza tu ataque, ahora el parte te lo dice.",
      },
    ],
  },
  {
    id: "2026-12-30-20",
    title: "Enlaces en la charla",
    items: [
      {
        title: "Se tocan y se copian",
        text: "Las direcciones web que se escriben en cualquier charla ahora se abren en otra pestaña. Y el texto de los mensajes se puede marcar y copiar, también con el clic derecho. Lo pidieron en el Discord.",
      },
    ],
  },
  {
    id: "2026-12-30-19",
    title: "Arreglos chicos",
    items: [
      {
        title: "Por qué se volvió tu ejército",
        text: "Si alguien de tu facción o de la Coalición toma una ciudad mientras tu ejército espera para pelear, ahora te llega un parte. Dice qué ciudad fue y que la tropa vuelve entera. Si la tomaron mientras viajaba, también lo dice. La idea salió de la charla.",
      },
      {
        title: "Escribir una cantidad",
        text: "Al tocar una casilla de cantidad queda marcado todo el número: lo que escribas lo reemplaza, sin borrar antes. Si la tocás otra vez, corregís una sola cifra. La idea salió del Discord.",
      },
      {
        title: "Sombras de las aves",
        text: "Parecían otras aves, más grises. Ahora son una mancha suave y chata, cerca de cada una, y también pasan por los techos. Lo avisaron en el Discord.",
      },
    ],
  },
  {
    id: "2026-12-30-18",
    title: "Qué tan grande es cada facción",
    items: [
      {
        title: "Se ve antes de elegir",
        text: "Al crear tu caudillo, cada facción dice cuántos caudillos tiene y cuál es la más grande y la más chica. Cuenta a los que tienen un pueblo y entraron en los últimos 10 días. En un mundo nuevo también lo ves al llegar. La idea salió del Discord.",
      },
    ],
  },
  {
    id: "2026-12-30-17",
    title: "Correo, mulas y banderas",
    items: [
      {
        title: "Para qué sirve el correo",
        text: "Al mandar un chasqui, la casilla del correo ahora lo cuenta: vuelve siempre al mismo lugar y mantiene al día esa parte del mapa. Ocupa a ese chasqui hasta que lo cortes en la posta.",
      },
      {
        title: "Mulas que se compran",
        text: "Si no te alcanzan para un ataque lejano, además de criarlas te dice dónde comprarlas: en Salta con cualquier mercado, o a otro caudillo desde el nivel 3. Con un botón que te lleva.",
      },
      {
        title: "Banderas de cerca",
        text: "Al acercar mucho la vista quedaban manchas y tejas estiradas detrás de la tela. Ya no. Lo avisaron en el Discord.",
      },
    ],
  },
  {
    id: "2026-12-30-16",
    title: "Qué hacer y para qué sirve",
    items: [
      {
        title: "Cuando falta gente",
        text: "Tocá el contador de gente, arriba. Lo primero que dice ahora es si falta alguien y qué hacer: ampliar las casas, conseguir alimento, o nada, porque ya están llegando. Con un botón que te lleva.",
      },
      {
        title: "Para qué subir la comandancia",
        text: "En su panel está la lista de lo que abre cada nivel que te falta: edificios, negocios, mangrullos, puestos de avanzada y lugares en las afueras.",
      },
      {
        title: "Las ventajas de tu facción",
        text: "En el menú, Marcador. Ahí está todo lo que les suman juntas las ciudades que gobierna tu facción, y su ventaja de siempre.",
      },
      {
        title: "Gráficos completos en el celular",
        text: "Si elegís Completos en el menú, el pueblo se ve con todo el detalle también en una pantalla chica. Antes cargaba los dibujos livianos igual. Y las banderas ya no se ven dobles.",
      },
    ],
  },
  {
    id: "2026-12-30-15",
    title: "Cosas que no se entendían",
    items: [
      {
        title: "Qué hace la habilidad de tu caudillo",
        text: "El texto contaba solo lo que pasa en las prácticas. Ahora dice lo que hace en el mundo: por ejemplo, Logística da un 10 % más de madera en tus pueblos. Y si ya tenés un pueblo, antes de cambiarla te pregunta y te dice hasta qué día queda fija.",
      },
      {
        title: "Por qué no podés levantar un mangrullo",
        text: "Si te falta algo, lo dice en rojo y te cuenta qué hacer. Lo más común es no tener dos soldados en el pueblo para dejar de guardia. En tierra de un pueblo originario se ofenden, pero se puede.",
      },
      {
        title: "Un ataque que vuelve sin pelear",
        text: "El parte ahora dice el motivo: el dueño recién llega y tiene protección, es de tu facción o está con vos en la Coalición.",
      },
      {
        title: "Las crías del Establo",
        text: "Al lado del + hay un −. La cría que le sacás a un animal va para el que menos tiene.",
      },
      {
        title: "Banderas quietas",
        text: "La del cuartel, la de la posta y otras no se movían, y alguna ondeaba cortada. Ahora ondean todas, con el viento.",
      },
    ],
  },
  {
    id: "2026-12-30-14",
    title: "Los que no pelean, se salvan",
    items: [
      {
        title: "Una ciudad con más tropa que lugar",
        text: "Una ciudad se defiende con hasta 110 soldados. Si tenías más y caía, los que habían quedado afuera de la pelea se perdían igual. Ahora salen y vuelven enteros a otro pueblo tuyo, y te llega un parte con cuántos son. Los que pelearon se pierden, como siempre.",
      },
    ],
  },
  {
    id: "2026-12-30-13",
    title: "Los últimos niveles tardan más",
    items: [
      {
        title: "Qué cambia",
        text: "Las obras de nivel 8 tardan 4 veces más, las de nivel 9, 7 veces, y las de nivel 10, 12 veces. Con la comandancia en 10, un nivel 10 lleva entre 1 y 4 días. Hasta el nivel 7 no cambia nada, y los precios tampoco. Las obras empezadas y la que ya tenías en espera conservan su tiempo.",
      },
      {
        title: "Por qué",
        text: "Un pueblo quedaba terminado muy temprano: entrando seguido, el día 11 de una temporada de 90, y después no había nada para construir. Sí, vas a esperar más por los últimos niveles. A cambio hay obras por hacer durante buena parte de la temporada, y entrar a cada rato da menos ventaja sobre quien entra pocas veces por día.",
      },
    ],
  },
  {
    id: "2026-12-30-12",
    title: "El Cabildo llena hasta el doble del galpón",
    items: [
      {
        title: "Un tope para lo que traen los vecinos",
        text: "Los recursos del Cabildo entraban siempre, sin límite. Con el tiempo se podían juntar millones, y el galpón dejaba de importar. Ahora llenan hasta el doble de lo que guarda tu galpón. Si ya tenés más, no perdés nada: lo gastás cuando quieras.",
      },
      {
        title: "Lo sabés antes de elegir",
        text: "Cada respuesta dice cuánto entra de verdad. Si no entra nada, también lo dice, y podés elegir la otra o gastar primero: los asuntos esperan.",
      },
    ],
  },
  {
    id: "2026-12-30-11",
    title: "Temporales",
    items: [
      {
        title: "Cuando se larga en serio",
        text: "Cada tanto, un temporal cae 18 horas sobre una provincia. Los caminos se embarran y quien sale tarda más: hasta un 20 % las carretas, un 25 % los cañones, un 10 % a pie y un 5 % a caballo. Los chasquis, igual que siempre. A cambio, el campo da un 10 % más de alimento. La idea nos la mandó un jugador por X.",
        video: AT + "2026-12-30-11-temporal.mp4",
        poster: AT + "2026-12-30-11-temporal.jpg",
        alt: "El mapa con un temporal sobre Buenos Aires. El panel de un ataque muestra cuánto tarda la tropa y dice que el camino está embarrado.",
      },
      {
        title: "Lo sabés antes de mandar",
        text: "El tiempo de viaje que ves ya cuenta el barro, y al lado dice por qué. Lo que ya salió no cambia, y la vuelta tampoco. Hay un solo temporal por vez en todo el país, y tu pueblo te avisa cuándo escampa.",
      },
      {
        title: "La lluvia se oye un rato y se va",
        text: "Cuando empieza a llover en tu pueblo se oyen las gotas, bajito, cerca de un minuto. Después se apaga sola. Si no la querés, está en el botón de Ambiente del sonido.",
      },
    ],
  },
  {
    id: "2026-12-30-10",
    title: "El pueblo, derecho",
    items: [
      {
        title: "Las calles acompañan a la zanja",
        text: "Las calles, las casas y la iglesia estaban torcidas respecto de la zanja y los palos. Ahora van derechas, con los edificios dibujados de nuevo, y cada uno queda apenas corrido, para que no parezca una cuadrícula. Es solo cómo se ve: tus obras, sus niveles y las batallas siguen igual. La idea salió del Discord.",
        video: AT + "2026-12-30-10-derecho.mp4",
        poster: AT + "2026-12-30-10-derecho.jpg",
        alt: "El mismo pueblo partido al medio: a la izquierda, como era, con las calles y las casas en diagonal, y a la derecha, como es ahora, con todo en línea con la zanja.",
      },
    ],
  },
  {
    id: "2026-12-30-9",
    title: "La tropa marcha en filas",
    items: [
      {
        title: "Cada uno en su lugar",
        text: "En las batallas, un grupo ya no llega desparramado. Los lanceros van adelante, los fusileros atrás, los jinetes a los costados y los cañones al fondo, a su paso. Llegan casi juntos, y unos aros en el piso muestran dónde va a quedar cada uno. Si querés que los jinetes se adelanten, mandalos solos. Lo hizo Tute, un jugador, como la interfaz nueva. ¡Gracias!",
        video: AT + "2026-12-30-9-filas.mp4",
        poster: AT + "2026-12-30-9-filas.jpg",
        alt: "Un grupo mezclado de lanceros, fusileros y jinetes recibe una orden. En el piso aparecen aros claros con el lugar de cada uno, y la tropa se acomoda en filas mientras camina.",
      },
      {
        title: "Con el enemigo encima",
        text: "Si alguno del grupo tiene un enemigo a la vista a menos de 12 pasos, no hay filas: cada uno va lo más rápido que puede. Así podés retirarte sin esperar a nadie. Y si alguien viene hacia ustedes, los jinetes no esperan y salen a su encuentro. Las batallas que ya empezaron siguen como estaban.",
      },
      {
        title: "Órdenes en espera",
        text: "En la computadora, con Mayús y clic derecho dejás la próxima orden para cuando terminen la anterior. Entran hasta doce. Una orden común borra las que esperaban.",
      },
    ],
  },
  {
    id: "2026-12-30-8",
    title: "Elegí tu interfaz",
    items: [
      {
        title: "De época o Clásica",
        text: "Desde el menú, en Interfaz, elegís cómo ver el juego. La de época es la de papel, cuero y lacre que hizo Tute, y es la que viene puesta. La clásica es la primera, oscura y sin adornos. Cambia al toque y queda guardada en ese equipo. La idea salió del Discord.",
      },
    ],
  },
  {
    id: "2026-12-30-7",
    title: "Se lee mejor",
    items: [
      {
        title: "Volvió la letra simple",
        text: "A varios les costaba leer la letra nueva. Los textos, los botones y los números vuelven a la de antes. Los títulos siguen con la letra de época, y el papel, el cuero y el lacre quedan como están.",
      },
      {
        title: "Todo más grande o más chico",
        text: "El tamaño de interfaz del menú solo cambiaba las batallas. Era un error. Ahora agranda o achica también el pueblo, el mapa, la charla y los carteles. Movelo y lo ves cambiar detrás del menú. En pantallas chicas llega hasta donde entra todo. Lo avisaron en el Discord. ¡Gracias!",
      },
    ],
  },
  {
    id: "2026-12-30-6",
    title: "La tropa que llega tarde vuelve",
    items: [
      {
        title: "Refuerzos a una ciudad que cae",
        text: "Si mandabas soldados a una ciudad tuya y llegaban con la batalla ya empezada, se perdían si la ciudad caía. Era un error. Ahora, los que no pelearon vuelven enteros a otro pueblo tuyo, con el caudillo, su partida, los cañones y los animales que llevaban.",
      },
      {
        title: "Y te avisa",
        text: "Si llegan cuando la ciudad ya no es tuya, dan la vuelta como hasta ahora, pero te llega un parte con cuántos son. Lo contó un jugador en el Discord. ¡Gracias!",
      },
    ],
  },
  {
    id: "2026-12-30-5",
    title: "Batallas más fluidas",
    items: [
      {
        title: "Con mucha tropa en el campo",
        text: "Cuando muchos soldados rodeaban un río o una sierra, la batalla podía ir a los saltos, sobre todo en el teléfono. Ahora encuentran el camino con mucho menos trabajo. Van por los mismos lugares y pelean igual que antes. Si estabas en una batalla, recargá la página y seguís donde ibas.",
      },
    ],
  },
  {
    id: "2026-12-30-4",
    title: "Los carteles avisan siempre",
    items: [
      {
        title: "Saber qué podés mejorar",
        text: "Cuando te alcanza para una obra, el sello del edificio se pone más vivo. Faltaba en los negocios, y tampoco avisaba con dos obras en marcha, aunque pudieras dejar una en espera. Ahora avisa en los dos casos. Si ya hay una esperando, se apagan todos. Lo avisó un jugador en el Discord.",
      },
    ],
  },
  {
    id: "2026-12-30-3",
    title: "Llueve",
    items: [
      {
        title: "La lluvia, provincia por provincia",
        text: "Ahora hay días de lluvia. El cielo se pone gris, las calles se llenan de charcos y la gente se apura o busca techo. Llueve más en el Litoral que en Cuyo, cambia con la época del año y nunca llueve donde hay sequía. Todos ven lo mismo en el mismo lugar. Por ahora no cambia ninguna regla. La idea nos la mandó un jugador por X.",
        video: AT + "2026-12-30-3-lluvia.mp4",
        poster: AT + "2026-12-30-3-lluvia.jpg",
        alt: "La plaza de un pueblo bajo la lluvia. La tierra está oscura y con charcos, y la gente pasa apurada entre la iglesia y el cabildo.",
      },
      {
        title: "En el mapa y en las batallas",
        text: "En el mapa ves una mancha suave sobre las provincias donde llueve. En una batalla se ve la lluvia, pero la tropa mira, tira y camina igual que siempre. Con los gráficos en Mínimos no hay gotas: quedan el suelo mojado y los charcos.",
      },
    ],
  },
  {
    id: "2026-12-30-2",
    title: "Una carta para Tute",
    letter: {
      link: ["Tute en GitHub", "https://github.com/Tutefaith"],
      thanks: "¡Grande, Tute!",
      signed: ["Ata", "creador de Caudillos"],
    },
    items: [
      {
        title: "¡Gracias, Tute!",
        text: "La interfaz nueva que estás viendo, de papel, cuero y lacre, la hizo Tute, un jugador como vos. También son suyas las obras del campo que cambian en cada nivel: el aserradero, la mina, la cantera, la chacra y la vaquería. Desde hoy lleva la primera medalla de colaborador.",
        poster: AT + "2026-12-30-interfaz.jpg",
        alt: "El mismo pueblo partido al medio: a la izquierda, con los paneles negros de antes, y a la derecha, con los de papel viejo, botones de cuero y sellos de lacre.",
      },
      {
        title: "De día y de noche",
        text: "El papel se pone claro u oscuro solo, igual que tu equipo. Si querés siempre uno, está en el menú.",
      },
      {
        title: "¿Y vos?",
        text: "Caudillos se hace entre todos. Si dibujás, programás o tenés una idea, hay lugar.",
        link: ["Cómo aportar", GUIDE],
      },
    ],
  },
  {
    id: "2026-12-30",
    title: "La cantera, la chacra y la vaquería crecen",
    items: [
      {
        title: "Algo nuevo en cada nivel",
        text: "La cantera llega a un tajo en escalones, con calera y grúa. La chacra termina con casco, granero y molino, y la vaquería, con estancia, barraca y grasería. Las obras del campo se corrieron un poco y los caminos cambiaron, para que no se encimen. Es solo cómo se ve: dan lo mismo que antes. Lo hizo Tute, un jugador, como el aserradero y la mina. ¡Gracias!",
        video: AT + "2026-12-30-obras.mp4",
        poster: AT + "2026-12-30-obras.jpg",
        alt: "La misma chacra, la misma cantera y la misma vaquería en los niveles 1, 3, 5, 7, 8 y 10. Al final la chacra tiene techos de tejas y un molino de viento, la cantera una grúa con rueda y un horno de cal, y la vaquería una estancia con mirador.",
      },
    ],
  },
  {
    id: "2026-12-29-67",
    title: "Una obra en espera",
    items: [
      {
        title: "Dejá la próxima lista",
        text: "Cuando tus dos cuadrillas están ocupadas, podés dejar una obra más en espera. Empieza sola apenas se libera una, aunque no estés, y se paga recién ahí. Si falta algo, espera y te avisa qué es. En el pueblo se ve con un reloj de arena y cuánto va a gastar, y la podés quitar gratis. Las que ya empezaron siguen sin poder cancelarse. Es una por pueblo. La idea salió del Discord.",
        poster: AT + "2026-12-29-67-espera.jpg",
        alt: "Un pueblo con dos obras en marcha, la chacra y el aserradero. Debajo, las casas en espera, con lo que van a costar y el botón Quitar. En el mapa, las casas llevan un reloj de arena.",
      },
    ],
  },
  {
    id: "2026-12-29-66",
    title: "Cambiar sin equivocarse",
    items: [
      {
        title: "El mercado te dice qué vas a cambiar",
        text: "Ya no viene ningún recurso elegido. Elegís qué das y qué recibís, y el botón lo dice antes de tocarlo: Cambiar 280 de piedra por 148 de alimento. Si en el galpón no entra todo, también te avisa. Mientras no cierres el mercado, recuerda lo que elegiste. Es igual al mandar carretas a una ciudad o a una feria. Lo pidieron en el Discord.",
      },
      {
        title: "Pasar de un pueblo a otro",
        text: "A veces elegías otro pueblo en la lista de arriba y el juego se quedaba en el mismo. Pasaba si llegaban noticias del mundo con la lista abierta. Ahora la lista espera a que elijas. Lo avisaron dos jugadores en la charla.",
      },
    ],
  },
  {
    id: "2026-12-29-65",
    title: "Tres comodidades",
    items: [
      {
        title: "Cerrar un chat privado",
        text: "Entrá al chat y tocá Cerrar chat, arriba a la derecha. Se va de tu lista, no se borra nada y la otra persona no se entera. Vuelve solo si te escribe, y también lo podés abrir desde Ajustes de la charla. Además, los privados ahora van ordenados: primero el del último mensaje. La idea salió del Discord.",
        poster: AT + "2026-12-29-65-chat.jpg",
        alt: "Un chat privado en la charla. Arriba están las pestañas de Mundo, Facción y tres privados, y debajo, a la derecha, dice Cerrar chat.",
      },
      {
        title: "El mapa, con el teclado",
        text: "En la computadora, el mapa del país se mueve con WASD o con las flechas, igual que el pueblo y las batallas. La idea salió del Discord.",
      },
      {
        title: "Cuántos mangrullos y puestos podés tener",
        text: "Al levantar un mangrullo o un puesto ves cuántos tenés y cuántos podés tener. Cada pueblo suma un mangrullo por cada 2 niveles de su comandancia, y un puesto por cada 4. La regla es la de siempre: ahora se ve antes de llegar al tope.",
        poster: AT + "2026-12-29-65-tope.jpg",
        alt: "El mapa con un lugar elegido y, al costado, Levantar un mangrullo. Dice Tenés 1 de 2, y que cada pueblo suma uno por cada 2 niveles de su comandancia.",
      },
    ],
  },
  {
    id: "2026-12-29-64",
    title: "Los números, como los escribís",
    items: [
      {
        title: "Escribir cantidades en el celular",
        text: "Al escribir una cantidad a mano, los números podían salir al revés o cambiarse solos. Ahora queda lo que escribís, y podés borrar todo y empezar de nuevo. Vale para mangrullos, puestos, carretas, mercado y tropa. Lo avisó un jugador desde el juego.",
      },
      {
        title: "El nombre de tu caudillo en la charla",
        text: "Si lo cambiás, la charla lo toma enseguida, sin recargar.",
      },
    ],
  },
  {
    id: "2026-12-29-63",
    title: "Más gente y menos peones",
    items: [
      {
        title: "Para los pueblos que crecen",
        text: "A los pueblos grandes les faltaban peones casi siempre. Ahora cada nivel de las afueras pide 2 peones y no 3, y cada nivel de los negocios ocupa a 1 vecino y no a 2. Las casas rinden más al crecer: el nivel 1 da 40 lugares y cada nivel siguiente, 2 más que el anterior, hasta 58 en el 10. La gente llega al mismo ritmo. Nadie pierde vecinos ni tropa, y las casas que ya tenés dan sus lugares nuevos solas. Lo avisaron en el Discord.",
        poster: AT + "2026-12-29-63-gente.jpg",
        alt: "Qué cambia por nivel. Peones en las afueras: de 3 a 2. Vecinos en cada negocio: de 2 a 1. Lugares que da el nivel 10 de las casas: de 40 a 58.",
      },
    ],
  },
  {
    id: "2026-12-29-62",
    title: "El aserradero y la mina crecen",
    items: [
      {
        title: "Algo nuevo en cada nivel",
        text: "El aserradero empieza con dos hombres y una sierra, y termina con galpón, dos sierras y tablones para cargar. La mina pasa de un pozo abierto a un cerro con vías, horno y torre. En la mina y la cantera los peones ahora pican con pico, y los hacheros usan hacha. Es solo cómo se ve: dan lo mismo que antes. Lo hizo Tute, un jugador. ¡Gracias!",
        video: AT + "2026-12-29-62-obras.mp4",
        poster: AT + "2026-12-29-62-obras.jpg",
        alt: "El mismo aserradero y la misma mina en los niveles 1, 3, 5, 7, 8 y 10. Arriba, los aserradores con su sierra, y después el galpón de tejas. Abajo, el pozo de la mina, que termina en un cerro con portal de piedra, horno y torre.",
      },
    ],
  },
  {
    id: "2026-12-29-61",
    title: "Que vuelvan, y vuelven",
    items: [
      {
        title: "La tropa prestada",
        text: "Que vuelvan y Mandar de vuelta no andaban con la tropa prestada: ahora sí. Lo avisó un jugador en el Discord.",
      },
    ],
  },
  {
    id: "2026-12-29-60",
    title: "Escribile al equipo",
    items: [
      {
        title: "Una idea o un error, desde la charla",
        text: "En la charla, tocá la lamparita de arriba, elegí si es una idea o un error y contalo en pocas palabras. No hace falta Discord. Antes de mandar te dice qué se envía: tu texto y el nombre de tu caudillo y, si es un error, también la versión del juego, tu navegador y si usás un celular. Lo lee solo el equipo, no se publica, y podés mandar hasta cinco por día.",
        poster: AT + "2026-12-29-60-equipo.jpg",
        alt: "La página Mandar al equipo, dentro de la charla. Está elegida Una idea y hay un mensaje escrito. Abajo dice qué se manda y quién lo lee, y está el botón Mandar.",
      },
    ],
  },
  {
    id: "2026-12-29-59",
    title: "Si el chasqui vuelve, la orden también",
    items: [
      {
        title: "Arrepentirse a tiempo",
        text: "Cuando un chasqui lleva a tu tropa la orden de cambiar de rumbo, ahora podés cancelarla: tocá Que vuelva antes de que llegue y la tropa sigue adonde iba. Antes el chasqui volvía, pero la orden corría igual. Si ya se las llevó, el cambio queda hecho. El chasqui tarda en volver lo mismo que llevaba andado. La idea salió del Discord.",
      },
    ],
  },
  {
    id: "2026-12-29-58",
    title: "Cada edificio pide lo suyo",
    items: [
      {
        title: "Dos o tres recursos, y no cinco",
        text: "Los edificios del pueblo y los negocios ahora piden solo dos o tres recursos, en todos los niveles. En total cuestan lo mismo que antes: por ejemplo, las casas en nivel 1 llevan 110 de alimento y 110 de madera. La comandancia sigue pidiendo de casi todo, y las obras del campo no cambian. Lo que ya construiste y lo que está en obra queda como estaba. La idea salió del Discord.",
        poster: AT + "2026-12-29-58-edificios.jpg",
        alt: "Lo que pide cada edificio. Galpón y mangrullo: madera y piedra. Casas: alimento y madera. Cuartel y hospital: alimento, oro y piedra. Mercado y negocios: alimento, madera y oro. Posta, establo y zanja: alimento, madera y cueros. Herrería y artillería: madera, oro y piedra.",
      },
    ],
  },
  {
    id: "2026-12-29-57",
    title: "Quién va a caballo",
    items: [
      {
        title: "Los jinetes también cuentan",
        text: "Al sumar caballos a la tropa, el texto dejaba afuera a los jinetes y parecía que iban a pie. Ahora dice cuántos lanceros y fusileros montan, cuántos caminan y que los jinetes ya tienen caballo propio. En camino dice lo mismo. Solo cambió el texto: la marcha es la de siempre. Lo avisó un jugador en la charla.",
      },
    ],
  },
  {
    id: "2026-12-29-56",
    title: "La Posta del Valle Fértil, libre",
    items: [
      {
        title: "Sin bandoleros encima",
        text: "En 57, 149 había bandoleros justo sobre la posta: se tapaban en el mapa y ahí no se podía levantar un puesto. Ya no están, y no acampan más en ninguna posta, vado ni paso. Los demás bandoleros siguen donde estaban. Si tenías tropa yendo para allá, vuelve sola a tu pueblo. Lo avisó un jugador en el Discord.",
      },
    ],
  },
  {
    id: "2026-12-29-55",
    title: "Qué va y qué vuelve",
    items: [
      {
        title: "En camino, por rumbo",
        text: "La lista En camino ahora junta lo que viene a atacarte, lo que llega, lo que vuelve y lo que va, cada cosa con su flecha o ícono. Al lado ves si es tropa o son carretas, y de dónde salieron. Que vuelvan queda dentro de cada renglón, así no hay dudas de a quién llamás. Lo que un pueblo tuyo le manda a otro figura en Llegan cuando mirás el que lo recibe. Los chasquis y los paneles del mapa usan las mismas flechas. La idea salió del Discord.",
        poster: AT + "2026-12-29-55-camino.jpg",
        alt: "La misma lista antes y ahora. Antes todas las filas tenían una banderita. Ahora están separadas en Vienen a atacar, Llegan, Vuelven y Van, con un ícono distinto en cada una y Que vuelvan debajo de su viaje.",
      },
    ],
  },
  {
    id: "2026-12-29-54",
    title: "Los hombres que faltan, bien contados",
    items: [
      {
        title: "Cuántos llegan y cuánto tardan",
        text: "Cuando solo faltaban hombres, por ejemplo después de perder tropa, el panel de la gente prometía muchos más de los que llegan. Ahora dice cuántos vienen por día y en cuánto se completan los peones. La gente llega igual que antes: solo estaba mal el número.",
      },
    ],
  },
  {
    id: "2026-12-29-53",
    title: "El chasqui cuenta lo que encontró",
    items: [
      {
        title: "Un parte corto cuando vuelve",
        text: "Si el chasqui que mandaste vio algo que no sabías, al volver te lo cuenta en Partes: pueblos nuevos, que crecieron, se achicaron, cambiaron de dueño o ya no están, y también puestos, toldos y misiones. Tocá un renglón y vas a ese lugar del mapa. Si no hay nada nuevo, no te llega nada. Los que salen solos siguen sin molestarte, y espiar y visitar siguen igual. Muestra lo mismo que ya veías en el mapa. La idea salió del Discord.",
        video: AT + "2026-12-29-53-hallazgos.mp4",
        poster: AT + "2026-12-29-53-hallazgos.jpg",
        alt: "En Partes, el chasqui que volvió de Monte Chico trae 4 novedades: un pueblo con otro dueño, dos nuevos y uno que creció. Se toca el primero y el mapa se abre en ese pueblo.",
      },
    ],
  },
  {
    id: "2026-12-29-52",
    title: "Mirá cómo queda antes de construir",
    items: [
      {
        title: "Ver cómo queda",
        text: "En el panel de una obra, ese botón te muestra el pueblo con el próximo nivel hecho, en su lugar. También sirve para los lugares vacíos: el campo, las afueras, los negocios y la zanja. Es solo para mirar: no gasta ni empieza nada. Tocá el pueblo para volver, o vuelve solo. Si el dibujo no cambia en ese nivel, el botón no aparece. La idea salió del Discord.",
        video: AT + "2026-12-29-52-vista.mp4",
        poster: AT + "2026-12-29-52-vista.jpg",
        alt: "En el panel de la zanja se toca Ver cómo queda. El pueblo aparece rodeado de estacas, con un cartel que dice Vista previa, y después vuelve a estar como antes.",
      },
      {
        title: "La zanja, derecha como antes",
        text: "Por unas horas, la zanja y el palo a pique del pueblo estuvieron girados y parecía que se había torcido todo. Volvieron a su forma de siempre, y las casas del borde, a su lugar. Ahora los costados tienen dos hileras de palos, para que se vean como una pared. Defienden igual, y en la batalla no cambió nada. Lo pidió un jugador en el Discord.",
        poster: AT + "2026-12-29-52-zanja.jpg",
        alt: "El mismo pueblo dos veces. A la izquierda, el cerco de estacas girado; a la derecha, como está ahora, derecho y con los costados más gruesos.",
      },
    ],
  },
  {
    id: "2026-12-29-51",
    title: "Todos tus chasquis en la posta",
    items: [
      {
        title: "Qué hace cada uno y cuánto le falta",
        text: "Tocá la posta: ahora dice cuántos chasquis tenés libres y muestra los que están en camino. De cada uno ves a qué va, adónde, si ya vuelve y cuánto le falta. También están los que salieron solos a contar algo nuevo. Tocá uno y lo ves marcado en el mapa, donde está ahora. La idea salió del Discord.",
        video: AT + "2026-12-29-51-chasquis.mp4",
        poster: AT + "2026-12-29-51-chasquis.jpg",
        alt: "El panel de la posta con la lista En camino: un correo que vuelve, dos chasquis que van a mirar un pueblo y uno que salió solo, cada uno con su tiempo. Se tocan los que van a mirar y el mapa los muestra marcados con un aro.",
      },
    ],
  },
  {
    id: "2026-12-29-50",
    title: "Recargar sin cerrar el juego",
    items: [
      {
        title: "Un botón en el menú",
        text: "Al final del menú está Recargar el juego, para cuando lo abrís desde la pantalla de inicio del celular o la tableta. Si salió una versión nueva, el mismo botón te avisa. Las novedades se siguen cargando solas en un momento tranquilo. La idea salió del Discord.",
      },
      {
        title: "Lo que estabas escribiendo se cuida",
        text: "Con un mensaje sin mandar, el juego no se recarga solo, y el botón te pregunta antes. Si no hay conexión, se queda como está. Mi cuenta ahora se pone al día al abrirla.",
      },
    ],
  },
  {
    id: "2026-12-29-49",
    title: "Tocá a los que pasan por el mapa",
    items: [
      {
        title: "De quién es ese jinete",
        text: "Tocá un jinete o una carreta en el mapa y se abre su panel: de quién es, de qué facción y, si lo ve un mangrullo tuyo, cuántos son. De los tuyos dice adónde van y cuánto falta. No se ve nada que no se viera antes.",
        poster: AT + "2026-12-29-49-jinete.jpg",
        alt: "El mapa cerca de San Lorenzo con un jinete marcado por un aro claro. En el panel dice de quién es el ejército, su facción y cuántos son. Dos lugares ricos libres tienen un aro violeta.",
      },
      {
        title: "Aro violeta: lugar libre",
        text: "Los lugares ricos que nadie trabaja ahora tienen un aro violeta. El de antes se confundía con el color de una facción.",
      },
      {
        title: "Paneles que explican mejor",
        text: "El Establo dice cuándo llega el próximo animal de cada tipo. Las minas y canteras, cuánto da y cuánto dura cada nivel. La posta, dónde leer lo que vieron los chasquis. Si la carga no entra en tus carretas, te dice qué hacer. Y si tu página quedó vieja, te pide que la recargues. Los números del juego son los mismos.",
      },
    ],
  },
  {
    id: "2026-12-29-48",
    title: "Cuando faltan peones, te enterás",
    items: [
      {
        title: "El pueblo avisa y te dice qué hacer",
        text: "Si faltan peones, el contador de gente se marca arriba. Tocalo: dice en cuánto se completan o si hacen falta más casas. El consejo del pueblo te lleva a las casas cuando son lo que falta, y ya no te manda a hacer otra obra del campo.",
        poster: AT + "2026-12-29-48-peones.jpg",
        alt: "En San Lorenzo, el contador de gente dice que faltan peones y el consejo del panel es ampliar las casas. Más abajo, una veta de plata y un mangrullo se pueden tocar.",
      },
      {
        title: "Antes de ampliar, cuántos peones pide",
        text: "Cada obra del campo dice cuántos peones más va a pedir y si te sobran, si los saca de los conchabados o si vas a producir menos.",
      },
      {
        title: "Tocá un lugar y se abre en el mapa",
        text: "En el panel del pueblo, los lugares para mandar gente a trabajar, tu gente afuera y tus puestos no respondían al tocarlos. Ahora te llevan al mapa con su panel abierto. La idea salió del Discord.",
      },
    ],
  },
  {
    id: "2026-12-29-47",
    title: "Quién pasó por tu puesto",
    items: [
      {
        title: "Los últimos diez, y por qué no pagaron",
        text: "Tu puesto de avanzada ahora cuenta quién pasó, y qué dejó o por qué pasó gratis. No dice cuántos eran ni a dónde iban, y solo lo ves vos. En Quién pasa están los que nunca pagan y a qué distancia se cobra. Los peajes son los de siempre. La idea salió del Discord.",
        poster: AT + "2026-12-29-47-puesto.jpg",
        alt: "El mapa con el puesto Posta del Sauce elegido. En el panel, Los últimos que pasaron: unas carretas que dejaron alimento y madera, jinetes de paso, una tropa que pagó el peaje y otros que pasaron gratis, con el motivo.",
      },
    ],
  },
  {
    id: "2026-12-29-46",
    title: "Lo que da cada obra, bien contado",
    items: [
      {
        title: "El panel ya descuenta los peones que faltan",
        text: "Cuando faltaban peones, la chacra, el aserradero, la mina, la cantera y la vaquería decían que daban más de lo que entraba. Ahora dicen lo que dan de verdad, y también lo que va a dar el próximo nivel con la gente que tenés. Tu pueblo produce lo mismo que antes: solo estaba mal el número.",
      },
    ],
  },
  {
    id: "2026-12-29-45",
    title: "La zanja se nota en cada nivel",
    items: [
      {
        title: "Del primer pozo al cerco entero",
        text: "Cada nivel de Zanja y palo a pique ahora se ve distinto, en el pueblo y en la batalla. Del 1 al 3, la zanja es más ancha y honda. En el 4 llegan los palos. Después son más altos y parejos, y los portones, más firmes. La idea salió del Discord.",
        video: AT + "2026-12-29-45-niveles.mp4",
        poster: AT + "2026-12-29-45-niveles.jpg",
        alt: "El mismo rincón de un pueblo, del nivel 1 al 10. Primero una zanja angosta que se ensancha, después un cerco de estacas desparejas y al final uno alto y parejo, con varas y un portón con travesaños.",
      },
      {
        title: "Sabés qué suma el próximo",
        text: "Tocá la zanja: el panel dice qué agrega el nivel que sigue y cuándo llegan los palos. Defiende y cuesta lo mismo que antes.",
      },
    ],
  },
  {
    id: "2026-12-29-44",
    title: "Chasquis que miran pueblos",
    items: [
      {
        title: "Espiar a un enemigo",
        text: "Mandá de uno a tres chasquis a un pueblo ajeno. Miran con disimulo y te traen qué edificios hay, sin el nivel, y una idea de cuánta tropa. Más chasquis cuentan mejor, pero se notan más. La chance de que los descubran se ve antes de mandarlos: sube con su mangrullo y su guardia. Si pasa, el dueño sabe que fuiste vos. La idea salió del Discord.",
        video: AT + "2026-12-29-44-espiar.mp4",
        poster: AT + "2026-12-29-44-espiar.jpg",
        alt: "En el mapa, el panel de Los Talas muestra lo que ya se espió: unos 40 a 60 soldados y sus edificios. Se elige mandar dos chasquis y salen por el camino.",
      },
      {
        title: "Visitar a un aliado",
        text: "Un chasqui también puede ir de visita y contarte los edificios de un amigo con su nivel. Cada uno decide quién lo visita, desde la posta: los de su facción pueden, salvo que diga que no. Nadie ve tu tropa ni tus recursos, y te enterás de cada visita.",
        video: AT + "2026-12-29-44-visitar.mp4",
        poster: AT + "2026-12-29-44-visitar.jpg",
        alt: "En Partes, la visita a La Aguada muestra cada edificio con su nivel. Después se abre el mapa en ese lugar.",
      },
      {
        title: "Es una foto de ese momento",
        text: "Lo que averiguan queda en Partes con su hora, solo para vos, y no se actualiza. A quien recién empieza no se lo puede espiar, y al mismo caudillo se le puede mandar una vez cada 6 horas.",
      },
    ],
  },
  {
    id: "2026-12-29-43",
    title: "Cada obra sin lo que da",
    items: [
      {
        title: "La mina ya no pide oro",
        text: "Mejorar una obra del campo ya no pide el recurso que da: la chacra no pide alimento, el aserradero no pide madera, la mina no pide oro y la cantera no pide piedra. Si te quedás sin algo, podés mejorar lo que lo da, mientras no sea una veta agotada. La idea salió del Discord.",
        video: AT + "2026-12-29-43-costos.mp4",
        poster: AT + "2026-12-29-43-costos.jpg",
        alt: "En el campo de San Lorenzo se tocan la mina, la chacra y el aserradero. En el panel, el precio de la mina no tiene oro, el de la chacra no tiene alimento y el del aserradero no tiene madera.",
      },
      {
        title: "Cuestan lo mismo en total",
        text: "Lo que se saca se reparte entre los otros recursos, así que en general vas a usar un poco más de piedra y un poco menos de oro. Las obras que ya estaban en marcha siguen igual.",
      },
    ],
  },
  {
    id: "2026-12-29-42",
    title: "Un arreglo en las batallas",
    items: [
      {
        title: "Nadie se traba en la orilla",
        text: "En el campo con río, un cañón o un soldado podía quedar trabado en la orilla, cerca de un puente, y no avanzar más. Ya no pasa. Las batallas que ya habían empezado terminan como estaban.",
      },
    ],
  },
  {
    id: "2026-12-29-41",
    title: "El juego se pone al día solo",
    items: [
      {
        title: "Las novedades llegan sin recargar",
        text: "Cuando sale una versión nueva y tenés el juego abierto, se carga sola en un momento tranquilo: nunca en una batalla ni mientras escribís. Antes, una página vieja podía mostrar errores o no dejarte entrar. Lo avisaron en el Discord.",
      },
      {
        title: "También en navegadores más viejos",
        text: "Hay versiones viejas de Chrome donde el mundo no abría. Ahora entran.",
      },
    ],
  },
  {
    id: "2026-12-29-40",
    title: "Las minas y canteras se agotan",
    items: [
      {
        title: "Cada veta tiene un final",
        text: "Las minas y canteras de tu pueblo dan para semanas, y después no dan más nada. Las que ya tenías están enteras: empiezan a contar hoy. En la sierra duran el doble que en la pampa. Tocá una y mirá cuánto queda. Antes de ampliarla ves cuánto más saca y cuánto antes se termina.",
        video: AT + "2026-12-29-40-queda.mp4",
        poster: AT + "2026-12-29-40-queda.jpg",
        alt: "Se toca una mina de San Lorenzo. El panel dice que queda el 60 por ciento de la veta y en cuántos días se agota. Más abajo, qué cambia si se amplía al nivel 6.",
      },
      {
        title: "Después, a comerciar",
        text: "Cuando se acaban el oro y la piedra, salen del comercio: cambiá lo que te sobra en tu mercado, vendé a otros caudillos y a las ciudades, o mandá gente a una veta del mapa. Los peones quedan libres. Te avisa un parte cuando queda un cuarto y otra vez cuando faltan pocos días. La madera, los campos y el ganado no se agotan.",
        video: AT + "2026-12-29-40-agotada.mp4",
        poster: AT + "2026-12-29-40-agotada.jpg",
        alt: "Se toca la mina agotada de San Lorenzo. El panel dice que ya no da nada y que sus peones quedaron libres. Con un botón se va al mercado, donde se cambia un recurso por otro.",
      },
    ],
  },
  {
    id: "2026-12-29-39",
    title: "Auxiliares por tratado",
    items: [
      {
        title: "Una nación aliada pelea con vos",
        text: "Si tenés un tratado y te tienen confianza, algunas naciones te mandan de 2 a 8 jinetes, por 25 de alimento cada uno. No cobran ni ocupan lugar. Defienden el pueblo y salen con cualquier ejército, vaya o no tu caudillo. En la batalla los reconocés por el poncho. La idea salió del Discord.",
        video: AT + "2026-12-29-39-carga.mp4",
        poster: AT + "2026-12-29-39-carga.jpg",
        alt: "Unos jinetes de poncho y lanza larga cruzan un puente al galope, siguen por la orilla del río y cargan de costado contra la fila de soldados rojos que defiende otro puente.",
      },
      {
        title: "No son tuyos, y sabés qué los haría volver",
        text: "Se vuelven a su tierra si se vence o se rompe el tratado, si te quedás sin comida o si queda la mitad de los que vinieron. Lo ves en el pueblo mientras están. Cada caído enfría un poco el trato con su nación.",
        video: AT + "2026-12-29-39-pedido.mp4",
        poster: AT + "2026-12-29-39-pedido.jpg",
        alt: "En la ficha de la gente de Salinas Grandes se toca Pedir auxiliares. Después, en el panel del pueblo, aparecen los ocho jinetes con el reloj del tratado y la lista de lo que los haría volver.",
      },
      {
        title: "Reemplazan a Pedir lanzas",
        text: "Se piden en el mismo lugar, tocando a la nación en el mapa. Los jinetes que ya habías pedido antes se quedan con vos. Para atacar con auxiliares tenés que mandar al menos la misma cantidad de soldados tuyos.",
      },
    ],
  },
  {
    id: "2026-12-29-38",
    title: "Vetas, montes y campos para trabajar",
    items: [
      {
        title: "Mandá gente a un lugar rico",
        text: "En el mapa aparecen vetas de plata y de piedra, montes tupidos, hacienda alzada y campos fértiles que no son de nadie. Tocá uno y mandá gente de tu pueblo, con soldados que la cuiden. Hay chicos, medianos y grandes, según tu comandancia, y cada caudillo puede tener uno por vez. La idea salió del Discord.",
        video: AT + "2026-12-29-38-veta.mp4",
        poster: AT + "2026-12-29-38-veta.jpg",
        alt: "El mapa se acerca a San Lorenzo, al pie de una sierra. Se toca una veta de plata, el panel dice cuánto queda y cuánto se saca por día, y salen 20 personas con 5 lanceros.",
      },
      {
        title: "Lo que sacan vuelve solo",
        text: "Cada 8 horas sale una carreta a tu pueblo, y también podés mandarla cuando quieras. Elegí lo que te falte: con el galpón lleno, la carga espera allá.",
        video: AT + "2026-12-29-38-carreta.mp4",
        poster: AT + "2026-12-29-38-carreta.jpg",
        alt: "Se toca la veta donde ya trabaja la gente del pueblo. El panel dice que queda el 72 por ciento y cuándo sale la próxima carreta. Se manda lo que hay y la carreta aparece en el camino.",
      },
      {
        title: "La sierra tiene los minerales",
        text: "La plata y la piedra se acaban para siempre, y aparece otra veta en otro lado. Las más grandes están en las sierras. El monte, la hacienda y los campos se gastan, pero vuelven a crecer en el mismo lugar.",
      },
      {
        title: "Se puede pelear por ellos",
        text: "Si otro caudillo le gana a tu guardia, se lleva lo que estaba listo para mandar y tiene 12 horas para ocupar el lugar antes que nadie. Tu gente vuelve sana. Y si ves a otro trabajando, podés hacer lo mismo.",
      },
    ],
  },
  {
    id: "2026-12-29-37",
    title: "Zanja y palo a pique",
    items: [
      {
        title: "Una defensa más para tu pueblo",
        text: "Hay una obra nueva en el pueblo. Los primeros niveles cavan una zanja alrededor de la comandancia, y desde el cuarto se suman estacas. Quien te ataca entra por un portón, despacio, o abre una brecha. Los tuyos pasan sin trabarse. Conviene tener fusileros: tiran desde atrás y las estacas los cubren.",
        video: AT + "2026-12-29-37-zanja.mp4",
        poster: AT + "2026-12-29-37-zanja.jpg",
        alt: "Lanceros amarillos rompen a mano unas estacas, al lado de una zanja, mientras sus fusileros los cubren. Del otro lado, los fusileros rojos les tiran desde atrás del cerco. Al final caen los palos y entran.",
      },
      {
        title: "Se ve en el pueblo",
        text: "Rodea las manzanas viejas y deja un portón en cada calle. Tocala para mejorarla. Pide la comandancia en nivel 2, y todos los pueblos empiezan sin ella.",
        video: AT + "2026-12-29-37-pueblo.mp4",
        poster: AT + "2026-12-29-37-pueblo.jpg",
        alt: "La vista empieza en un portón de madera, con una carreta que entra, y se aleja hasta mostrar el pueblo entero adentro de un cerco de estacas con su zanja del lado de afuera.",
      },
      {
        title: "Si te toca atacar",
        text: "Elegí tropa y tocá un tramo de estacas para abrirlo. Los lanceros lo hacen a mano y un cañón, desde lejos y mucho más rápido. Los jinetes son los que más sufren la zanja. Las batallas que ya empezaron siguen igual.",
      },
    ],
  },
  {
    id: "2026-12-29-36",
    title: "Leña para el invierno",
    items: [
      {
        title: "Los pueblos grandes gastan un poco de madera",
        text: "Los primeros 150 vecinos de cada pueblo juntan su propia leña. De ahí en más, la gente usa madera para cocinar y calentarse: poca en primavera y verano, más en otoño y el doble o más en invierno. Un pueblo de 400 vecinos gasta 13 por hora en verano y 30 en invierno. La idea salió del Discord.",
        video: AT + "2026-12-29-36-lena.mp4",
        poster: AT + "2026-12-29-36-lena.jpg",
        alt: "En San Lorenzo, en junio de 1821, se toca la gente y aparece Leña por hora: 30. Dice que es invierno, cuánto falta para la primavera y que baja a 13. Después se abre la cuenta de la madera, con la leña descontada.",
      },
      {
        title: "La estación es la de la fecha",
        text: "La fecha de arriba dice en qué mes estamos. Tocá la gente o la madera y vas a ver qué estación es, cuánto falta para la próxima y cuánto vas a gastar.",
      },
      {
        title: "Tenés unos días, y nadie se va por esto",
        text: "Los pueblos que ya existen empiezan a gastar el 2 de enero, y los nuevos, después de sus primeros 3 días. Si falta leña, viene gente un poco más despacio hasta que vuelva a haber madera. Nadie se muere ni se va, y no se frena ninguna obra.",
      },
    ],
  },
  {
    id: "2026-12-29-35",
    title: "De 1810 a 1852, de un vistazo",
    items: [
      {
        title: "La Crónica ahora tiene su línea de tiempo",
        text: "Tocá la fecha, arriba, o Crónica en el menú. La línea muestra por dónde va la partida, qué rige ahora y por cuánto tiempo. Más abajo, cada capítulo que ya se abrió dice qué cambia en el juego. De los que faltan se sabe cuándo llegan, pero no qué traen: eso sigue siendo sorpresa. La idea salió del Discord.",
        video: AT + "2026-12-29-35-linea.mp4",
        poster: AT + "2026-12-29-35-linea.jpg",
        alt: "Se toca la fecha en el pueblo y se abre un libro viejo en la Crónica. La vista se acerca a una línea que va de 1810 a 1852, con una marca en el momento de hoy y un círculo vacío por cada capítulo que falta.",
      },
    ],
  },
  {
    id: "2026-12-29-34",
    title: "Emboscadas en el monte",
    items: [
      {
        title: "Escondé a tu tropa entre los árboles",
        text: "En el norte, el Chaco y el Litoral ahora se pelea con monte: son las manchas de árboles oscuras, que también están en el minimapa. A quien entra lo ven recién a 5 pasos, y él tampoco ve más lejos. Si tira o pega, se delata. Los de a caballo y los cañones se atascan ahí, así que lo rodean salvo que los mandes. En la pampa no hay. Las batallas que ya empezaron siguen igual. La idea salió del Discord.",
        video: AT + "2026-12-29-34-monte.mp4",
        poster: AT + "2026-12-29-34-monte.jpg",
        alt: "Una fila de fusileros rojos entra en un monte oscuro y se queda quieta. Una columna de lanceros amarillos pasa por al lado sin verlos, y los fusileros le tiran desde los árboles.",
      },
    ],
  },
  {
    id: "2026-12-29-33",
    title: "La tropa de todos tus pueblos",
    items: [
      {
        title: "Fundar otro pueblo ya no duplica el ejército",
        text: "Desde ahora, con dos o más pueblos hay un límite de tropa para todos juntos. El pueblo donde entra más gente suma todos sus hombres, y cada uno de los demás, también las ciudades, suma la cuarta parte. Queremos que una sola ciudad ya alcance para jugar. Si tenés un solo pueblo, no te cambia nada.",
        poster: AT + "2026-12-29-33-limite.jpg",
        alt: "La ventana del cuartel de San Lorenzo. Dice que hay 188 soldados de 164, que nadie se va por eso pero que no se puede entrenar hasta bajar, y cuánto suma cada uno de los tres pueblos.",
      },
      {
        title: "Si hoy tenés de más, no perdés a nadie",
        text: "Le toca a quien tiene varios pueblos o ciudades con mucha tropa. Conservás a todos y los podés mover, mandar a pelear, prestar y especializar. Pero no vas a poder entrenar, ni reponer a los que caigan, hasta bajar del límite. Para sumar lugar, ampliá las casas del pueblo más grande.",
      },
      {
        title: "La cuenta está en el cuartel",
        text: "Ahí ves cuántos tenés, cuántos entran y cuánto suma cada pueblo. Cuentan los que se entrenan, los heridos, los que están de viaje o de guardia y los que prestaste. No cuentan la partida de tu caudillo ni la tropa que te prestan. Antes de fundar también ves cómo queda.",
      },
    ],
  },
  {
    id: "2026-12-29-32",
    title: "Caballos y mulas para vender",
    items: [
      {
        title: "Se venden de una provincia a otra",
        text: "En los tratos del mercado ahora entran caballos y mulas, y con ellos llegás tres veces más lejos. También los podés mandar entre tus pueblos. Van caminando, así que no ocupan carretas. Pagan peaje en oro y, si los mandaste a un pueblo tuyo, los podés hacer volver. La idea salió del Discord.",
        video: AT + "2026-12-29-32-animales.mp4",
        poster: AT + "2026-12-29-32-animales.jpg",
        alt: "En el Establo de La Aguada se toca Vender o comprar animales. En el mercado, San Lorenzo ofrece cinco mulas por novecientos de oro. Se acepta, y en el panel aparecen las mulas en camino.",
      },
      {
        title: "Tierra de mulas",
        text: "En Tucumán, Salta, Catamarca y La Rioja, por cada dos mulas que nacen, nace una más. Vale para todos los pueblos de ahí, también los que ya estaban.",
      },
      {
        title: "Si no hay con quién",
        text: "Corrientes vende caballos y Salta vende mulas, hasta 10 por día a cada caudillo. Potosí compra de los dos. Con otro caudillo siempre conviene más.",
      },
    ],
  },
  {
    id: "2026-12-29-31",
    title: "Tus ataques salen como siempre",
    items: [
      {
        title: "El juego recuerda cómo los mandás",
        text: "Si la última batalla dejaste que se resuelva sola, o tu tropa rodeó los puestos del camino, la próxima salida ya arranca así. Antes de mandar dice qué quedó elegido, y lo cambiás cuando quieras. También vale para perseguir un malón y para mover tropa entre tus pueblos. Pelear con un puesto se elige siempre a mano. Queda guardado en cada aparato. La idea salió del Discord.",
        poster: AT + "2026-12-29-31-recordar.jpg",
        alt: "El mapa con un ataque por salir de San Lorenzo. En el panel está marcado que la batalla se resuelva sola y, arriba del botón Marchar, dice: Como la última vez, la batalla se resuelve sola y rodean los puestos.",
      },
    ],
  },
  {
    id: "2026-12-29-30",
    title: "Chasquis con algo que contar",
    items: [
      {
        title: "Ya no salen por nada",
        text: "Si tu tropa cruza algo en el camino, un chasqui libre sale a contártelo solo cuando es nuevo: un lugar que no conocías, uno que cambió o uno que ya no está. Lo demás te lo cuentan al llegar, y las carretas también. Así tus chasquis quedan libres para lo que vos les pidas. Ahora la lista dice de qué tropa viene cada uno. El aviso llegó por Discord.",
        poster: AT + "2026-12-29-30-chasquis.jpg",
        alt: "El mapa con una tropa en camino. En el panel, un chasqui trae noticias de esa tropa, la que va a La Rinconada, y dice cuánto le falta para llegar.",
      },
    ],
  },
  {
    id: "2026-12-29-29",
    title: "Prestá tropa a un amigo",
    items: [
      {
        title: "Pedí soldados para defender un pueblo",
        text: "En un grupo de la charla, tocá Pedir ayuda y elegí Soldados. Los de tu facción pueden mandarte lanceros, fusileros y jinetes, hasta 55 por pueblo. Defienden con los tuyos y los dirigís vos en la batalla, pero no podés atacar con ellos. Comen de tu galpón. La idea salió del Discord.",
        video: AT + "2026-12-29-29-tropa.mp4",
        poster: AT + "2026-12-29-29-tropa.jpg",
        alt: "En la charla de un grupo se piden veinticinco soldados para La Aguada. Un amigo los manda, la tarjeta queda completa y en el panel del pueblo aparecen los que vienen y los que ya están, con cuánto tiempo se quedan.",
      },
      {
        title: "Los que mandás siguen siendo tuyos",
        text: "Les seguís pagando el sueldo y los podés llamar cuando quieras, menos en medio de una batalla. Si no, vuelven solos a las 48 horas, o antes si allá falta comida. Las bajas se reparten en proporción y tus heridos se curan en tu pueblo. Te llega un parte de cada batalla.",
      },
    ],
  },
  {
    id: "2026-12-29-28",
    title: "Los negocios",
    items: [
      {
        title: "Una calle con negocios",
        text: "Entre las casas ahora podés abrir una pulpería, una fonda, una tahona, un saladero, una curtiembre, una platería o un almacén. Dan trabajo a tus vecinos y dejan oro solos. Antes de abrir uno ves cuánto dejaría en tu pueblo.",
        video: AT + "2026-12-29-28-negocios.mp4",
        poster: AT + "2026-12-29-28-negocios.jpg",
        alt: "Un pueblo con una pulpería, una fonda y una curtiembre entre las casas. Se toca un lugar vacío y se abre la lista de negocios, con el oro que dejaría cada uno.",
      },
      {
        title: "Entran cuatro, y no se repiten",
        text: "Los lugares se abren con el mercado en 2, 4, 6 y 8. La pulpería vive de tu gente, la fonda de los caminos, y el saladero y la curtiembre compran lo que te sobra. Si precisás los brazos en el campo, cerralos un tiempo.",
      },
      {
        title: "Más rico, más tentador",
        text: "Con cada nivel el galpón esconde un poco menos de oro. Un pueblo que vive del comercio necesita buenos amigos o quien lo cuide.",
      },
    ],
  },
  {
    id: "2026-12-29-27",
    title: "La tropa sale a caballo",
    items: [
      {
        title: "Elegí cuántos caballos llevan",
        text: "Al mandar tropa podés sumar caballos de tu pueblo para los que van a pie. Si alcanza uno para cada uno, llegan al paso de los jinetes. Si no, van al paso de los de a pie. Los lanceros montados pelean a caballo: les va mejor contra fusileros y peor contra lanceros, y cada uno vale más o menos medio jinete. Los fusileros se bajan para pelear. Los caballos comen en los viajes largos y vuelven al pueblo con la tropa. El que gana se queda con la mitad de los caballos de los caídos.",
        video: AT + "2026-12-29-27-caballos.mp4",
        poster: AT + "2026-12-29-27-caballos.jpg",
        alt: "En la ventana de ataque se eligen sesenta lanceros y cuarenta caballos, y avisa que van al paso de los de a pie. Con sesenta caballos van todos montados, y la tropa sale.",
      },
      {
        title: "Tus lanceros aprenden otro oficio",
        text: "En el cuartel podés especializar lanceros: pasan a ser fusileros o jinetes pagando solo la diferencia. Para hacerse jinete, cada uno necesita además un caballo. Mientras aprenden no pelean. Los jinetes que ya tenés siguen igual, con su caballo.",
      },
    ],
  },
  {
    id: "2026-12-29-26",
    title: "Las afueras",
    items: [
      {
        title: "Ocho lugares nuevos al otro lado del pueblo",
        text: "Hacia el este ahora hay un monte, un llano y una sierra donde levantar más obras. Antes de tocar ya ves qué se puede hacer en cada lugar: aserraderos en el monte, chacras y vaquerías en el llano, minas y canteras en la sierra. En tu primer pueblo están todas esas; en los demás, depende de la tierra.",
        video: AT + "2026-12-29-26-afueras.mp4",
        poster: AT + "2026-12-29-26-afueras.jpg",
        alt: "La vista pasa del campo a las afueras del pueblo, con un monte, un llano con vacas y una sierra. Hay carteles con lo que se puede construir en cada lugar, y se abre el de un aserradero nuevo.",
      },
      {
        title: "Hay que elegir",
        text: "Cada dos niveles de comandancia se abre un lugar. Con la comandancia en 10 vas a tener cinco de los ocho, así que pensá en qué querés que se destaque tu pueblo. Cada obra necesita sus peones, y sin gente no rinde.",
      },
      {
        title: "Lo que tenías sigue igual",
        text: "Tus obras y tu tierra quedaron donde estaban. Los lugares nuevos aparecen vacíos en todos los pueblos. Arriba podés pasar de Centro a Campo y a Afueras.",
      },
    ],
  },
  {
    id: "2026-12-29-25",
    title: "Los cañones",
    items: [
      {
        title: "Para abrir una defensa",
        text: "Con la comandancia en nivel 5 podés levantar el parque de artillería, que mantiene un cañón por nivel. El cañón rompe mangrullos y edificios desde más lejos de lo que ellos tiran, y lastima a la tropa que está apretada. A cambio es caro, para salir lo tiran cuatro mulas del Establo, todo el ejército marcha a su paso, tarda en acomodarse y de cerca no se defiende: llevalo con quien lo cuide. En la batalla tocá Cañones y después el blanco. Si perdés, la mitad queda para el que gana. Contra los pueblos que recién empiezan no se pueden llevar.",
        video: AT + "2026-12-29-25-canones.mp4",
        poster: AT + "2026-12-29-25-canones.jpg",
        alt: "Cuatro cañones, con sus artilleros y sus mulas, tiran dos veces contra un mangrullo entre el humo. La segunda lo voltea.",
      },
    ],
  },
  {
    id: "2026-12-29-24",
    title: "El Cabildo",
    items: [
      {
        title: "Tus vecinos traen asuntos y vos decidís",
        text: "Desde la comandancia en nivel 3, en el panel de tu primer pueblo aparecen asuntos con dos respuestas. Las dos dejan algo bueno: elegís si te conviene más sumar recursos, gente, tropa, respeto o terminar antes una obra. Llega uno cada 20 horas y esperan hasta tres, así que si faltás dos días no perdés nada, y no contestar no tiene castigo. Vienen solo a tu primer pueblo: tener más no trae más asuntos.",
        video: AT + "2026-12-29-24-cabildo.mp4",
        poster: AT + "2026-12-29-24-cabildo.jpg",
        alt: "En el panel del pueblo, los puesteros de la plaza ofrecen oro o materiales. Se elige el oro y sube. Después unas familias piden quedarse, y la gente pasa de 462 a 474.",
      },
    ],
  },
  {
    id: "2026-12-29-23",
    title: "La tropa sale con comida",
    items: [
      {
        title: "Lejos se va con mulas",
        text: "Cerca, tus soldados van con lo puesto, como siempre. Para atacar lejos, ahora cargan comida para la ida y la vuelta, y la llevan en mulas. La ventana de salida te dice cuánta comida y cuántas mulas hacen falta, y cuántas tenés. La gastan en el camino, y lo que sobra vuelve al galpón. Si llevan de más y ganan, algunos de los vencidos se vienen a vivir a tu pueblo. Las mulas se crían en el Establo. Los ejércitos que ya estaban en camino siguen como salieron.",
        video: AT + "2026-12-29-23-provisiones.mp4",
        poster: AT + "2026-12-29-23-provisiones.jpg",
        alt: "En la ventana de salida se ve la comida y las mulas que hacen falta, y se marca llevar de más. En el camino se ve cuánta comida queda. El parte cuenta cuántos vencidos se sumaron y cuánto alimento vuelve.",
      },
    ],
  },
  {
    id: "2026-12-29-22",
    title: "El Establo",
    items: [
      {
        title: "Ahora los caballos se crían",
        text: "Cada pueblo tiene su tropilla de yeguas, caballos y mulas. El Establo se abre con la comandancia en nivel 2, y con el primer nivel llegan seis yeguas. Las yeguas crían solas, y vos elegís para qué son las crías: más yeguas, caballos o mulas. Los animales comen el pasto de tu tierra. Cuando no alcanza, comen del galpón, y si falta comida se pierden de a poco.",
        video: AT + "2026-12-29-22-establo.mp4",
        poster: AT + "2026-12-29-22-establo.jpg",
        alt: "En el corral del pueblo pastan yeguas, caballos y una cría. Se abre el Establo y se elige que nazcan más caballos.",
      },
      {
        title: "Un jinete, un caballo",
        text: "Cada jinete nuevo usa un caballo de tu pueblo, y por eso cuesta 60 de oro en vez de 120. Si lo licenciás, el caballo vuelve. En una batalla, el que gana se queda con la mitad de los caballos de los jinetes caídos. Si te quedan pocos, tu gente amansa cimarrones, aunque no tengas Establo.",
      },
      {
        title: "Tus pueblos ya tienen animales",
        text: "A los pueblos que ya estaban les dimos una tropilla de regalo, según los jinetes y la gente que tienen. Los jinetes que ya entrenaste siguen igual, con su caballo. Fijate cuántos te tocaron: tocá el lugar del Establo, en la entrada del pueblo.",
      },
    ],
  },
  {
    id: "2026-12-29-21",
    title: "Heridos y hospital",
    items: [
      {
        title: "No todos los que caen se pierden",
        text: "Desde ahora, una parte de los que caen queda herida, se repone en su pueblo y vuelve sola a la tropa. Mientras tanto come, pero no cobra ni pelea. Con un hospital se salvan más y tardan menos: se abre con la comandancia en nivel 3. Una capilla suma cuando te atacan ahí, y si perdés lejos de casa se salva menos gente. Nunca vuelve más de la mitad.",
        video: AT + "2026-12-29-21-hospital.mp4",
        poster: AT + "2026-12-29-21-hospital.jpg",
        alt: "El hospital del pueblo, con su carpa, un catre y sábanas al sol. Se abre su ventana y muestra cuántos se salvan y los siete heridos que se reponen, con su reloj.",
      },
    ],
  },
  {
    id: "2026-12-29-20",
    title: "La herrería mejora tu pueblo",
    items: [
      {
        title: "Armas, ropa y herramientas: elegí qué va primero",
        text: "En la herrería ahora podés mejorar lo que lleva tu tropa, para que pegue más o reciba menos, y las herramientas del pueblo, para sacar más alimento, madera, oro o piedra. Son tres niveles de cada cosa y se hace una a la vez. Las mejoras son de todo el pueblo, y tus soldados pelean con lo que había cuando salieron. Quién le gana a quién no cambia: contra el fusil, un lancero bien armado cae igual. La idea salió del Discord.",
        video: AT + "2026-12-29-20-mejoras.mp4",
        poster: AT + "2026-12-29-20-mejoras.jpg",
        alt: "En la herrería se toca Armas y después Arados: cada una muestra qué da, cuánto cuesta y cuánto tarda. Se elige Arados y queda en obra con su reloj.",
      },
    ],
  },
  {
    id: "2026-12-29-19",
    title: "Fundar otro pueblo es una expedición",
    items: [
      {
        title: "Se van familias enteras, y hay que mantenerlas",
        text: "Con un solo pueblo bien cuidado alcanza para jugar. Si querés otro, con la comandancia en nivel 5 mandás una expedición desde el mapa: se van 60 personas con alimento, madera, oro, piedra y cueros. Antes de que salgan ves qué pierde tu pueblo y cuánto alimento vas a tener que mandarles. El pueblo nuevo tarda 6 días en echar raíces. Si le falta comida, las familias se vuelven de a poco y nadie muere. Después rinde el 40 % de lo que rinde el primero, y cada pueblo más pide más y rinde menos. Los pueblos que ya tenés y las carretas de colonos ya preparadas o en camino siguen como antes.",
        video: AT + "2026-12-29-19-expedicion.mp4",
        poster: AT + "2026-12-29-19-expedicion.jpg",
        alt: "En el mapa se elige un lugar libre y el panel cuenta cuántos se van, qué se llevan y qué va a necesitar el pueblo nuevo. La expedición sale, y después se ve cuánto le falta a La Nueva para echar raíces.",
      },
    ],
  },
  {
    id: "2026-12-29-18",
    title: "La herrería",
    items: [
      {
        title: "Tus vecinos salen a defender el pueblo",
        text: "Hay un edificio nuevo, la herrería, que se abre con la comandancia en nivel 2. Ahí forjás lanzas, cinco por nivel. Cuando atacan el pueblo, cada hombre que está en casa toma una y pelea al lado de tu tropa, estés o no conectado. No cobran y siguen trabajando, pero valen la mitad que un lancero y no marchan. De los que caen, la mitad muere y la otra vuelve herida. Si preferís que se queden en su casa, lo elegís ahí mismo. La idea salió del Discord.",
        video: AT + "2026-12-29-18-herreria.mp4",
        poster: AT + "2026-12-29-18-herreria.jpg",
        alt: "En el pueblo, el herrero trabaja en la fragua con humo en la chimenea. Se abre la herrería, se piden cinco lanzas y quedan en la fragua con su reloj.",
      },
    ],
  },
  {
    id: "2026-12-29-17",
    title: "Sin ruido de fondo",
    items: [
      {
        title: "Se fue el viento que sonaba siempre",
        text: "Había un viento, un fogón y un murmullo que no paraban nunca y tapaban lo demás, como estática. Los sacamos. Quedan la música, con sus silencios, y los sonidos sueltos: los pájaros, los animales, las herramientas y las voces.",
      },
    ],
  },
  {
    id: "2026-12-29-16",
    title: "Los duelos tienen árbitro",
    items: [
      {
        title: "El resultado lo confirma el juego",
        text: "En los duelos, el juego sigue la pelea junto con los dos jugadores y decide quién ganó. Si a uno se le desacomoda la partida, se vuelve a poner al día y sigue peleando. Antes, en ese caso el duelo se anulaba para los dos. Se juega igual que siempre: en el menú, Practicar una batalla y después Jugar contra otra persona.",
        video: AT + "2026-12-29-16-duelos.mp4",
        poster: AT + "2026-12-29-16-duelos.jpg",
        alt: "Dos tropas pelean junto al río en un duelo. El rival se rinde y aparece el cartel de Victoria.",
      },
    ],
  },
  {
    id: "2026-12-29-15",
    title: "Que vuelvan las carretas",
    items: [
      {
        title: "¿Las mandaste al pueblo equivocado?",
        text: "Las carretas que van de un pueblo tuyo a otro ahora se pueden hacer volver. En la lista En camino, tocá Que vuelvan: traen toda la carga y tardan lo que llevaban de viaje. También sirve para los colonos, para los víveres y para quienes van a levantar un mangrullo o un puesto. Un envío programado sigue saliendo a su hora. Lo que ya acordaste con otro en el mercado llega igual. La idea salió del Discord.",
        video: AT + "2026-12-29-15-vuelta.mp4",
        poster: AT + "2026-12-29-15-vuelta.jpg",
        alt: "Una carreta va por el mapa de San Lorenzo a La Aguada. Se toca Que vuelvan, se confirma, y la carreta pega la vuelta a mitad de camino.",
      },
    ],
  },
  {
    id: "2026-12-29-14",
    title: "El respeto de tu caudillo",
    items: [
      {
        title: "Si te respetan, te siguen",
        text: "Tu caudillo ahora gana respeto: por pelear parejo, por tratar bien a los pueblos vecinos, por la limosna y por ayudar a las ciudades. No pega más fuerte, pero lo empieza a seguir una partida. Con 25 de respeto se le suman bandoleros vencidos, y con 60, jinetes de una nación amiga con tratado. Son hasta 12, comen y cobran como los demás, y solo salen con él. Tocá a tu caudillo en el panel del pueblo. La idea salió del Discord.",
        video: AT + "2026-12-29-14-respeto.mp4",
        poster: AT + "2026-12-29-14-respeto.jpg",
        alt: "En el panel del pueblo se toca al caudillo y se abre su ficha: la barra de respeto, los bandoleros y los jinetes que lo siguen, y sus batallas.",
      },
    ],
  },
  {
    id: "2026-12-29-13",
    title: "Pedile ayuda a tu grupo",
    items: [
      {
        title: "Una mano entre amigos",
        text: "En la charla de un grupo ahora tenés Pedir ayuda. Elegís qué te falta, cuánto y para qué pueblo, y queda una tarjeta que ven solo los de tu facción. Desde ahí cada uno manda lo que quiera, con las carretas de su mercado. El pedido cuenta dónde queda ese pueblo y nada más de tu mapa. Dura dos días, y en un día podés recibir hasta lo que tus pueblos producen en seis horas. La idea salió del Discord.",
        video: AT + "2026-12-29-13-ayuda.mp4",
        poster: AT + "2026-12-29-13-ayuda.jpg",
        alt: "En un grupo de la charla se toca Pedir ayuda y se eligen 800 de madera. Aparece la tarjeta del pedido y la barra se llena cuando un amigo manda sus carretas.",
      },
    ],
  },
  {
    id: "2026-12-29-12",
    title: "El mangrullo cuenta a los que vienen",
    items: [
      {
        title: "Para saber cuántos son, mirá desde arriba",
        text: "Cuando viene un ejército, el aviso dice cuántos hombres trae solo si lo ves desde un mangrullo tuyo o de un aliado. Si no, sabés que vienen y cuándo llegan, pero no cuántos. Además, hay tres reglas más parejas para todos. Con un pueblo fundado, la habilidad del caudillo se cambia una vez cada 7 días, y el primer cambio es libre. La charla de tu facción es solo para quienes ya fundaron un pueblo. Y las denuncias de cuentas recién creadas no alcanzan para ocultar un mensaje.",
        video: AT + "2026-12-29-12-mangrullo.mp4",
        poster: AT + "2026-12-29-12-mangrullo.jpg",
        alt: "Un ejército marcha hacia el pueblo y el aviso dice que con un mangrullo sabrías cuántos son. Termina la obra del mangrullo y el aviso pasa a decir 42 hombres.",
      },
    ],
  },
  {
    id: "2026-12-29-11",
    title: "La madera ya no traba todo",
    items: [
      {
        title: "Cada obra pide algo distinto",
        text: "Casi todas las obras pedían más madera que otra cosa, y sin madera no podías hacer nada. Ahora está repartido: la vaquería no lleva madera, y la chacra y el cuartel llevan menos. A cambio, piden más oro y piedra. Ninguna obra cuesta más que antes en total, y lo que ya tenés no cambia. Si te sobran aserraderos, cambiá la madera en el mercado. La idea salió del Discord.",
        video: AT + "2026-12-29-11-madera.mp4",
        poster: AT + "2026-12-29-11-madera.jpg",
        alt: "En el campo se abre una vaquería: pide alimento, oro y piedra, nada de madera. Al construirla queda en obra.",
      },
    ],
  },
  {
    id: "2026-12-29-10",
    title: "Dos obras al mismo tiempo",
    items: [
      {
        title: "La segunda obra ya no espera a la primera",
        text: "Había un error: podías encargar dos obras, pero la segunda recién arrancaba al terminar la otra. Ahora avanzan juntas, y las que estaban esperando ya arrancaron. Solo dos niveles del mismo edificio van uno después del otro. Además, cada obra pide 3 peones por nivel en vez de 4: podés tener más tropa sin que el campo rinda menos, o te queda más gente para conchabar. El aviso del error llegó por el Discord.",
        video: AT + "2026-12-29-10-obras.mp4",
        poster: AT + "2026-12-29-10-obras.jpg",
        alt: "Se amplían la comandancia y una chacra, una detrás de la otra. En el panel del pueblo quedan las dos en obra, cada una con su propio reloj corriendo.",
      },
    ],
  },
  {
    id: "2026-12-29-9",
    title: "Tu pueblo crece solo",
    items: [
      {
        title: "Más gente, más casas, y todo se ve mejor de lejos y de cerca",
        text: "Cuando llega gente se levantan casas nuevas y las calles se estiran: ranchos en las orillas, azoteas y tejas cerca de la plaza, con sus hornos, parrales y corrales. En la calle ves más vecinos, y a los chicos jugando. Si la gente se va, quedan casas vacías. Además podés alejarte más en el pueblo y acercarte más en el mapa. La idea del zoom salió del Discord.",
        video: AT + "2026-12-29-9-barrio.mp4",
        poster: AT + "2026-12-29-9-barrio.jpg",
        alt: "El mismo pueblo pasa de 25 a 770 habitantes: aparecen casas y calles alrededor de la plaza mientras la vista se aleja.",
      },
    ],
  },
  {
    id: "2026-12-29-8",
    title: "Tratos solo para tu facción",
    items: [
      {
        title: "Elegí a quién le ofrecés",
        text: "Al proponer un trato en el mercado, ahora podés elegir Solo tu facción. Lo ven y lo aceptan nada más que los de tu lado, desde el doble de lejos que los demás. En la lista, los pueblos de tu facción van primero. La idea salió del Discord.",
        video: AT + "2026-12-29-8-faccion.mp4",
        poster: AT + "2026-12-29-8-faccion.jpg",
        alt: "En el mercado se abre la lista de a quién ofrecerle un trato y se elige Solo tu facción. Al proponerlo, queda en Lo que ofrecés como Solo para tu facción.",
      },
    ],
  },
  {
    id: "2026-12-29-7",
    title: "Niebla y lomas en la batalla",
    items: [
      {
        title: "Desde arriba se ve mejor",
        text: "En la batalla ahora ves lo que ven los tuyos: el resto queda bajo la niebla, y el otro bando tampoco te ve. Mandá jinetes a mirar. Y buscá las lomas: desde arriba tu gente ve más lejos, y los fusiles pegan más a los de abajo. Subir cuesta un poco. La idea salió del Discord.",
        video: AT + "2026-12-29-7-loma.mp4",
        poster: AT + "2026-12-29-7-loma.jpg",
        alt: "La tropa sube a una loma de las sierras. Al llegar arriba la niebla se abre, aparecen los enemigos que venían del otro lado y se arma la pelea en lo alto.",
      },
    ],
  },
  {
    id: "2026-12-29-6",
    title: "El sonido en el iPhone",
    items: [
      {
        title: "Que suene aunque esté en silencio",
        text: "Si tu iPhone o iPad tiene puesto el silencio, el juego también se calla. Ahora podés elegir: abrí el menú y tocá Sonar con el teléfono en silencio. Además, después de una llamada o de bloquear la pantalla, el sonido vuelve al tocar el juego.",
        video: AT + "2026-12-29-6-sonido.mp4",
        poster: AT + "2026-12-29-6-sonido.jpg",
        alt: "En el menú del juego se toca Sonar con el teléfono en silencio y el botón queda encendido.",
      },
    ],
  },
  {
    id: "2026-12-29-5",
    title: "Tu nombre trae gente",
    items: [
      {
        title: "Por qué crece un pueblo",
        text: "Hasta ahora contaban solo el lugar y la comida. Desde hoy llega más gente si te conocen bien en las ciudades, te llevás bien con la Iglesia y los pueblos originarios, tenés capilla, sobra el alimento y hay tropa cuidando. Atacar y ofender la espanta. Y nacen chicos: cuantas más mujeres, más nacen. Tocá la gente, arriba, y mirá cuánto suma cada cosa y cómo mejorarla. La idea salió del Discord.",
        video: AT + "2026-12-29-5-gente.mp4",
        poster: AT + "2026-12-29-5-gente.jpg",
        alt: "Se toca la gente, arriba, y el panel muestra qué trae gente al pueblo: cuánto suman el alimento, la tropa, las ciudades y la Iglesia.",
      },
    ],
  },
  {
    id: "2026-12-29-4",
    title: "La charla se lee mejor",
    items: [
      {
        title: "Mensajes separados y una marca en los nuevos",
        text: "Una línea fina separa los mensajes, y si alguien manda varios seguidos, su nombre va una sola vez. Cuando volvés a una charla, un papel con sello de lacre te marca dónde dejaste de leer. Se queda ahí mientras leés y se va cuando contestás o salís. La idea salió del Discord.",
        video: AT + "2026-12-29-4-charla.mp4",
        poster: AT + "2026-12-29-4-charla.jpg",
        alt: "Al volver a la charla, una tira de papel viejo con un sello de lacre dice Mensajes nuevos, y debajo están los cuatro que faltaba leer. Al contestar, la marca se va.",
      },
    ],
  },
  {
    id: "2026-12-29-3",
    title: "Escondé el panel y mirá más pueblo",
    items: [
      {
        title: "Una flecha para el panel",
        text: "Tocá la flecha del borde, o la P en el teclado, y el panel se esconde: queda más lugar para el pueblo, el campo y el mapa. Vuelve con la ficha de lo que toques y se va al cerrarla. Si te atacan o hay una batalla para dirigir, la flecha te avisa. La idea salió del Discord.",
        video: AT + "2026-12-29-3-panel.mp4",
        poster: AT + "2026-12-29-3-panel.jpg",
        alt: "Se toca la flecha del borde y el panel de la derecha se esconde: el pueblo pasa al centro y ocupa toda la pantalla. Al tocar el cuartel, el panel vuelve con su ficha, y al cerrarla se esconde otra vez.",
      },
    ],
  },
  {
    id: "2026-12-29-2",
    title: "Quién trabaja en tu pueblo",
    items: [
      {
        title: "La cuenta de los conchabados",
        text: "Cada obra pide 4 peones por nivel, y solo se conchaba a quien sobra. Ahora la obra te dice cuántos pueden trabajar, cuántos piden las obras y cuántos quedan. La marca de la barra es hasta donde alcanza la gente de hoy, y si lo que falta es lugar, un botón te lleva a las casas. Lo pidió un jugador, en Discord.",
        video: AT + "2026-12-29-2-conchabados.mp4",
        poster: AT + "2026-12-29-2-conchabados.jpg",
        alt: "En una chacra se lee cuánta gente sobra para conchabar. Se mueve la barra hasta la marca y el rinde sube.",
      },
      {
        title: "Si la provincia está llena, la de al lado",
        text: "Al fundar tu primer pueblo ves qué provincias no tienen lugar. Si elegís una de esas, el juego te ofrece el lugar libre más cercano en otra.",
      },
    ],
  },
  {
    id: "2026-12-29-1",
    title: "Grupos para hablar con los tuyos",
    items: [
      {
        title: "Una charla cerrada",
        text: "En la charla, el botón de las dos personas arma un grupo: le ponés nombre e invitás por nombre de usuario. Entra solo quien acepta, y cada uno lee desde que entró. Pueden ser hasta 20 y de cualquier facción. No comparte el mapa ni los recursos de nadie. Fue idea de un jugador, en Discord.",
        video: AT + "2026-12-29-1-grupos.mp4",
        poster: AT + "2026-12-29-1-grupos.jpg",
        alt: "En la charla se arma el grupo Los del Paraná y se invita a BetoVega. Beto acepta y los dos arreglan ahí por dónde mandar la caballería.",
      },
    ],
  },
  {
    id: "2026-12-28-20",
    title: "Formaciones para la batalla",
    items: [
      {
        title: "Línea, abierta o cerrada",
        text: "Contra fusiles y torres, abrí a tu gente, sobre todo a los fusileros: reciben menos daño, pero los jinetes les pegan más. Contra jinetes, cerrá filas a pie: aguantan mejor, marchan lento y sufren a los fusiles. Si no sabés, Línea. Formarse lleva unos segundos, así que hacelo antes del choque. También es idea de un jugador, en Discord.",
        video: AT + "2026-12-28-20-formaciones.mp4",
        poster: AT + "2026-12-28-20-formaciones.jpg",
        alt: "En una batalla los fusileros pasan a Abierta y se separan; los lanceros pasan a Cerrada y se juntan hombro con hombro.",
      },
    ],
  },
  {
    id: "2026-12-28-19",
    title: "Buenos Aires llega hasta Bahía Blanca",
    items: [
      {
        title: "Más lugar en el sur",
        text: "Quedaba poco lugar para fundar en Buenos Aires. Ahora la provincia sigue por la costa hasta Bahía Blanca, donde hubo un fuerte desde 1828, y entran unos 80 pueblos más. Nada de lo que ya estaba se movió. Buena parte es tierra de los pampas: si mandás colonos ahí, se ofenden, y la ficha te avisa antes.",
        video: AT + "2026-12-28-19-bahia.mp4",
        poster: AT + "2026-12-28-19-bahia.jpg",
        alt: "El mapa baja desde Buenos Aires por la costa hasta Bahía Blanca, donde ahora termina la provincia. Se toca una casilla libre y su ficha dice que es de Buenos Aires.",
      },
    ],
  },
  {
    id: "2026-12-28-18",
    title: "Hacete un nombre comerciando",
    items: [
      {
        title: "Reputación y casas de comercio",
        text: "Cada ciudad vende algo suyo, como la cal de Paraná o la plata de Potosí, y compra lo que le falta. Mandale carretas o ayudala en una crisis: cuanto más te conocen, mejor te pagan. Con 60 de reputación abrís una casa de comercio, que junta lo típico de esa ciudad para que lo traigan tus carretas. Si la atacás, la perdés. Está en la ficha de cada ciudad y en el mercado. Fue idea de un jugador.",
        video: AT + "2026-12-28-18-comercio.mp4",
        poster: AT + "2026-12-28-18-comercio.jpg",
        alt: "En la ficha de Paraná se abre la reputación, que es de 72. Se mandan 961 de alimento a cambiar por cal y las carretas salen. Después se abre la casa de comercio, con 2.943 guardados y un envío cada 12 horas.",
      },
    ],
  },
  {
    id: "2026-12-28-17",
    title: "Más mando en la batalla",
    items: [
      {
        title: "Grupos, posturas y avanzar peleando",
        text: "Guardá tu tropa en grupos y llamala con un toque. Elegí si persigue, defiende su lugar, no se mueve o no abre fuego. Y con Avanzar marcha peleando con lo que encuentre. Está todo en Cómo jugar. La idea la trajo un jugador en Discord.",
        video: AT + "2026-12-28-17-mando.mp4",
        poster: AT + "2026-12-28-17-mando.jpg",
        alt: "En una batalla se guardan los lanceros y los fusileros en dos grupos. Los fusileros quedan en Mantener; los lanceros reciben la orden de avanzar peleando y marchan hacia el enemigo.",
      },
    ],
  },
  {
    id: "2026-12-28-16",
    title: "Coordenadas y buscador en el mapa",
    items: [
      {
        title: "Poné un lugar y el mapa va ahí",
        text: "Cada casillero tiene ahora su X y su Y: los números están en los bordes del mapa. En el buscador ponés las coordenadas, como 120, 85, o el nombre de un lugar que conozcas, y con Enter el mapa se centra ahí. Al tocar un casillero ves sus coordenadas, y con otro toque las copiás para pasárselas a alguien. La idea la trajo un jugador en el Discord.",
        video: AT + "2026-12-28-16-mapa.mp4",
        poster: AT + "2026-12-28-16-mapa.jpg",
        alt: "En el buscador de arriba se escribe cordoba y el mapa se centra en esa ciudad. Después se escribe 136, 197 y el mapa va a ese casillero, con sus números marcados en los bordes.",
      },
    ],
  },
  {
    id: "2026-12-28-15",
    title: "A las ciudades también les pasan cosas",
    items: [
      {
        title: "Hambrunas, epidemias, motines y ferias",
        text: "Las ciudades históricas ahora tienen problemas propios, sea quien sea que las gobierne. Se anuncian un día antes en el mapa y, mientras duran, se defienden con menos tropa. Podés mandar carretas con alimento u oro: si entre todos juntan lo que falta, termina antes. En las ferias se cambia mejor. Fue idea de un jugador, en Discord.",
        video: AT + "2026-12-28-15-ciudades.mp4",
        poster: AT + "2026-12-28-15-ciudades.jpg",
        alt: "En el mapa, Buenos Aires tiene la marca de una hambruna. Al tocarla se ve cuánto falta para que termine y cuánto juntaron. Se mandan 700 de alimento desde Santa Fe y las carretas salen por el camino.",
      },
    ],
  },
  {
    id: "2026-12-28-14",
    title: "Traé a tus amigos",
    items: [
      {
        title: "Un link para arrancar juntos",
        text: "En el menú, Invitar amigos te da tu link. Quien cree su cuenta con él puede sumarse a tu facción y fundar al lado de tu pueblo. Cuando sigue jugando a la semana y ya tiene dos pueblos, sumás para el título de Reclutador, y con cinco, el de Padrino de la causa. Son honores: no dan recursos ni tropa. Fue idea de un jugador, en el Discord.",
        video: AT + "2026-12-28-14-invitar.mp4",
        poster: AT + "2026-12-28-14-invitar.jpg",
        alt: "En el menú se toca Invitar amigos y se copia el link. Quien entra con él ve que Juan lo invitó, y su pueblo, Las Flores, queda al lado de Rincón.",
      },
    ],
  },
  {
    id: "2026-12-28-13",
    title: "Quiénes viven en tus pueblos",
    items: [
      {
        title: "Edades, sueldos y comida",
        text: "Ahora se ve cuántas mujeres, hombres, chicos y mayores hay. La tropa sale de los hombres de 18 a 49 años. Los peones también cobran, y si falta comida la gente muere. Hay más lugar y tus pueblos ya se llenaron: no perdiste tropa ni recursos. Por 48 horas nadie pasa hambre ni se va. Tocá la gente, arriba, para ver las cuentas.",
        video: AT + "2026-12-28-13-edades.mp4",
        poster: AT + "2026-12-28-13-edades.jpg",
        alt: "En el panel de la gente de Rincón se ve una pirámide con las mujeres a la izquierda y los hombres a la derecha, y la tropa marcada con rayas. Después se abre el cuartel con los hombres que quedan para reclutar.",
      },
    ],
  },
  {
    id: "2026-12-28-12",
    title: "Toda tu tropa en una lista",
    items: [
      {
        title: "Quiénes son y dónde están",
        text: "Al lado de los recursos de todos tus pueblos ahora está la tropa: cuántos lanceros, fusileros, jinetes y carretas de colonos hay en cada uno, cuántos se están entrenando, cuántos están en camino y dónde quedó tu caudillo. Tocá un pueblo para ir. También la pidieron en el Discord.",
        video: AT + "2026-12-28-12-tropa.mp4",
        poster: AT + "2026-12-28-12-tropa.jpg",
        alt: "En el panel de Rincón se abre la tabla de recursos de tres pueblos y se pasa a la de tropa. Al tocar San Roque, el juego va a ese pueblo.",
      },
    ],
  },
  {
    id: "2026-12-28-11",
    title: "Avisos en el celular",
    items: [
      {
        title: "Enterate con el juego cerrado",
        text: "Ahora el juego te puede avisar cuando sale un ataque hacia un pueblo tuyo, termina una obra o se llena el galpón. Se activa en el menú, en Avisos en el celular, y elegís cuáles recibir. En iPhone, primero agregá el juego a la pantalla de inicio. Fue idea de un jugador, en Discord.",
        video: AT + "2026-12-28-11-avisos.mp4",
        poster: AT + "2026-12-28-11-avisos.jpg",
        alt: "En el menú se toca Avisos en el celular, se activan y quedan marcados ataques, obras y galpones. Después se desmarca galpones.",
      },
    ],
  },
  {
    id: "2026-12-28-10",
    title: "Carretas que salen solas",
    items: [
      {
        title: "Envíos programados entre tus pueblos",
        text: "En el mercado, al mandar recursos a otro pueblo tuyo, elegí cada cuántas horas se repite, o a qué hora sale todos los días. Siguen saliendo aunque cierres el juego. No mandan lo que allá no entra ni lo que tu gente necesita para comer, y los cancelás cuando quieras. Fue idea de un jugador en el Discord.",
        video: AT + "2026-12-28-10-envios.mp4",
        poster: AT + "2026-12-28-10-envios.jpg",
        alt: "En el mercado de Rincón se eligen 500 de madera para San Roque y Cada 4 horas. Se toca Programar y el envío queda en la lista, con lo que falta para el próximo.",
      },
    ],
  },
  {
    id: "2026-12-28-9",
    title: "Los recursos de todos tus pueblos",
    items: [
      {
        title: "Cuánto tenés y cómo traerlo",
        text: "El panel del pueblo suma lo que hay en todos los tuyos. Tocalo para ver cuánto tiene y produce cada uno. Y si te falta algo para una obra, ahí mismo elegís desde qué pueblo traerlo y ves cuánto tardan las carretas. El pueblo que manda necesita un mercado. La idea la trajo un jugador en el Discord.",
        video: AT + "2026-12-28-9-recursos.mp4",
        poster: AT + "2026-12-28-9-recursos.jpg",
        alt: "En el panel de Rincón se abre la tabla con los recursos de tres pueblos. Después, en las casas, se toca Traer y salen las carretas de San Roque con la madera y la piedra que faltan.",
      },
    ],
  },
  {
    id: "2026-12-28-8",
    title: "La Iglesia, un poder sin ejército",
    items: [
      {
        title: "Misiones, visitas y una capilla",
        text: "Hay conventos, santuarios y ruinas de verdad para encontrar en el mapa. Visitalos con un chasqui y dales limosna. Si se llevan bien, te piden una parcela para una capilla: cura heridos, repone antes a tu caudillo y avisa de los malones con más tiempo. Podés decir que no.",
        video: AT + "2026-12-28-8-iglesia.mp4",
        poster: AT + "2026-12-28-8-iglesia.jpg",
        alt: "En el pueblo de Rincón se toca el cartel de la capilla. En la ficha del Convento de San Carlos se cede la parcela y empieza la obra al frente de la iglesia.",
      },
    ],
  },
  {
    id: "2026-12-28-7",
    title: "Tus pueblos ahora tienen gente",
    items: [
      {
        title: "Aldeanos, conchabados y soldados",
        text: "Los soldados salen de tus aldeanos y cobran en oro. Con los que sobran podés conchabar gente en una obra, que es tomarla a sueldo para que rinda más. Si reclutás de más, faltan brazos en el campo. Ya tenés tus pueblos llenos, y por 48 horas nadie se va por falta de paga. Tocá la gente, arriba, para ver las cuentas.",
        video: AT + "2026-12-28-7-gente.mp4",
        poster: AT + "2026-12-28-7-gente.jpg",
        alt: "En la chacra de Rincón se suman conchabados y se ve cuánto alimento más dan y cuánto oro cobran. Después se abre el panel de la gente.",
      },
    ],
  },
  {
    id: "2026-12-28-6",
    title: "Mové tu tropa de un pueblo a otro",
    items: [
      {
        title: "Mandar y traer tropa",
        text: "En el panel del pueblo, Mandar tropa la lleva a otro pueblo o ciudad tuya, y Traer tropa la junta donde estás. Se queda ahí y sale a pelear desde ahí. Si te arrepentís en el camino, la hacés volver.",
        video: AT + "2026-12-28-6-tropa.mp4",
        poster: AT + "2026-12-28-6-tropa.jpg",
        alt: "En el panel de Rincón se toca Mandar tropa, se eligen los lanceros y el caudillo, y salen hacia San Roque. Se ve cuánto les falta para llegar.",
      },
    ],
  },
  {
    id: "2026-12-28-5",
    title: "Doce capítulos más",
    items: [
      {
        title: "La Crónica se cuenta más a fondo",
        text: "Se suman Juana Azurduy, Tucumán y Salta, Maipú, la expedición al Perú, los Treinta y Tres Orientales, Camila O’Gorman y otros seis. Ahora se abre uno cada tres días, y varios traen su propio cambio.",
        video: AT + "2026-12-28-5-capitulos.mp4",
        poster: AT + "2026-12-28-5-capitulos.jpg",
        alt: "El libro abierto en el capítulo de Juana Azurduy. Se da vuelta la página y aparece otra lámina con su texto.",
      },
    ],
  },
  {
    id: "2026-12-28-4",
    title: "La historia cambia la partida",
    items: [
      {
        title: "Cada capítulo cambia algo",
        text: "Dura lo que dura el capítulo y es igual para todos: con el cruce de los Andes se marcha más rápido en Cuyo, con el bloqueo la pulpería paga peor. Lo dice la última página de cada capítulo.",
        video: AT + "2026-12-28-4-capitulo.mp4",
        poster: AT + "2026-12-28-4-capitulo.jpg",
        alt: "El libro abierto en el bloqueo francés. En la última página dice que la pulpería da un 20 % menos y pasan más contrabandistas.",
      },
      {
        title: "El Restaurador y la Coalición",
        text: "En el último tercio de la temporada, la facción que va primera se queda con la aduana, como Rosas. Las otras cuatro se pueden unir en su contra desde el Marcador.",
        video: AT + "2026-12-28-4-restaurador.mp4",
        poster: AT + "2026-12-28-4-restaurador.jpg",
        alt: "En el marcador, debajo de los puntos, se ve qué facción tiene la aduana. Se toca Sumarme y el caudillo entra en la Coalición.",
      },
    ],
  },
  {
    id: "2026-12-28-3",
    title: "Importa qué tropa mandás",
    items: [
      {
        title: "Lancero, jinete y fusilero",
        text: "A igual costo, el lancero le gana al jinete, el jinete al fusilero y ahora el fusilero al lancero. Cuenta también cuando no va nadie. El cuartel te dice quién le gana a quién.",
        video: AT + "2026-12-28-3-tropa.mp4",
        poster: AT + "2026-12-28-3-tropa.jpg",
        alt: "El cuartel explica a quién le gana cada tropa. Después, una batalla con los fusileros tirando desde atrás.",
      },
    ],
  },
  {
    id: "2026-12-28-2",
    title: "Las facciones tienen marcador",
    items: [
      {
        title: "Cada ciudad suma para tu facción",
        text: "Gobernar una ciudad histórica da de 1 a 5 puntos por día, y los últimos tres días, desde Caseros, el triple. Tocá Marcador para ver quién va ganando.",
        video: AT + "2026-12-28-2-marcador.mp4",
        poster: AT + "2026-12-28-2-marcador.jpg",
        alt: "Se abre el marcador: las cinco facciones con sus puntos y sus ciudades, y debajo los caudillos que más puntos dieron.",
      },
    ],
  },
  {
    id: "2026-12-28",
    title: "La historia, contada por un viejo",
    items: [
      {
        title: "Un abuelo te lee la Crónica",
        text: "Los capítulos ya tienen voz, y las palabras aparecen a medida que las dice. Subí el volumen y abrí Crónica en el menú. Con el botón Voz lo hacés callar.",
        video: AT + "2026-12-28-voz.mp4",
        poster: AT + "2026-12-28-voz.jpg",
        alt: "El libro abierto en mayo de 1810: junto a la lámina, las palabras van apareciendo al ritmo de la voz.",
      },
    ],
  },
  {
    id: "2026-12-27-5",
    title: "Los pueblos originarios",
    items: [
      {
        title: "Quince naciones en su tierra",
        text: "Cada una tiene su territorio, sus aliadas y sus rivales. Con obsequios, trueques y tratados se hace la paz. En sus toldos no se saquea ni se conquista.",
        video: AT + "2026-12-27-5-pueblos.mp4",
        poster: AT + "2026-12-27-5-pueblos.jpg",
        alt: "Se toca la tierra de los ranqueles en el mapa y se abre su ficha, con su historia, cómo están con vos y lo que podés acordar.",
      },
      {
        title: "Los malones se ven venir",
        text: "Salen de los toldos y cruzan el mapa. Los avistan tus mangrullos, tus puestos y tus aliados. Si se llevan algo, perseguilos. Hay tres días de tregua para empezar.",
        video: AT + "2026-12-27-5-malon.mp4",
        poster: AT + "2026-12-27-5-malon.jpg",
        alt: "Un malón ranquel sale de los toldos y avanza por el mapa hacia un pueblo. Otro vuelve con lo que se llevó.",
      },
    ],
  },
  {
    id: "2026-12-27-4",
    title: "Niebla, caminos y chasquis",
    items: [
      {
        title: "El mapa tiene niebla",
        text: "Solo ves lo que alguien tuyo tiene cerca. Lo que ya conocías queda anotado, más apagado y con la fecha, y no cambia hasta que vuelvas a mirar.",
        video: AT + "2026-12-27-4-niebla.mp4",
        poster: AT + "2026-12-27-4-niebla.jpg",
        alt: "El mapa se recorre desde un pueblo hacia el río: alrededor del pueblo se ve claro y más allá todo queda bajo la niebla.",
      },
      {
        title: "Todos van por algún lado",
        text: "Hay caminos, postas, vados y pasos de montaña. Antes de mandar a alguien ves la ruta. Los chasquis salen de la posta: miran un lugar y traen noticias.",
        video: AT + "2026-12-27-4-ruta.mp4",
        poster: AT + "2026-12-27-4-ruta.jpg",
        alt: "Un ejército y un chasqui salen del mismo pueblo y avanzan por su ruta, dibujada en el mapa.",
      },
      {
        title: "Mangrullos y puestos de avanzada",
        text: "El mangrullo ve lejos mientras tenga gente y comida. El puesto, sobre un camino, cobra peaje, deja pasar gratis o cierra el paso. Las reglas las ponés vos.",
        video: AT + "2026-12-27-4-puesto.mp4",
        poster: AT + "2026-12-27-4-puesto.jpg",
        alt: "Se toca un puesto de avanzada y se abre su ficha, con los víveres que le quedan y cuánto paga cada uno que pasa.",
      },
    ],
  },
  {
    id: "2026-12-27-3",
    title: "Un mapa nuevo, con relieve",
    items: [
      {
        title: "El mapa, nítido a cualquier distancia",
        text: "Los Andes, las sierras, los ríos y las islas del Delta están donde van, hechos con datos reales del terreno. Acercate todo lo que quieras.",
        video: AT + "2026-12-27-3-mapa.mp4",
        poster: AT + "2026-12-27-3-mapa.jpg",
        alt: "El mismo lugar antes y ahora: el mapa borroso pasa a tener ríos, islas y relieve nítidos al acercarse.",
      },
    ],
  },
  {
    id: "2026-12-27-2",
    title: "Más campo, mercado y un libro de historia",
    items: [
      {
        title: "Diez obras en el campo",
        text: "Tu pueblo conserva todo lo que tenía y suma seis lugares. Construí otra chacra, otra mina o una vaquería, que da los cueros para los jinetes.",
        video: AT + "2026-12-27-2-campo.mp4",
        poster: AT + "2026-12-27-2-campo.jpg",
        alt: "El campo de un pueblo con cuatro obras y seis lugares libres. Después, el mismo campo con las diez obras construidas y dos vaquerías.",
      },
      {
        title: "Cada tierra da lo suyo",
        text: "Antes de fundar ves qué chance tiene el lugar de dar cada cosa. En las tierras ricas, marcadas en el mapa, casi todo sale de una sola.",
        video: AT + "2026-12-27-2-tierras.mp4",
        poster: AT + "2026-12-27-2-tierras.jpg",
        alt: "En el mapa se tocan dos tierras ricas distintas y el tablero muestra la chance de cada obra en ese lugar.",
      },
      {
        title: "El mercado hace tratos",
        text: "Mandá carretas de un pueblo tuyo a otro. Con el mercado en nivel 3 hacés tratos con tus vecinos, y con los de tu facción desde más lejos.",
        video: AT + "2026-12-27-2-mercado.mp4",
        poster: AT + "2026-12-27-2-mercado.jpg",
        alt: "En el mercado se acepta un trato de 500 de madera por 300 cueros. Después salen 800 cueros para otro pueblo propio.",
      },
      {
        title: "Una charla con más vida",
        text: "Tocá un mensaje para reaccionar o responder en su hilo. Con @ llamás a alguien. En los ajustes elegís quién te puede nombrar y escribir.",
        video: AT + "2026-12-27-2-charla.mp4",
        poster: AT + "2026-12-27-2-charla.jpg",
        alt: "Se reacciona a un mensaje, llega una respuesta con @, se contesta en el hilo y se abren los ajustes de la charla.",
      },
      {
        title: "La historia, capítulo a capítulo",
        text: "La partida arranca en mayo de 1810 y llega a 1852 en noventa días. Cada pocos días se abre un capítulo. Tocá la fecha para leer la crónica.",
        video: AT + "2026-12-27-2-libro.mp4",
        poster: AT + "2026-12-27-2-libro.jpg",
        alt: "Un libro antiguo abierto en el capítulo de Artigas: el texto aparece de a poco, se da vuelta la página y se ve otra lámina.",
      },
    ],
  },
  {
    id: "2026-12-27",
    title: "Gente a escala y viajes a la vista",
    items: [
      {
        title: "La gente, a escala",
        text: "Vecinos, tropa, animales y carretas ahora tienen el tamaño que corresponde al lado de las casas.",
        video: AT + "2026-12-27-escala.mp4",
        poster: AT + "2026-12-27-escala.jpg",
        alt: "La misma plaza antes y ahora: la gente pasa de ser casi tan alta como las casas a verse chica al lado de ellas.",
      },
      {
        title: "Ves el viaje antes de mandar",
        text: "Tocá un campamento y te dice cuánto se tarda. Si después cambiás de idea, cancelá el ataque y la tropa pega la vuelta.",
        video: AT + "2026-12-27-viaje.mp4",
        poster: AT + "2026-12-27-viaje.jpg",
        alt: "En el mapa se comparan dos campamentos, uno a 19 minutos y otro a 2. Después se cancela un ataque en camino.",
      },
      {
        title: "Tres niveles de gráficos",
        text: "Se eligen en el menú, según lo que aguante tu equipo. Y si dejás el pueblo quieto 20 segundos, descansa solo.",
        video: AT + "2026-12-27-graficos.mp4",
        poster: AT + "2026-12-27-graficos.jpg",
        alt: "El mismo pueblo a 60, 30 y 10 cuadros por segundo. Al mover el mouse vuelve a 60.",
      },
      {
        title: "Todo responde más rápido",
        text: "Mudamos el mundo más cerca de quienes juegan. Y al volver a entrar, casi no hay nada que bajar.",
        video: AT + "2026-12-27-rapido.mp4",
        poster: AT + "2026-12-27-rapido.jpg",
        alt: "La respuesta típica desde Buenos Aires bajó de 651 a 382 milisegundos, y lo que se baja al volver, de 4,4 MB a 88 KB.",
      },
    ],
  },
];

/** The day when the general revision is announced, as the id of any update. It
 * is the only thing to fill in here: when it begins is DOMINIOS_REVISION, in
 * servidor/wrangler.jsonc. Without that date nobody hears about any of this. */
const ANNOUNCED = "";
/** How long after it begins until the sieges open: rule 530. */
export const TRUCE = 72;
/** A moment, said as it is in Buenos Aires: "miércoles 20 de enero", "a las 21". */
function moment(at) {
  const part = Object.fromEntries(
    new Intl.DateTimeFormat("es-AR", {
      timeZone: "America/Argentina/Buenos_Aires",
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "numeric",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(at)
      .map(({ type, value }) => [type, value]),
  );
  const hour = Number(part.hour),
    past = part.minute === "00" ? "" : `:${part.minute}`;
  return [
    `${part.weekday} ${part.day} de ${part.month}`,
    `${hour === 1 ? "a la" : "a las"} ${hour}${past}`,
  ];
}
/** The general revision, told once for everything that comes with it. The texts
 * are read both before and after it begins. The clips are still to be filmed:
 * each place for one says what goes there. */
export function revision(begins, id) {
  const [day, hour] = moment(begins),
    [open, then] = moment(begins + TRUCE * 3_600_000);
  return {
    id,
    title: `Todo lo que cambia desde el ${day}`,
    items: [
      {
        // Clip: revision-mapa, the whole map, and then close to the passes of a
        // river and to a metropolis.
        title: `Empieza el ${day}, ${hour}`,
        text: `Es hora argentina, y empieza todo junto. El Mundo 1 no se reinicia: tus pueblos y tu tropa siguen, y lo que esté en marcha termina a su hora. Los sitios se abren después, el ${open} ${then}, y desde ahí un pueblo se puede perder. Lo que leés acá es un resumen: todo está explicado en la Cartilla del caudillo, que se abre desde el menú.`,
        more: [["Abrir la Cartilla", ""]],
      },
      {
        title: "Tus pueblos tienen lealtad",
        text: "Va de 0 a 100 y cambia cuánto rinde cada uno. Sube si hay comida, sueldos al día, soldados tuyos y algún vicio, como el tabaco. Baja si pasan hambre, si debés sueldos o si lo dejás sin atender. Cada pueblo que sumás tiene menos que el anterior, así que cuidar bien uno solo también rinde. Ese día los tuyos empiezan en el valor que les toca, y las faltas de antes no cuentan.",
        more: [["La lealtad", "lealtad"]],
      },
      {
        title: "Cada tierra hace algo distinto",
        text: "Tabaco, aguardiente, yerba, coca, tejidos o tasajo: cada región da uno, y algunas ninguno. Los demás se compran en una ciudad o se cambian con otro jugador. Los tejidos visten a la tropa de línea, y las armas llegan por mar: lejos de un puerto salen más caras. Si te faltan, pagás con oro. Al principio nadie te los pide, así tenés tiempo de conseguirlos.",
        more: [
          ["Los géneros", "generos"],
          ["Ropa y armas", "armas"],
        ],
      },
      {
        title: "Si tenés un saladero",
        text: "En las tierras de ganado, que son Buenos Aires, Santa Fe, Entre Ríos y la Banda Oriental, el saladero pasa a tener su propio lugar. Se muda solo, con el mismo nivel, y te deja libre un lugar de negocio. Además vas a poder guardar la carne como tasajo en vez de venderla. En las demás tierras sigue siendo un negocio.",
        more: [["Los negocios", "negocios"]],
      },
      {
        title: "Catorce ciudades que nadie ataca",
        text: "Buenos Aires, Montevideo, Córdoba y otras once pasan a ser metrópolis. Compran y venden, ayudan a los pueblos de cerca y le dan sus puntos a la facción que mejor comercia con ellas. Si gobernabas una, los soldados que tenías ahí van a tu pueblo y te queda una casa de comercio en esa ciudad.",
        more: [
          ["Las metrópolis", "metropolis"],
          ["Cómo está cada una", "metropolis-hoy"],
        ],
      },
      {
        // Clip: revision-tropa, a battle with lancers on horseback and a unit of
        // the land, each with its letters.
        title: "Cada tierra, con su tropa",
        text: "Podés entrenar milicia, que es barata y no cobra sueldo, o tropa de línea, que aguanta más. Casi todas las tierras suman una unidad propia, como los blandengues o los montoneros, y la recluta quien tenga un pueblo ahí. Cada facción pelea a su manera. Los lanceros ahora van a caballo, con el suyo. Los soldados que ya tenés quedan como tropa de línea.",
        more: [
          ["Milicia, línea y unidades", "unidades"],
          ["Cómo pelea cada facción", "doctrinas"],
        ],
      },
      {
        // Clip: revision-paso, choosing a route for some carts, and the carts that
        // cross by a ford with its guard.
        title: "Los ríos se cruzan por un paso",
        text: "Los ríos grandes y la cordillera se cruzan solo por sus vados, canoas, puentes y pasos. Salir del camino lleva más tiempo, y al mandar gente elegís la ruta. Quien llega primero a un paso libre se lo queda, con un puesto o una guardia: deja cruzar, cobra o lo cierra. Tu pueblo y tus puestos quedan donde están, y tus envíos programados siguen, aunque casi todos tardan más.",
        more: [
          ["Caminos y pasos", "caminos"],
          ["Tener un paso", "pasos"],
        ],
      },
      {
        title: "Pactos con quien quieras",
        text: "Podés firmar un pacto con un caudillo de cualquier facción. Mientras dura no se atacan, se pueden ayudar y pasan gratis por los puestos del otro. También podés pedirle protección a uno fuerte a cambio de una parte de lo que producís. Cada uno cumple si quiere: un pacto también se puede traicionar.",
        more: [["Los pactos", "pactos"]],
      },
      {
        title: "Obras mayores, del nivel 11 al 15",
        text: "Con la comandancia en 10, cada edificio que también llegó a 10 puede crecer cinco niveles más. Cada nivel tarda días, pide géneros de otras tierras y da algo que no se consigue de otra forma. Es una a la vez entre todos tus pueblos, aparte de tus cuadrillas. No entran todas en la temporada: elegí en qué se destaca el tuyo.",
        more: [["Las obras mayores", "obras-mayores"]],
      },
      {
        title: "Las sequías avisan antes",
        text: "Ahora le tocan a una provincia entera, y te enterás antes de que empiecen, con tiempo de cavar pozos. Si ese día ya tenías una, termina a su hora.",
        more: [["Las sequías", "sequias"]],
      },
      {
        title: `Desde el ${open}, tu facción no te cubre`,
        text: "Un compañero de facción te va a poder atacar, y vos a él. Los días de antes son para hablar y firmar pactos con quienes confíes. La protección de los que recién empiezan sigue igual.",
        more: [["Las facciones", "facciones"]],
      },
      {
        // Clip: revision-sitio, a camp around a town, and the panel that says how
        // much is missing to close it and how the loyalty goes.
        title: "Un pueblo se puede perder",
        text: "También desde ese día. Un ataque común saquea y nada más: para quedarse con un pueblo hay que sitiarlo. El ejército acampa alrededor, le corta todo y espera a que la lealtad llegue a 0. Con más lealtad y más comida aguanta más, y da tiempo de pedir ayuda, salir a pelear o hacer un trato para que se vayan. Las ciudades que no son metrópolis se toman igual, y ahí la caballería sola no alcanza.",
        more: [["Sitiar y resistir", "sitio"]],
      },
      {
        title: "Quedarse con un pueblo, o volver a empezar",
        text: "Quien lo toma paga un obsequio, deja soldados y se queda con los edificios. Si perdés el último, volvés a empezar con la misma cuenta, lejos de quien te lo sacó y con la protección de los primeros días. Tu capital es el primer pueblo que fundaste: rinde entero, y desde ese día la podés mudar.",
        more: [
          ["Conquistar", "conquista"],
          ["La capital", "capital"],
        ],
      },
      {
        // Clip: revision-cruce, riders who go out to meet some carts on the road,
        // and the report of how it went.
        title: "Salir al cruce, y cuidar lo tuyo",
        text: `Desde el ${open} podés atacar una columna o una carreta en el camino, o detener un chasqui y leer el recado. Para cuidar lo tuyo, sumá una escolta. Y desde el primer día, si tu tropa salió con provisiones, le podés mandar una carreta de comida que la alcance.`,
        more: [
          ["Salir al cruce", "cruce"],
          ["Mandar víveres", "viveres"],
        ],
      },
    ],
  };
}
/** All there is to tell, the newest first. `begins` is when the general revision
 * does, in milliseconds, and it is told since there is such a date. */
export function published(begins, announced = ANNOUNCED) {
  if (!begins) return UPDATES;
  if (!dated(announced))
    throw new Error(
      "La revisión ya tiene fecha: falta poner en ANNOUNCED, en novedades.js, el día en que se publica la novedad",
    );
  return [...UPDATES, revision(begins, announced)].sort((a, b) =>
    later(b.id, a.id),
  );
}

const KEY = "caudillos-novedades";
const dated = (id) => /^\d{4}-\d\d-\d\d(-\d+)?$/.test(id ?? "");
/** Which of two updates came later. The tenth of a day goes after the ninth,
 * which as text it does not. */
export function later(a, b) {
  const [one, other] = [a, b].map((id) => id.split("-").map(Number));
  for (let n = 0; n < 4; n++) {
    const more = (one[n] ?? 0) - (other[n] ?? 0);
    if (more) return more;
  }
  return 0;
}
/** The last update this browser was shown, or "" if there is none. */
export function lastSeen(store) {
  try {
    const id = store().getItem(KEY);
    return dated(id) ? id : "";
  } catch {
    return "";
  }
}
/** Keeps it, and says whether it was really kept. */
function keep(store, id) {
  try {
    store().setItem(KEY, id);
    return store().getItem(KEY) === id;
  } catch {
    return false;
  }
}
/** The update to open when somebody gets to their province, if any. For whoever
 * has just arrived nothing is new. A browser that cannot remember would show it
 * every time, so there it only opens from the menu. A letter goes before what is
 * newer, and waits for another day if there is no `peace` to read it. */
export function pending(updates, { veteran, store, peace = true }) {
  const seen = lastSeen(store),
    fresh = updates.filter((u) => later(u.id, seen) > 0),
    next = (veteran && fresh.findLast((u) => u.letter)) || fresh[0];
  if (!next || (veteran && next.letter && !peace)) return null;
  return keep(store, next.id) && veteran ? next : null;
}
const MONTHS =
  "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(
    " ",
  );
export function dateOf(id) {
  const [, month, day] = id.split("-").map(Number);
  return `${day} de ${MONTHS[month - 1]}`;
}

/** With more things to tell than these, a phone has no room for a dot each. */
const DOTS = 8;
/** The dialog. `modal` paints the frame of every dialog of the game, `leave`
 * closes this one, `calm` tells whether clips must wait to be asked for and
 * `addressOf` where a page of the Cartilla is. */
export function newsroom({
  modal,
  icon,
  leave,
  calm,
  addressOf,
  updates = UPDATES,
  store = () => localStorage,
}) {
  const box = document.querySelector("#dialog");
  let shown = null,
    item = 0,
    clip = null;

  /** Lets go of the clip on screen and of its download. */
  function drop() {
    if (!clip) return;
    clip.gone.abort();
    clip.video.pause();
    clip.video.removeAttribute("src");
    clip.video.load();
    if (clip.url) URL.revokeObjectURL(clip.url);
    clip = null;
  }
  function load({ video: source }) {
    const video = box.querySelector("video"),
      button = box.querySelector(".clip button");
    if (!video) return;
    const mine = (clip = {
      video,
      gone: new AbortController(),
      url: "",
      wanted: false,
    });
    const mark = () => {
      button.innerHTML = icon(mine.wanted ? Pause : Play, 26);
      button.setAttribute(
        "aria-label",
        mine.wanted ? "Pausar video" : "Reproducir video",
      );
      button.classList.toggle("idle", !mine.wanted);
    };
    mine.resume = async () => {
      try {
        // The site does not serve files in pieces, and without that Safari
        // plays no video. From memory it does. They are small.
        if (!mine.url) {
          if (mine.asked) return;
          mine.asked = true;
          const answer = await fetch(source, { signal: mine.gone.signal });
          if (!answer.ok) throw new Error("Sin video");
          const data = await answer.blob();
          if (clip !== mine) return;
          mine.url = URL.createObjectURL(data);
          video.src = mine.url;
        }
        if (mine.wanted && !document.hidden) await video.play();
      } catch (err) {
        mine.asked = false;
        // Being paused halfway is no failure; the rest leaves the button.
        if (clip !== mine || err.name === "AbortError") return;
        mine.wanted = false;
        mark();
      }
    };
    button.onclick = () => {
      mine.wanted = !mine.wanted;
      mark();
      if (mine.wanted) mine.resume();
      else video.pause();
    };
    video.muted = true;
    mine.wanted = !calm();
    mark();
    if (mine.wanted) mine.resume();
  }
  document.addEventListener("visibilitychange", () => {
    if (!clip) return;
    if (document.hidden) clip.video.pause();
    else if (clip.wanted) clip.resume();
  });

  function turn(to) {
    const { items, letter } = shown;
    if (letter || to < 0 || to >= items.length) return;
    drop();
    item = to;
    const { title, text, video, poster, alt, more } = items[item],
      last = item === items.length - 1;
    box.querySelector(".clip").hidden = !poster;
    box.querySelector(".clip").innerHTML = video
      ? `<video muted loop playsinline preload="none" width="960" height="540" poster="${poster ?? ""}" aria-label="${alt}"></video><button type="button"></button>`
      : poster
        ? `<img src="${poster}" width="960" height="540" alt="${alt}">`
        : "";
    box.querySelector(".told").innerHTML =
      `<h2>${title}</h2><p>${text}</p>${explained(more)}`;
    box.querySelectorAll(".dots button").forEach((dot, n) => {
      if (n === item) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
    const count = box.querySelector(".turno");
    if (count) count.textContent = `${item + 1} de ${items.length}`;
    const back = box.querySelector("#news-back"),
      next = box.querySelector("#news-next");
    if (item === 0 && document.activeElement === back) next.focus();
    back.disabled = item === 0;
    next.innerHTML = last ? "Listo" : "Siguiente" + icon(ChevronRight, 18);
    if (video) load(items[item]);
  }
  /** The pages that explain it, which open over the game: see cartilla.js. */
  const explained = (more) =>
    more
      ? `<p class="more">${more.map(([says, page]) => anchor([says, addressOf(page)])).join(" ")}</p>`
      : "";
  const anchor = ([says, href]) =>
    `<a href="${href}" target="_blank" rel="noopener">${says}</a>`;
  /** A letter: all of it on one sheet, with its picture, the medal and a seal. */
  const written = ({ id, items, letter: { link, thanks, signed } }) => {
    const [{ title, text, poster, alt }, ...rest] = items;
    return `<p class="when">${dateOf(id)}</p>
      <div class="clip"><img src="${poster}" width="960" height="540" alt="${alt}"></div>
      <div class="told"><i class="medalla"></i><h2>${title}</h2><p>${text}</p></div>
      ${rest
        .map(
          (it) =>
            `<p class="also"><b>${it.title}${/\p{L}$/u.test(it.title) ? "." : ""}</b> ${it.text}${it.link ? ` ${anchor(it.link)}.` : ""}</p>`,
        )
        .join("")}
      <p class="signed"><span>${signed[0]}<small>${signed[1]}</small></span></p>
      <nav>${anchor(link)}
        <button type="button" id="news-next" class="primary">${thanks}</button></nav>`;
  };
  function open(update = updates[0]) {
    if (!update) return;
    if (update === updates[0]) keep(store, update.id);
    show(update);
  }
  function show(update) {
    drop();
    const { items, letter } = update,
      others = updates.filter((u) => u !== update);
    modal(
      letter ? update.title : "Novedades",
      letter ? "news letter" : "news",
      `${
        letter
          ? written(update)
          : `<p class="when">${dateOf(update.id)}. ${update.title}.</p>
      <div class="clip"></div>
      <div class="told" aria-live="polite"></div>
      <nav aria-label="Novedades de esta actualización">
        <button type="button" id="news-back" aria-label="Anterior">${icon(ChevronLeft, 20)}</button>
        ${
          items.length > DOTS
            ? '<p class="turno"></p>'
            : `<div class="dots" ${items.length < 2 ? "hidden" : ""}>${items
                .map(
                  (it, n) =>
                    `<button type="button" aria-label="${n + 1} de ${items.length}: ${it.title}"></button>`,
                )
                .join("")}</div>`
        }
        <button type="button" id="news-next" class="primary"></button>
      </nav>`
      }
      ${
        others.length
          ? `<details><summary>Otras actualizaciones</summary><div class="links">${others
              .map(
                (u) =>
                  `<button type="button" data-update="${u.id}">${dateOf(u.id)}: ${u.title}</button>`,
              )
              .join("")}</div></details>`
          : ""
      }`,
    );
    shown = update;
    if (box.querySelector("#close"))
      box.querySelector("#close").onclick = leave;
    const back = box.querySelector("#news-back"),
      next = box.querySelector("#news-next");
    if (back) {
      back.onclick = () => turn(item - 1);
      back.hidden = items.length < 2;
    }
    next.onclick = () =>
      letter || item === items.length - 1 ? leave() : turn(item + 1);
    box
      .querySelectorAll(".dots button")
      .forEach((dot, n) => (dot.onclick = () => turn(n)));
    for (const b of box.querySelectorAll("[data-update]"))
      b.onclick = () => open(updates.find((u) => u.id === b.dataset.update));
    turn(0);
    next.focus({ preventScroll: true });
  }
  box.addEventListener("keydown", (e) => {
    if (!shown || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "ArrowRight") turn(item + 1);
    else if (e.key === "ArrowLeft") turn(item - 1);
    else if (e.key === "Tab") {
      // What is behind cannot be used, so the focus goes round in here.
      const stops = [...box.querySelectorAll("a, button, summary")].filter(
        (b) => !b.disabled && b.checkVisibility(),
      );
      const edge = e.shiftKey ? stops[0] : stops.at(-1);
      if (document.activeElement !== edge && document.activeElement !== box)
        return;
      e.preventDefault();
      (e.shiftKey ? stops.at(-1) : stops[0]).focus();
    }
  });
  box.parentElement.addEventListener("click", (e) => {
    if (shown && e.target === box.parentElement) leave();
  });

  return {
    open,
    /** What brings back the one on screen, at the same point. */
    here() {
      const [update, at] = [shown, item];
      return () => {
        show(update);
        turn(at);
      };
    },
    /** Opens by itself, once, if there is something this player has not seen. */
    greet(veteran, peace) {
      const update = pending(updates, { veteran, store, peace });
      if (update) show(update);
    },
    /** Another dialog takes the place of this one, or none does. */
    left() {
      if (!shown) return;
      drop();
      shown = null;
      box.replaceChildren();
    },
  };
}
