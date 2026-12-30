// What the Discord server looks like. armar.js compares this with the real one
// and adds what is missing. Nothing here is secret.
export const GUILD = "1586526883166818356";

// Channels that were there before: they are moved, never created again.
export const KNOWN = {
  general: "1586526883900559453",
  moderación: "1586527045855477780",
};

/** Where ideas and errors are written down and followed. */
export const FORUMS = ["ideas", "errores"];

/** The five sides of the game. They give a colour, and open the channel of
 * their own. */
export const FACTIONS = [
  ["Federales bonaerenses", 0xc0392b, "🔴", "Buenos Aires, con Rosas"],
  ["Federales del Litoral", 0xd9772b, "🟠", "Santa Fe, con Estanislao López"],
  ["Federales del Interior", 0x9a6b3f, "🟤", "La Rioja, con Facundo Quiroga"],
  ["Unitarios porteños", 0x6fb1e0, "🔵", "Buenos Aires, con Lavalle"],
  ["Liga del Interior", 0x8e7cc3, "🟣", "Córdoba, con el general Paz"],
];
export const FOUNDER = ["Fundador", 0xd8a24a];

// kind: texto, avisos (others can follow it), foro, voz.
// closed: only the team writes. of: only those with that role see it.
export const CATEGORIES = [
  {
    name: "Información",
    channels: [
      {
        name: "bienvenida",
        kind: "texto",
        closed: true,
        topic: "Qué es Caudillos y cómo sumarte.",
      },
      {
        name: "reglas",
        kind: "texto",
        closed: true,
        topic: "Cómo convivimos.",
      },
      {
        name: "novedades",
        kind: "avisos",
        closed: true,
        topic: "Lo que se publica en el juego.",
      },
      {
        name: "hoja-de-ruta",
        kind: "texto",
        closed: true,
        topic: "Qué está hecho, qué se está haciendo y qué viene.",
      },
    ],
  },
  {
    name: "Hacer el juego",
    channels: [
      {
        name: "ideas",
        kind: "foro",
        topic:
          "Una idea por publicación. Contá qué te gustaría que pase en el juego y por qué. Votá con 👍 las que te gusten.",
        react: "👍",
        tags: ["Pueblo", "Batallas", "Mapa", "Facciones", "Visual y sonido"],
        status: ["En estudio", "Se hace", "Hecha", "No va"],
      },
      {
        name: "errores",
        kind: "foro",
        topic:
          "Un error por publicación. Contá qué hiciste, qué esperabas y qué pasó. Decí si jugás en compu o celular y, si podés, sumá una captura.",
        react: "👀",
        tags: ["Compu", "Celular", "Va lento"],
        status: ["Confirmado", "Arreglado"],
      },
      {
        name: "taller",
        kind: "texto",
        topic: "La cocina del juego: código, reglas, modelos y pruebas.",
      },
      {
        name: "votaciones",
        kind: "texto",
        closed: true,
        topic: "Encuestas para decidir qué sigue.",
      },
    ],
  },
  {
    name: "Comunidad",
    channels: [
      { name: "general", kind: "texto", topic: "Charla general del juego." },
      {
        name: "busco-aliados",
        kind: "texto",
        topic: "Para encontrar gente de tu facción o armar un duelo.",
      },
      { name: "General", kind: "voz" },
    ],
  },
  {
    name: "Facciones",
    channels: FACTIONS.map(([name]) => ({
      name: name.toLowerCase().replaceAll(" ", "-"),
      kind: "texto",
      of: name,
      topic: `Solo para ${name}. Acá se arman los planes: ojo, cualquiera puede elegir este rol.`,
    })),
  },
  {
    name: "Equipo",
    channels: [{ name: "moderación", kind: "texto", hidden: true }],
  },
];

/** What newcomers see from the start. */
export const DEFAULTS =
  "bienvenida reglas novedades hoja-de-ruta ideas errores taller votaciones general busco-aliados".split(
    " ",
  );

// One message of the bot in each of these, edited when the text changes.
export const TEXTS = {
  bienvenida: `# Caudillos
Un juego de estrategia online sobre las guerras civiles argentinas. Fundás un pueblo, elegís facción, juntás tropa y disputás un mapa que va del Alto Perú a la Patagonia, con Chile, Paraguay, la Banda Oriental y el sur del Brasil.

El mundo sigue aunque no estés. Se juega en el navegador, en compu o celular: **https://caudillos.xyz**

**Lo estamos haciendo entre todos, a la vista:**
💡 Proponé y votá en <#ideas>
🐛 Contá lo que falle en <#errores>
🔧 Seguí la cocina en <#taller>
🗳️ Decidí qué sigue en <#votaciones>

Elegí tu facción en <id:customize> y se te abre su canal.
Leé <#reglas> y presentate en <#general>.`,
  reglas: `# Reglas
**1. Peleate en el mapa, no acá.** Se discuten las ideas, no las personas. Nada de insultos, acoso ni discriminación.
**2. La política de hoy queda afuera.** Unitarios y federales, todo lo que quieras.
**3. Sin spam.** Ni publicidad, ni cadenas, ni mensajes privados a gente que no los pidió.
**4. Nada sexual ni violencia real.**
**5. Cuidá tus datos.** Nadie del equipo te va a pedir la contraseña.
**6. Si encontrás una trampa o una falla de seguridad, no la uses ni la publiques.** Avisale por privado a quien administra el servidor.

Quien no las cumpla puede quedar en silencio o afuera.`,
  "hoja-de-ruta": `# Hoja de ruta
**Cómo va cada pedido, al día:** <https://github.com/users/ataschz/projects/1>
Ahí ves qué se está charlando, qué se está haciendo y qué ya salió. Que algo esté en el tablero no quiere decir que se vaya a hacer: primero se charla.

**Ya está en el juego**
• Mapa del Virreinato, Chile y el sur del Brasil, con cinco facciones, niebla de guerra y caminos
• Pueblos que crecen solos, con gente de todas las edades, sueldos y comida
• Batallas que podés jugar o dejar en manos de tu tropa, con formaciones, niebla y lomas
• Temporadas de 90 días que cuentan de 1810 a 1852, con una crónica narrada
• Pueblos originarios, la Iglesia y ciudades con las que comerciar o que podés conquistar
• Mercado, envíos programados y tratos con otros jugadores
• Charla general, por facción, privada y en grupos cerrados
• Avisos en el celular

Para proponer algo, <#ideas>. Si algo falla, <#errores>. Lo que hay que elegir entre todos va a <#votaciones>. Si tenés una duda del juego, preguntá en <#general>.`,
};

export const WELCOME = {
  question: "¿Con qué facción peleás?",
};

// Discord keeps these lists itself. 2: sexual content, 3: slurs.
export const FILTERS = [
  { name: "Spam", trigger_type: 3 },
  {
    name: "Insultos graves y contenido sexual",
    trigger_type: 4,
    trigger_metadata: { presets: [2, 3], allow_list: [] },
  },
  {
    name: "Menciones en masa",
    trigger_type: 5,
    trigger_metadata: {
      mention_total_limit: 6,
      mention_raid_protection_enabled: true,
    },
  },
  {
    name: "Invitaciones a otros servidores",
    trigger_type: 1,
    trigger_metadata: {
      regex_patterns: [
        "(?i)(discord\\.gg|discord(app)?\\.com/invite)/[a-z0-9-]+",
      ],
    },
  },
];
