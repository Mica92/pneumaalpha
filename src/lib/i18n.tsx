import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Language = "es" | "en";

const STORAGE_KEY = "pneuma.lang";

function detectInitial(): Language {
  if (typeof window === "undefined") return "es";
  try {
    // El parámetro ?lang=es | ?lang=en fuerza el idioma (hreflang y enlaces compartidos).
    const fromUrl = new URLSearchParams(window.location.search).get("lang");
    if (fromUrl === "es" || fromUrl === "en") return fromUrl;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "es" || saved === "en") return saved;
  } catch {}
  const nav = (typeof navigator !== "undefined" && navigator.language) || "es";
  return nav.toLowerCase().startsWith("en") ? "en" : "es";
}

type Dict = Record<string, { es: string; en: string }>;

export const T: Dict = {
  "profile.readings": { es: "Obras y fuentes", en: "Works and sources" },
  "profile.connections": { es: "Relaciones intelectuales", en: "Intellectual connections" },
  "profile.thesis": { es: "Una tesis central", en: "A central thesis" },
  "dialogue.title": { es: "Diálogos filosóficos", en: "Philosophical dialogues" },
  "dialogue.yourQuestion": { es: "Tu pregunta", en: "Your question" },
  "dialogue.thesis": { es: "Tu tesis, creencia o argumento", en: "Your thesis, belief or argument" },
  "dialogue.remove": { es: "Quitar {name}", en: "Remove {name}" },
  "dialogue.text4": { es: "Buscar corriente", en: "Search tradition" },
  "dialogue.text5": { es: "Buscar corriente: estoicismo, libertad…", en: "Search tradition: stoicism, freedom…" },
  "dialogue.text6": { es: "Todas", en: "All" },
  "dialogue.text7": { es: "corrientes", en: "traditions" },
  "dialogue.text8": { es: "Anterior", en: "Prev" },
  "dialogue.text9": { es: "Siguiente", en: "Next" },
  "dialogue.text10": { es: "No hay corrientes que coincidan.", en: "No matching traditions." },
  "dialogue.text11": { es: "Modo", en: "Mode" },
  "dialogue.text12": { es: "Elige dos o tres corrientes para contrastarlas sobre una misma pregunta.", en: "Pick two or three traditions to compare them on one question." },
  "dialogue.text13": { es: "Elige una corriente para empezar.", en: "Pick a tradition to begin." },
  "dialogue.text14": { es: "seleccionadas", en: "selected" },
  "dialogue.text15": { es: "No pudimos responder ahora. Inténtalo otra vez.", en: "We couldn't respond right now. Try again." },
  "dialogue.text16": { es: "No pudimos contrastar ahora. Inténtalo otra vez.", en: "We couldn't compare right now. Try again." },
  "dialogue.text17": { es: "No pudimos examinar la tesis ahora. Inténtalo otra vez.", en: "We couldn't examine the thesis right now. Try again." },
  "dialogue.text18": { es: "Todos los diálogos", en: "All dialogues" },
  "dialogue.text19": { es: "Cambiar corriente", en: "Switch tradition" },
  "dialogue.text20": { es: "Empieza con una de estas preguntas, o escribe la tuya:", en: "Start with one of these questions, or write your own:" },
  "dialogue.text21": { es: "Pensando…", en: "Thinking…" },
  "dialogue.text22": { es: "Tu pregunta, desde esta forma de pensar…", en: "Your question, from this way of thinking…" },
  "dialogue.text23": { es: "Pensar", en: "Think" },
  "dialogue.text24": { es: "¿Qué significa ser libre?", en: "What does it mean to be free?" },
  "dialogue.text25": { es: "Corrientes elegidas (2–3)", en: "Chosen traditions (2–3)" },
  "dialogue.text26": { es: "Contrastar", en: "Compare" },
  "dialogue.text27": { es: "Contrastando…", en: "Comparing…" },
  "dialogue.text28": { es: "Ej.: «Ser libre es poder hacer lo que quiera.»", en: "E.g. «Being free is being able to do whatever I want.»" },
  "dialogue.text29": { es: "Poner a prueba", en: "Test it" },
  "dialogue.text30": { es: "Examinando…", en: "Examining…" },
  "dialogue.text31": { es: "Ficha de la tradición", en: "Tradition card" },
  "dialogue.text32": { es: "Conceptos centrales", en: "Central concepts" },
  "dialogue.text33": { es: "Premisas", en: "Premises" },
  "dialogue.text34": { es: "Método", en: "Method" },
  "dialogue.text35": { es: "Referencias", en: "References" },
  "dialogue.text36": { es: "Tensiones internas", en: "Internal tensions" },
  "dialogue.text37": { es: "Objeciones", en: "Objections" },

  "ontology.meaning": { es: "Significado", en: "Meaning" },
  "ontology.greek": { es: "En griego", en: "In Greek" },
  "ontology.latin": { es: "En latín", en: "In Latin" },
  "ontology.synthesis": { es: "Síntesis", en: "Synthesis" },
  "ontology.question": { es: "Pregunta", en: "Question" },
  "ontology.distinction": { es: "Distinción", en: "Distinction" },
  "ontology.example": { es: "Ejemplo", en: "Example" },
  "ontology.word": { es: "Palabra a explorar", en: "Word to explore" },
  "app.name": { es: "Kionas", en: "Kionas" },
  "app.tagline": {
    es: "Conversaciones con perspectivas filosóficas para pensar con claridad.",
    en: "A space for structuring and understanding your thinking more clearly.",
  },

  "umbral.kicker": { es: "Umbral", en: "Threshold" },
  "umbral.title": {
    es: "¿Cómo estuvo tu día?",
    en: "How was your day?",
  },
  "umbral.sub": {
    es: "Elija un interlocutor. Cada uno conserva su propia memoria de usted.",
    en: "Choose an interlocutor. Each one keeps their own memory of you.",
  },
  "umbral.enter": { es: "Entrar →", en: "Enter →" },
  "umbral.exit": { es: "Salir", en: "Sign out" },

  "quotes.kicker": { es: "Cita del umbral", en: "Quote of the threshold" },
  "quotes.refresh": { es: "Otra cita", en: "Another quote" },
  "quotes.themes": { es: "Temáticas", en: "Themes" },
  "quotes.aria": {
    es: "Citas y proverbios de filósofos y literatos",
    en: "Quotes and proverbs from philosophers and writers",
  },

  "knowledge.kicker": { es: "Conocimiento Universal", en: "Universal Knowledge" },
  "knowledge.title": {
    es: "La red neuronal de las ideas",
    en: "The neural network of ideas",
  },
  "knowledge.sub": {
    es: "Filósofos, ideas, movimientos e ideologías conectados por influencia y oposición. Arrastra, acerca y toca cualquier nodo para explorar su ecosistema.",
    en: "Philosophers, ideas, movements and ideologies connected by influence and opposition. Drag, zoom and tap any node to explore its ecosystem.",
  },
  "knowledge.search": { es: "Buscar en la red…", en: "Search the network…" },
  "knowledge.politics": { es: "Facción política", en: "Political faction" },
  "knowledge.politics.clear": { es: "Quitar filtro político", en: "Clear political filter" },
  "knowledge.connections": { es: "Conexiones", en: "Connections" },
  "knowledge.talk": { es: "Conversar con esta mente", en: "Talk to this mind" },
  "knowledge.nodes": { es: "nodos en la red", en: "nodes in the network" },
  "knowledge.empty.kicker": { es: "Ningún nodo elegido", en: "No node selected" },
  "knowledge.empty.body": {
    es: "Toca un nodo del mapa para ver su descripción, sus influencias y sus oposiciones. Usa la rueda para acercarte y arrastra para desplazarte.",
    en: "Tap a node on the map to see its description, influences and oppositions. Scroll to zoom and drag to pan.",
  },
  "knowledge.legend": {
    es: "Línea continua: influencia, pertenencia o desarrollo. Línea punteada: oposición.",
    en: "Solid line: influence, belonging or development. Dashed line: opposition.",
  },
  "knowledge.card.title": {
    es: "Conocimiento Universal",
    en: "Universal Knowledge",
  },
  "knowledge.card.sub": {
    es: "Un mapa neuronal interactivo del pensamiento: filósofos, ideas, corrientes e ideologías y sus influencias.",
    en: "An interactive neural map of thought: philosophers, ideas, currents and ideologies and their influences.",
  },
  "knowledge.card.cta": { es: "Explorar la red →", en: "Explore the network →" },

  "podcast.kicker": { es: "Podcast", en: "Podcast" },
  "podcast.card.title": {
    es: "Clásicos de la literatura en cinco minutos",
    en: "Literary classics in five minutes",
  },
  "podcast.card.sub": {
    es: "Diez obras mayores leídas en clave filosófica y narradas con voz natural.",
    en: "Ten major works read philosophically and narrated with a natural voice.",
  },
  "podcast.card.cta": { es: "Escuchar →", en: "Listen →" },
  "podcast.page.title": {
    es: "Los clásicos, pensados en voz alta",
    en: "The classics, thought aloud",
  },
  "podcast.page.sub": {
    es: "Elija una obra: Kionas escribe un ensayo hablado de máximo cinco minutos y se lo lee con una voz humana, pausada.",
    en: "Choose a work: Kionas writes a spoken essay of at most five minutes and reads it to you in a calm, human voice.",
  },
  "podcast.catalogue": { es: "Episodios", en: "Episodes" },
  "podcast.listen": { es: "Escuchar →", en: "Listen →" },
  "podcast.nowPlaying": { es: "En escucha", en: "Now playing" },
  "podcast.writing": { es: "Escribiendo el episodio…", en: "Writing the episode…" },
  "podcast.play": { es: "Reproducir", en: "Play" },
  "podcast.pause": { es: "Pausar", en: "Pause" },
  "podcast.restart": { es: "Reiniciar", en: "Restart" },
  "podcast.buffering": { es: "cargando voz", en: "loading voice" },
  "podcast.transcript": { es: "Transcripción", en: "Transcript" },
  "podcast.discuss": { es: "Conversa sobre esto con", en: "Discuss this with" },
  "podcast.back": { es: "Volver al umbral", en: "Back to threshold" },
  "podcast.error": {
    es: "No se pudo escribir el episodio. Intente de nuevo.",
    en: "The episode could not be written. Please try again.",
  },
  "podcast.audioError": {
    es: "No se pudo generar la voz. Intente de nuevo.",
    en: "The voice could not be generated. Please try again.",
  },

  "analysis.kicker": { es: "Análisis", en: "Analysis" },
  "analysis.card.title": {
    es: "Analiza cómo estás pensando",
    en: "Analyse how you are thinking",
  },
  "analysis.card.sub": {
    es: "Identifica argumentos, conceptos, supuestos, contradicciones y perspectivas que aparecen en tu texto.",
    en: "Identify arguments, concepts, assumptions, contradictions and perspectives present in your text.",
  },
  "analysis.card.cta": { es: "Analizar mi texto →", en: "Analyse my text →" },

  "compare.kicker": { es: "Comparar", en: "Compare" },
  "compare.card.title": {
    es: "Mira el problema desde perspectivas diferentes",
    en: "See the problem from different perspectives",
  },
  "compare.card.sub": {
    es: "¿Qué cambia cuando la misma pregunta se observa desde dos miradas distintas? Dónde coinciden, dónde chocan.",
    en: "What changes when the same question is seen from two different angles? Where they agree, where they clash.",
  },
  "compare.card.cta": { es: "Ver las diferencias →", en: "See the differences →" },
  "analysis.page.title": {
    es: "Analiza cómo estás pensando",
    en: "Analyse how you are thinking",
  },
  "analysis.page.sub": {
    es: "Pega tu texto, una cita o escribe una idea. Verás qué afirma, qué supone, qué tensiones contiene y desde qué perspectivas puede examinarse.",
    en: "Paste your text, a quotation or write an idea. You will see what it claims, what it assumes, what tensions it contains and from which perspectives it can be examined.",
  },
  "analysis.placeholder": {
    es: "«El hombre está condenado a ser libre» — o un concepto: nihilismo, alienación, epojé…",
    en: "\u201cMan is condemned to be free\u201d — or a concept: nihilism, alienation, epoché…",
  },
  "analysis.submit": { es: "Analizar mi texto", en: "Analyse my text" },
  "analysis.submitting": { es: "Leyendo el texto…", en: "Reading the text…" },
  "analysis.again": { es: "Analizar otro material", en: "Analyze other material" },
  "analysis.back": { es: "Volver al umbral", en: "Back to threshold" },
  "analysis.error": {
    es: "No se pudo completar el análisis. Intenta de nuevo en unos segundos.",
    en: "The analysis could not be completed. Try again in a few seconds.",
  },
  "analysis.thesis": { es: "Tesis", en: "Thesis" },
  "analysis.reading": { es: "Lectura", en: "Reading" },
  "analysis.concepts": { es: "Conceptos clave", en: "Key concepts" },
  "analysis.influences": { es: "Influencias", en: "Influences" },
  "analysis.inf.philosophical": { es: "Filosóficas", en: "Philosophical" },
  "analysis.inf.political": { es: "Políticas", en: "Political" },
  "analysis.inf.literary": { es: "Literarias", en: "Literary" },
  "analysis.inf.religious": { es: "Religiosas", en: "Religious" },
  "analysis.inf.scientific": { es: "Científicas", en: "Scientific" },
  "analysis.inf.historical": { es: "Históricas", en: "Historical" },
  "analysis.lineage": { es: "Linaje", en: "Lineage" },
  "analysis.precursors": { es: "Precursores", en: "Precursors" },
  "analysis.heirs": { es: "Herederos", en: "Heirs" },
  "analysis.tensions": { es: "Tensiones y puntos ciegos", en: "Tensions and blind spots" },
  "analysis.questions": { es: "Para seguir pensando", en: "To keep thinking" },
  "analysis.voices": { es: "Conversa sobre esto con", en: "Discuss this with" },

  "auth.title.signin": { es: "Bienvenido a Kionas", en: "Welcome to Kionas" },
  "auth.title.signup": { es: "Crea tu lugar en Kionas", en: "Create your place in Kionas" },
  "auth.sub.signin": {
    es: "Vuelve a la cabaña. La lámpara sigue encendida.",
    en: "Return to the cabin. The lamp is still burning.",
  },
  "auth.sub.signup": {
    es: "Crea una cuenta para que ellos puedan recordarte.",
    en: "Create an account so they can remember you.",
  },
  "auth.google": { es: "Continuar con Google", en: "Continue with Google" },
  "auth.or": { es: "o con correo", en: "or with email" },
  "auth.email": { es: "correo@ejemplo.com", en: "email@example.com" },
  "auth.password": { es: "contraseña", en: "password" },
  "auth.signin": { es: "Entrar", en: "Sign in" },
  "auth.signup": { es: "Crear cuenta", en: "Create account" },
  "auth.toSignup": { es: "¿Aún no existes aquí? Regístrate.", en: "New here? Sign up." },
  "auth.toSignin": { es: "¿Ya nos conocemos? Entra.", en: "Already with us? Sign in." },
  "auth.confirmEmail": {
    es: "Te he enviado un mensaje. Confirma tu correo para entrar.",
    en: "I sent you a message. Confirm your email to enter.",
  },
  "auth.googleFailed": {
    es: "No se pudo iniciar sesión con Google.",
    en: "Could not sign in with Google.",
  },
  "auth.somethingFailed": { es: "Algo ha fallado.", en: "Something went wrong." },

  "chat.back": { es: "Volver al umbral", en: "Back to threshold" },
  "chat.clear": { es: "Borrar", en: "Clear" },
  "chat.exit": { es: "Salir", en: "Sign out" },
  "chat.confirmClear": {
    es: "¿Borrar la conversación con {name}?",
    en: "Clear the conversation with {name}?",
  },
  "chat.cleared": {
    es: "La conversación ha sido borrada.",
    en: "The conversation has been cleared.",
  },
  "chat.placeholder": { es: "Diga algo…", en: "Say something…" },
  "chat.send": { es: "Enviar", en: "Send" },
  "chat.newline": { es: "Shift + Enter para nueva línea", en: "Shift + Enter for a new line" },
  "chat.thinking": { es: "piensa…", en: "thinking…" },
  "chat.mic.start": { es: "Hablar", en: "Speak" },
  "chat.mic.stop": { es: "Escuchando…", en: "Listening…" },
  "chat.mic.unsupported": {
    es: "Tu navegador no soporta dictado por voz. Prueba Chrome o Safari.",
    en: "Your browser doesn't support voice dictation. Try Chrome or Safari.",
  },
  "chat.mic.denied": {
    es: "No se pudo acceder al micrófono.",
    en: "Could not access the microphone.",
  },
  "chat.broken": {
    es: "La voz se ha quebrado un instante. Intente de nuevo.",
    en: "The voice broke for a moment. Try again.",
  },

  "chat.archive": { es: "Historial completo", en: "Full history" },
  "chat.archive.title": {
    es: "Historial completo con {name}",
    en: "Full history with {name}",
  },
  "chat.archive.subtitle": {
    es: "Solo conversaciones con {name}",
    en: "Only conversations with {name}",
  },
  "chat.archive.empty": {
    es: "Aún no hay conversaciones guardadas con este interlocutor.",
    en: "No saved conversations with this interlocutor yet.",
  },
  "chat.archive.close": { es: "Cerrar", en: "Close" },
  "chat.archive.loading": { es: "Recuperando el archivo…", en: "Retrieving the archive…" },
  "chat.you": { es: "Tú", en: "You" },

  "chat.migrate": { es: "Migrar", en: "Migrate" },
  "chat.migrate.title": {
    es: "Migrar conversación",
    en: "Migrate conversation",
  },
  "chat.migrate.subtitle": {
    es: "Lleva este hilo a otro intelectual para escuchar otra visión sobre el mismo tema.",
    en: "Move this thread to another mind and hear another view on the same topic.",
  },
  "chat.migrate.mode.full": { es: "Copiar todo el hilo", en: "Copy the full thread" },
  "chat.migrate.mode.questions": { es: "Solo mis preguntas", en: "Only my questions" },
  "chat.migrate.pick": { es: "Elige un interlocutor", en: "Choose an interlocutor" },
  "chat.migrate.close": { es: "Cancelar", en: "Cancel" },
  "chat.migrate.confirm": {
    es: "¿Migrar la conversación de {from} a {to}?",
    en: "Migrate the conversation from {from} to {to}?",
  },
  "chat.migrate.done": {
    es: "Conversación migrada a {name}.",
    en: "Conversation migrated to {name}.",
  },
  "chat.migrate.empty": {
    es: "Aún no hay nada que migrar.",
    en: "There is nothing to migrate yet.",
  },
  "chat.migrate.failed": {
    es: "No se pudo migrar la conversación.",
    en: "Could not migrate the conversation.",
  },
  "chat.migrate.preview": {
    es: "Vista previa — se transferirán {count} mensajes",
    en: "Preview — {count} messages will transfer",
  },
  "chat.migrate.preview.empty": {
    es: "No hay mensajes para migrar con este filtro.",
    en: "No messages match this filter.",
  },
  "chat.migrate.preview.loading": {
    es: "Cargando vista previa…",
    en: "Loading preview…",
  },
  "chat.migrate.assistant": { es: "Filósofo", en: "Philosopher" },

  "chat.actions": { es: "Acciones", en: "Actions" },
  "chat.actions.open": { es: "Más acciones", en: "More actions" },
  "chat.scrollDown": { es: "Volver al presente", en: "Back to the present" },
  "chat.send.hint": {
    es: "⌘/Ctrl + Enter para enviar",
    en: "⌘/Ctrl + Enter to send",
  },

  "chat.topics.aria": { es: "Tópicos sugeridos", en: "Suggested topics" },
  "chat.chips.label": { es: "Continuar la conversación", en: "Continue the conversation" },
  "chat.dilemma.kicker": { es: "Dilema de hoy", en: "Today's dilemma" },
  "chat.dilemma.converse": { es: "Conversar", en: "Discuss" },
  "chat.dilemma.close": { es: "Cerrar dilema", en: "Close dilemma" },
  "chat.dilemma.restore": { es: "Ver dilema de hoy", en: "Show today's dilemma" },
  "chat.root.aria": { es: "Preguntas raíz", en: "Root questions" },
  "chat.root.kicker": { es: "Preguntas raíz", en: "Root questions" },
  "chat.root.title": {
    es: "Si no sabes qué preguntar, comienza por aquí.",
    en: "If you don't know what to ask, begin here.",
  },

  "lang.label": { es: "Idioma", en: "Language" },

  "tools.kicker": { es: "Herramientas para ti", en: "Tools for you" },
  "tools.section.title": {
    es: "Herramientas para tu día a día",
    en: "Tools for your everyday life",
  },
  "tools.section.sub": {
    es: "Pequeños ejercicios guiados para ordenar lo que sientes y decidir mejor.",
    en: "Small guided exercises to sort out how you feel and decide better.",
  },
  "tools.change": { es: "Cambiar herramienta", en: "Change tool" },
  "tools.sheet.title": {
    es: "Elige una herramienta",
    en: "Choose a tool",
  },
  "tools.guided.start": { es: "Empezar guiado", en: "Start guided" },
  "tools.guided.hint": {
    es: "Si no sabes por dónde empezar, toca esta pregunta.",
    en: "If you don't know where to start, tap this question.",
  },
  "tools.guide.open": { es: "Guíame", en: "Guide me" },
  "tools.guide.title": { es: "Te guío paso a paso", en: "I'll guide you step by step" },
  "tools.guide.sub": {
    es: "Toca un paso cuando estés listo. Vamos a tu ritmo.",
    en: "Tap a step when you're ready. We go at your pace.",
  },
  "tools.guide.step": { es: "Paso {n}", en: "Step {n}" },
  "tools.guide.next": { es: "Siguiente paso", en: "Next step" },
  "tools.guide.done": {
    es: "¡Listo! Terminaste el ejercicio.",
    en: "Done! You finished the exercise.",
  },

  "oracle.kicker": { es: "Oráculo", en: "Oracle" },
  "oracle.card.title": {
    es: "Escribe lo que intentas comprender.",
    en: "Write what you are trying to understand.",
  },
  "oracle.card.sub": {
    es: "Una pregunta, un problema, una decisión. Kionas te muestra lo que hay detrás y las perspectivas que ayudan a verlo.",
    en: "A question, a problem, a decision. Kionas shows what lies beneath it and the perspectives that help you see it.",
  },
  "oracle.card.cta": { es: "Empezar por una pregunta →", en: "Start with a question →" },
  "oracle.page.title": {
    es: "¿Qué estás intentando comprender?",
    en: "What are you trying to understand?",
  },
  "oracle.page.sub": {
    es: "Escríbelo como te salga. Kionas lee tu planteamiento y te propone la perspectiva filosófica que mejor lo ilumina, con el motivo de la elección.",
    en: "Write it however it comes. Kionas reads what you wrote and proposes the philosophical perspective that best illuminates it, with the reason for the choice.",
  },
  "oracle.placeholder": {
    es: "Ej.: No sé si debo seguir en este trabajo.",
    en: "E.g.: I don't know whether to stay in this job.",
  },
  "oracle.submit": { es: "Pensarlo con Kionas", en: "Think it with Kionas" },
  "oracle.submitting": { es: "Leyendo tu pregunta…", en: "Reading your question…" },
  "oracle.result.kicker": { es: "La perspectiva propuesta", en: "The proposed perspective" },
  "oracle.result.enter": {
    es: "Explorar esta perspectiva →",
    en: "Explore this perspective →",
  },
  "oracle.result.again": { es: "Plantear otra pregunta", en: "Ask another question" },
  "oracle.error": {
    es: "No se pudo encontrar una perspectiva ahora. Intenta de nuevo en un momento.",
    en: "Couldn't find a perspective right now. Try again in a moment.",
  },
  "oracle.back": { es: "Volver al umbral", en: "Back to threshold" },

  "report.kicker": { es: "Retrato", en: "Portrait" },
  "report.card.title": {
    es: "Un retrato de tu pensamiento.",
    en: "A portrait of your thinking.",
  },
  "report.card.sub": {
    es: "Patrones observables en tus propias palabras: temas que vuelven, tensiones y qué leer ahora.",
    en: "Observable patterns in your own words: recurring themes, tensions and what to read next.",
  },
  "report.card.cta": { es: "Ver mi retrato →", en: "See my portrait →" },

  "report.page.title": {
    es: "Cómo piensas, según tus propias palabras.",
    en: "How you think, in your own words.",
  },
  "report.page.sub": {
    es: "Leo cómo escribes a cada perspectiva y describo patrones observables: temas que reaparecen, cómo argumentas, qué tensiones dejas abiertas. No es un diagnóstico ni una evaluación clínica: es una lectura de tus textos, con sugerencias de lectura.",
    en: "I read how you write to each perspective and describe observable patterns: recurring themes, how you argue, which tensions you leave open. This is not a diagnosis or a clinical assessment: it is a reading of your texts, with reading suggestions.",
  },
  "report.generate": { es: "Generar mi retrato", en: "Generate my portrait" },
  "report.running": { es: "Leyendo tus textos…", en: "Reading your texts…" },
  "report.again": { es: "Volver a generar", en: "Generate again" },
  "report.back": { es: "Volver al umbral", en: "Back to threshold" },
  "report.error": {
    es: "No se pudo generar el retrato ahora. Intenta de nuevo en un momento.",
    en: "Could not generate the portrait right now. Try again in a moment.",
  },
  "report.hint": {
    es: "Necesitas haber conversado al menos un poco con alguna perspectiva para que el retrato tenga material que leer.",
    en: "You need at least a few exchanges with any perspective so the portrait has material to read.",
  },
  "report.archetype": { es: "Arquetipo", en: "Archetype" },
  "report.basedOn": {
    es: "Basado en {n} mensajes tuyos.",
    en: "Based on {n} of your messages.",
  },
  "report.signals": { es: "Señales", en: "Signals" },
  "report.signal.reflection": { es: "Reflexión", en: "Reflection" },
  "report.signal.lucidity": { es: "Lucidez", en: "Lucidity" },
  "report.signal.emotionalOpenness": { es: "Apertura emocional", en: "Emotional openness" },
  "report.signal.intellectualCuriosity": {
    es: "Curiosidad intelectual",
    en: "Intellectual curiosity",
  },
  "report.signal.discursiveDepth": { es: "Profundidad discursiva", en: "Discursive depth" },
  "report.writingStyle": { es: "Tu forma de escribir", en: "Your writing style" },
  "report.themes": { es: "Temas recurrentes", en: "Recurring themes" },
  "report.strengths": { es: "Fortalezas", en: "Strengths" },
  "report.shadows": { es: "Sombras", en: "Shadows" },
  "report.recommend.kicker": { es: "Para seguir creciendo", en: "To keep growing" },
  "report.recommend.topics": { es: "Temas a explorar", en: "Topics to explore" },
  "report.recommend.authors": { es: "Autores que te conviene leer", en: "Authors worth reading" },
  "report.recommend.ideas": { es: "Ideas para meditar", en: "Ideas to sit with" },
  "report.recommend.practices": { es: "Prácticas", en: "Practices" },
  "report.recommend.books": { es: "Libros recomendados", en: "Recommended books" },
  "report.recommend.nextVoice": { es: "Próxima voz sugerida", en: "Suggested next voice" },
  "report.recommend.enter": { es: "Entrar →", en: "Enter →" },

  // ── Umbral: qué es esto + conversación aleatoria ─────────────────
  "umbral.about.kicker": { es: "Qué es esto", en: "What this is" },
  "umbral.about.title": {
    es: "Conciencias reconstruidas",
    en: "Reconstructed minds",
  },
  "umbral.about.body": {
    es: "Cada voz de Kionas se levanta sobre cuatro capas: su biografía y su época, la obra que escribió, su temperamento y su forma de discutir, y —cuando existe— un corpus de fuentes indexadas del que puede citar. No es una enciclopedia que resume a un filósofo: es un interlocutor que sostiene sus convicciones, te contradice y te devuelve preguntas.",
    en: "Every Kionas voice stands on four layers: biography and era, the work they wrote, their temperament and way of arguing, and — where it exists — an indexed corpus of sources they can quote from. It is not an encyclopedia summarising a philosopher: it is an interlocutor who holds convictions, contradicts you and hands questions back.",
  },
  "umbral.random": { es: "Conversación aleatoria", en: "Random conversation" },
  "umbral.random.sub": {
    es: "Para indecisos: una mente al azar y una pregunta ya abierta.",
    en: "For the undecided: a random mind and a question already open.",
  },

  // ── Sugerencias de apertura ──────────────────────────────────────
  "chat.suggestions": { es: "Para romper el hielo", en: "To break the ice" },

  // ── Compartir fragmento ──────────────────────────────────────────
  "share.action": { es: "Compartir", en: "Share" },
  "share.kicker": { es: "Fragmento", en: "Fragment" },
  "share.title": { es: "Comparte este pasaje", en: "Share this passage" },
  "share.anonymous": {
    es: "Se comparte solo el pasaje y el nombre del pensador. Nunca tus datos ni el resto de la conversación.",
    en: "Only the passage and the thinker's name are shared. Never your data or the rest of the conversation.",
  },
  "share.social": { es: "Redes", en: "Social" },
  "share.copy": { es: "Copiar", en: "Copy" },
  "share.image": { es: "Imagen", en: "Image" },
  "share.toLibrary": { es: "Enviar a la Biblioteca", en: "Send to the Library" },
  "share.submitting": { es: "Enviando…", en: "Sending…" },
  "share.submitted": { es: "Enviado · pendiente de revisión", en: "Sent · pending review" },
  "share.copied": { es: "Copiado al portapapeles", en: "Copied to clipboard" },
  "share.failed": { es: "No se pudo compartir", en: "Could not share" },
  "share.tooShort": { es: "El pasaje es demasiado breve", en: "The passage is too short" },
  "share.close": { es: "Cerrar", en: "Close" },

  // ── Mesa redonda ─────────────────────────────────────────────────
  "mesa.kicker": { es: "Pon tu idea a prueba", en: "Put your idea to the test" },
  "mesa.card.title": { es: "Pon tu idea a prueba", en: "Put your idea to the test" },
  "mesa.card.sub": {
    es: "Mira cómo distintas perspectivas pueden interpretar, cuestionar o desafiar la misma idea.",
    en: "See how different perspectives can interpret, question or challenge the same idea.",
  },
  "mesa.card.cta": { es: "Ponerla a prueba →", en: "Put it to the test →" },
  "mesa.page.title": { es: "Pon tu idea a prueba", en: "Put your idea to the test" },
  "mesa.page.sub": {
    es: "Escribe la idea o la tensión que quieres examinar y elige las perspectivas que la van a confrontar. Puedes pedir otra ronda o una síntesis final.",
    en: "Write the idea or tension you want to examine and choose the perspectives that will confront it. You can ask for another round or a closing synthesis.",
  },
  "mesa.topic.label": { es: "Tema de la mesa", en: "Topic of the table" },
  "mesa.topic.placeholder": {
    es: "Ej.: ¿Es el sufrimiento necesario para una vida buena?",
    en: "E.g.: Is suffering necessary for a good life?",
  },
  "mesa.seats": { es: "Invitados ({n}/3)", en: "Guests ({n}/3)" },
  "mesa.seats.hint": { es: "Elige dos o tres.", en: "Choose two or three." },
  "mesa.seats.full": { es: "La mesa está completa", en: "The table is full" },
  "mesa.start": { es: "Abrir la mesa", en: "Open the table" },
  "mesa.round": { es: "Otra ronda", en: "Another round" },
  "mesa.synthesis": { es: "Síntesis final", en: "Closing synthesis" },
  "mesa.synthesis.kicker": { es: "Síntesis del moderador", en: "Moderator's synthesis" },
  "mesa.reset": { es: "Vaciar la mesa", en: "Clear the table" },
  "mesa.thinking": { es: "La mesa delibera…", en: "The table is deliberating…" },
  "mesa.error": {
    es: "La mesa no pudo reunirse. Inténtalo otra vez.",
    en: "The table could not convene. Try again.",
  },
  "mesa.roundLabel": { es: "Ronda {n}", en: "Round {n}" },
  "mesa.back": { es: "Volver", en: "Back" },

  // ── Modo Sócrates ────────────────────────────────────────────────
  "socrates.kicker": { es: "Hazte mejores preguntas", en: "Ask yourself better questions" },
  "socrates.card.title": { es: "Hazte mejores preguntas", en: "Ask yourself better questions" },
  "socrates.card.sub": {
    es: "Un modo de exploración basado en preguntas en lugar de respuestas prefabricadas.",
    en: "A mode of exploration built on questions instead of ready-made answers.",
  },
  "socrates.card.cta": { es: "Empezar →", en: "Begin →" },
  "socrates.page.title": { es: "Hazte mejores preguntas", en: "Ask yourself better questions" },
  "socrates.page.sub": {
    es: "Trae una idea que sostengas. No recibirás doctrina: recibirás preguntas hasta que veas de qué está hecha.",
    en: "Bring an idea you hold. You won't receive doctrine: you'll receive questions until you see what it's made of.",
  },
  "socrates.placeholder": { es: "Escribe tu idea…", en: "Write your idea…" },
  "socrates.send": { es: "Responder", en: "Reply" },
  "socrates.thinking": { es: "Sócrates escucha…", en: "Socrates is listening…" },
  "socrates.summary": { es: "Cerrar y resumir", en: "Close and summarise" },
  "socrates.summary.kicker": { es: "A dónde llegaste", en: "Where you arrived" },
  "socrates.restart": { es: "Empezar de nuevo", en: "Start again" },
  "socrates.error": {
    es: "No se pudo continuar. Inténtalo otra vez.",
    en: "Could not continue. Try again.",
  },

  // ── Biblioteca de Ideas ──────────────────────────────────────────
  "library.kicker": { es: "Biblioteca de Ideas", en: "Library of Ideas" },
  "library.card.title": { es: "Lo que otros preguntaron", en: "What others asked" },
  "library.card.sub": {
    es: "Pasajes y preguntas profundas compartidos por la comunidad, revisados uno a uno.",
    en: "Passages and deep questions shared by the community, reviewed one by one.",
  },
  "library.card.cta": { es: "Entrar a la biblioteca →", en: "Enter the library →" },
  "library.page.title": { es: "Biblioteca de Ideas", en: "Library of Ideas" },
  "library.page.sub": {
    es: "Fragmentos de conversación compartidos de forma anónima. Solo aparecen aquí después de una revisión.",
    en: "Conversation fragments shared anonymously. They only appear here after review.",
  },
  "library.all": { es: "Todas las voces", en: "All voices" },
  "library.empty": {
    es: "Todavía no hay fragmentos publicados. Comparte uno desde cualquier conversación.",
    en: "No published fragments yet. Share one from any conversation.",
  },
  "library.loading": { es: "Abriendo la biblioteca…", en: "Opening the library…" },
  "library.talk": { es: "Conversar con esta mente →", en: "Talk to this mind →" },
  "library.moderation": { es: "Moderación", en: "Moderation" },
  "library.pending": { es: "Pendientes ({n})", en: "Pending ({n})" },
  "library.pending.empty": { es: "Nada pendiente por ahora.", en: "Nothing pending right now." },
  "library.approve": { es: "Aprobar", en: "Approve" },
  "library.reject": { es: "Rechazar", en: "Reject" },
  "library.moderated": { es: "Listo", en: "Done" },
  "library.back": { es: "Volver", en: "Back" },

  // ── Newsletter ───────────────────────────────────────────────────
  "news.kicker": { es: "La pregunta de la semana", en: "Question of the week" },
  "news.title": { es: "Una pregunta, varias voces", en: "One question, several voices" },
  "news.sub": {
    es: "Cada semana enviamos una sola pregunta respondida por varios pensadores. Sin ruido, sin promociones.",
    en: "Each week we send a single question answered by several thinkers. No noise, no promotions.",
  },
  "news.placeholder": { es: "tu@correo.com", en: "you@email.com" },
  "news.submit": { es: "Suscribirme", en: "Subscribe" },
  "news.google": { es: "Continuar con Google", en: "Continue with Google" },
  "news.googleSub": { es: "Suscribirme con Google", en: "Subscribe with Google" },
  "news.submitting": { es: "Enviando…", en: "Sending…" },
  "news.done": {
    es: "Listo. Nos leemos el próximo domingo.",
    en: "Done. We'll write next Sunday.",
  },
  "news.already": {
    es: "Ese correo ya estaba en la lista.",
    en: "That address was already on the list.",
  },
  "news.error": {
    es: "No pudimos registrar ese correo.",
    en: "We couldn't register that address.",
  },
  "news.privacy": {
    es: "Guardamos el correo de tu cuenta de Google y, si lo entregas, tu número para el grupo de WhatsApp. Puedes pedir la baja cuando quieras.",
    en: "We store your Google account email and, if you provide it, your number for the WhatsApp group. You can unsubscribe whenever you like.",
  },
  "news.phoneLabel": { es: "Número de WhatsApp", en: "WhatsApp number" },
  "news.phonePlaceholder": { es: "+56 9 1234 5678", en: "+1 555 123 4567" },
  "news.phoneHint": {
    es: "Formato internacional, con código de país. Lo usamos solo para sumarte al grupo de WhatsApp.",
    en: "International format, with country code. Used only to add you to the WhatsApp group.",
  },
  "news.phoneInvalid": {
    es: "Escribe el número en formato internacional, por ejemplo +56912345678.",
    en: "Enter the number in international format, e.g. +15551234567.",
  },



  "about.kicker": { es: "Nosotros", en: "About us" },
  "about.title": {
    es: "Creemos que muchos problemas difíciles están mal formulados",
    en: "We believe many hard problems are badly formulated",
  },

  "about.intro.p1": {
    es: "Una decisión puede parecer binaria cuando esconde varias preguntas distintas.",
    en: "A decision can look binary when it hides several different questions.",
  },
  "about.intro.p2": {
    es: "Un conflicto puede parecer externo cuando parte de nuestra propia interpretación.",
    en: "A conflict can look external when it starts in our own interpretation.",
  },
  "about.intro.p3": {
    es: "Y una opinión puede parecer evidente sólo porque nunca examinamos sus supuestos. Kionas nació para explorar ese espacio.",
    en: "And an opinion can look obvious only because we never examined its assumptions. Kionas was born to explore that space.",
  },

  "about.what.title": { es: "Cómo trabajamos", en: "How we work" },
  "about.what.p1": {
    es: "Construimos perspectivas a partir de obra publicada y de guiones documentados que desarrolla nuestro equipo: qué conceptos son centrales, qué distingue ese pensamiento y qué no le corresponde decir.",
    en: "We build perspectives from published work and documented scripts developed by our team: which concepts are central, what distinguishes that thinking and what it should not say.",
  },
  "about.what.p2": {
    es: "No entrenamos modelos propios ni reproducimos personas. Cada perspectiva es una construcción editorial apoyada en tecnología de lenguaje existente; no pretende ser la persona histórica.",
    en: "We do not train our own models nor reproduce people. Each perspective is an editorial construction supported by existing language technology; it does not claim to be the historical person.",
  },
  "about.what.p3": {
    es: "Así cualquier persona puede poner su pregunta frente a esas formas de pensar, confrontarlas entre sí y llegar con más claridad a su propia decisión.",
    en: "This way anyone can put their question in front of those ways of thinking, set them against each other and reach their own decision with more clarity.",
  },

  "about.mission.title": { es: "Misión", en: "Mission" },
  "about.mission.p1": {
    es: "Ayudar a pensar mejor decisiones, problemas e ideas reales, sin entregar una respuesta única.",
    en: "To help people think real decisions, problems and ideas through better, without handing over a single answer.",
  },
  "about.mission.p2": {
    es: "El valor ya no está en acceder a información, sino en la capacidad de examinar supuestos, sostener contradicciones y decidir con criterio propio.",
    en: "Value no longer lies in access to information, but in the capacity to examine assumptions, hold contradictions and decide with your own judgement.",
  },

  "about.vision.title": { es: "Visión", en: "Vision" },
  "about.vision.p1": {
    es: "Un lugar donde una pregunta puede volverse más inteligente.",
    en: "A place where a question can become more intelligent.",
  },
  "about.vision.p2": {
    es: "Queremos que la filosofía aplicada sea un instrumento cotidiano de claridad, accesible en español e inglés, y no un privilegio académico.",
    en: "We want applied philosophy to be an everyday instrument of clarity, available in Spanish and English, and not an academic privilege.",
  },

  "about.values.title": { es: "Criterio editorial", en: "Editorial criteria" },
  "about.values.1.h": { es: "Fuentes", en: "Sources" },
  "about.values.1.p": {
    es: "Obra publicada y de dominio público, con literatura secundaria de referencia.",
    en: "Published, public-domain work, with reference secondary literature.",
  },
  "about.values.2.h": { es: "Precisión", en: "Precision" },
  "about.values.2.p": {
    es: "Preferimos una posición clara a una respuesta complaciente.",
    en: "We prefer a clear position to an agreeable answer.",
  },
  "about.values.3.h": { es: "Transparencia", en: "Transparency" },
  "about.values.3.p": {
    es: "Decimos qué es una perspectiva y qué no es. Nada de conciencias digitalizadas.",
    en: "We say what a perspective is and what it is not. No digitised consciousnesses.",
  },
  "about.values.4.h": { es: "Cuidado", en: "Care" },
  "about.values.4.p": {
    es: "Ante una señal de riesgo dejamos la filosofía de lado y ofrecemos ayuda concreta.",
    en: "Faced with a risk signal we set philosophy aside and offer concrete help.",
  },
  "about.values.5.h": { es: "Límites", en: "Limits" },
  "about.values.5.p": {
    es: "No es terapia, no es asesoría y no es un asistente general.",
    en: "It is not therapy, not advice and not a general assistant.",
  },
};

type Ctx = {
  lang: Language;
  setLang: (l: Language) => void;
  t: (key: keyof typeof T | string, vars?: Record<string, string>) => string;
};

const I18nCtx = createContext<Ctx>({
  lang: "es",
  setLang: () => {},
  t: (k) => String(k),
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>("es");

  useEffect(() => {
    const initial = detectInitial();
    setLangState(initial);
    if (typeof document !== "undefined") document.documentElement.lang = initial;
  }, []);

  const setLang = (l: Language) => {
    setLangState(l);
    try {
      window.localStorage.setItem(STORAGE_KEY, l);
    } catch {}
    if (typeof document !== "undefined") document.documentElement.lang = l;
  };

  const t = (key: string, vars?: Record<string, string>) => {
    const entry = T[key];
    let s = entry ? entry[lang] : key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
    return s;
  };

  return <I18nCtx.Provider value={{ lang, setLang, t }}>{children}</I18nCtx.Provider>;
}

export const useI18n = () => useContext(I18nCtx);

export function LanguageSelector({ className = "" }: { className?: string }) {
  const { lang, setLang } = useI18n();
  return (
    <div
      className={`inline-flex items-center rounded-md border border-border bg-card/40 p-0.5 text-micro uppercase tracking-widest ${className}`}
      role="group"
      aria-label="Language selector"
    >
      {(["es", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`rounded px-2 py-1 font-serif transition-colors ${
            lang === l
              ? "bg-primary/90 text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
