# Editorial y privacidad
- [x] Privacidad explícita en portada y memoria
- [x] 40 contenidos completos en 8 categorías, ES/EN
- [x] Comentarios con cuenta, revisión y reportes
- [x] Podcast trasladado a Editorial con redirección
- [x] Correos y documentos con marca Kionas.app
- [x] Footer y navegación actualizados
- [x] Verificación de seguridad, compilación y recorrido visual

# Cambio de marca a Kionas
- [x] Marca visible, textos y metadatos actualizados
- [x] Documentos legales y correos actualizados
- [x] Manifest, sitemap, robots e imágenes de marca actualizados
- [ ] Comprar y conectar kionas.app y www.kionas.app (requiere confirmación del propietario)
- [ ] Verificar y activar correos @kionas.app (requiere dominio conectado)
- [ ] Convertir kionas.app en dominio principal y conservar redirecciones desde pneum.app
- [ ] Renombrar y publicar la dirección alojada por Lovable

# Diálogos filosóficos y retirada de Mesa redonda
- [x] Corregir enrutado: /dialogos contenedor con Outlet + dialogos.index.tsx (catálogo) + detalle
- [x] Catálogo con selector de modo, buscador, filtro por familia y paginación (8 por página)
- [x] Modos Dialogar/Contrastar/Confrontar como controles reales
- [x] Selector de corriente dentro del diálogo y estado separado por corriente
- [x] Límite de 40 mensajes, sin envíos duplicados, conservar pregunta ante fallo, render sin marcas
- [x] Ficha de la tradición plegada por defecto
- [x] Retirada de Mesa redonda: /mesa redirige a /comparar conservando qid y seats
- [x] Eliminar menciones de Mesa en footer, Mi mapa, Umbral y sitemap
- [ ] Verificar generación real, continuación, selección desde catálogo y cambio de corriente en la vista previa
- [ ] Verificar filtros, paginación, móvil y redirección de Mesa

# Web institucional (B2B educación)
- [x] Mover la pantalla de inicio de la app a /app sin romper enlaces, sesión ni inicio con Google
- [x] Sistema visual institucional claro (marfil, azul profundo, bronce, salvia) acotado al sitio público
- [x] Home institucional en / con las 10 secciones, ES/EN
- [x] Páginas /plataforma, /soluciones, /instituciones, /metodologia, /pilotos, /nosotros, /contacto
- [x] Formulario de demostración con registro privado, validación y antispam
- [x] Lista de solicitudes en el panel de administración
- [x] Sitemap, metadatos, manifest y enlace discreto desde la app
- [x] QA escritorio/móvil, envío real del formulario y acceso a /app
- [x] Aviso por correo de cada solicitud a la dirección del propietario
- [ ] Asignar una cuenta administradora para ver las solicitudes (requiere indicar qué cuenta)

# Separación Kionas Website / Kionas Platform
- [x] Auditoría de dependencias reales y mapa de separación (docs/separation/SEPARATION.md)
- [x] Sitio institucional autónomo: compila, pruebas, páginas, enlaces a la app (kionas-website.zip)
- [x] Limpieza de la app probada en copia: compila, sin contenido institucional en el paquete móvil
- [ ] Importar y publicar Kionas Website como proyecto Lovable nuevo (paso manual del propietario)
- [ ] Conectar kionas.app a la web y app.kionas.app a esta app (requiere los dominios)
- [ ] Aplicar platform-cleanup.patch aquí y verificar (espera a que la web esté publicada)

# Evidencia en la web institucional
- [x] Verificar cada fuente del documento antes de publicar cifras
- [x] Cifras PISA 2025 en «El desafío educativo» y enlace discreto en la portada
- [x] Bloque «Educación en la era de la IA» en Metodología (portada y página)
- [x] Sección «Evidencia científica» entre Metodología y Pilotos
- [x] Puente evidencia → pilotos con indicadores propuestos
- [x] Página /evidencia con contexto, estudios, límites, glosario, validación y bibliografía
- [x] Revisión escritorio/móvil, ES/EN y enlaces a fuentes


# Kionas Docente (Fase 1)
- [x] Acceso solo para docentes aprobados (solicitud + aprobación del administrador)
- [x] Panel Docente con caja principal y materiales recientes
- [x] Catálogo de disciplinas con carrera personalizada
- [x] Generador y editor de guías (secciones, reordenar, versiones, IA contextual con aceptar/rechazar)
- [x] Generador y editor de exámenes (puntajes validados, pauta, auditor, regenerar pregunta)
- [x] Versión estudiante sin soluciones; PDF, DOCX e impresión A4/Carta
- [x] Mapas conceptuales editables (IA o manual, relaciones con nombre, SVG/PNG)
- [x] Mi biblioteca con búsqueda y filtros; duplicar; convertir en examen/mapa/clase
- [x] Planificador de clases sencillo
- [x] Pruebas de reglas y recorrido completo en el navegador
- [ ] Asignar la cuenta administradora que aprueba docentes (requiere confirmación del propietario)

# Kionas Docente (Fase 2)
- [x] Convertir materiales entre sí (guía/mapa/examen/clase) con vínculo al original
- [x] Panel de materiales relacionados y aviso cuando el original cambia
- [x] Analizador de argumentos: 10 dimensiones editables → guía, mapa argumentativo, preguntas o examen
- [x] Mapas avanzados: 10 mapas base, exploración de nodos, modo argumentativo, enfoque disciplinar, zoom/desplazamiento, búsqueda, filtros, contraer ramas, deshacer/rehacer, SVG/PNG/PDF y presentación
- [x] Biblioteca con colecciones privadas (nombres sugeridos) y archivo
- [x] Banco de preguntas: guardar desde exámenes, buscar/filtrar, revisar e insertar en otros exámenes
- [ ] Curador académico y Class Studio 2.0 (no solicitados todavía)
- [ ] Asignar dificultad/competencia con IA al guardar en el banco (hoy la indica el docente)

# Kionas Docente (Fase 3 · Etapa A — Profundidad intelectual)
- [x] Auditoría de fases anteriores y restricción: sin funciones para estudiantes ni LMS
- [x] Research Desk: concepto/pregunta/autor/teoría/problema/texto/caso, 6 modalidades, 3 profundidades, guardado y conversión
- [x] Concept Intelligence: matriz conceptual (significado → aplicaciones) con distinción etimológico/filosófico/empírico
- [x] Source Desk: texto pegado, TXT, PDF, DOCX y DOI; fuentes privadas; integridad verificada/proporcionada/pendiente
- [x] Análisis de fuentes con caché (resumen, tesis, conceptos, argumentos, citas comprobadas con página, preguntas, vacíos) y comparación
- [x] Usar fuentes al crear guías, exámenes, mapas y clases
- [x] Argument Clinic: steelman, contrapunto, prueba de supuestos, inferencias débiles, reconstrucción, comparación
- [x] Pruebas de reglas y verificación en la vista previa
- [ ] Etapa B (Case Studio): espera a que el docente la pida

# Kionas Docente (Fase 3 · Etapa E)
- [x] Teaching Insights: materiales creados, reutilizados, listos, mapas, tiempo activo, mediana hasta «listo», costo estimado, referencias y observaciones pendientes
- [x] Registro de tiempo activo por material (solo con actividad y pestaña visible; desactivable)
- [x] Preferencias: encabezado institucional, plantillas, valores por defecto, valor hora y moneda
- [x] Plantillas académica, editorial, seminario e institucional en vista de impresión, PDF y Word
- [x] Biblioteca: favoritos, etiquetas, filtros y otros materiales sobre el mismo concepto
- [x] Revisiones académicas guardadas con fragmento y estado de cada observación (pendiente, corregida, descartada)
- [x] Pruebas y verificación en la vista previa

# Kionas Docente (Fase 3 · Etapas C y D)
- [x] Curriculum Architect: programa con fundamentación, resultados, unidades, cronograma, evaluación y bibliografía; conversión a clases, guías, exámenes y mapas
- [x] Class Studio 3.0: formatos de clase, secuencias de varias sesiones, guion docente privado y conocimientos previos
- [x] Exam Studio 3.0: nivel cognitivo por pregunta, matriz de especificaciones, aviso de equilibrio cognitivo y distractores plausibles
- [x] Maps 3.0: genealogía, debate, tensión entre principios, problema e interdisciplinario
- [x] Revisión académica de cualquier material (sugerencias sin guardar ni aprobar)
- [x] Pruebas y verificación en la vista previa (programa y revisión generados; matriz probada)

## Kionas Platform 2.0 (brief de diciembre 2026)
- [x] P0: pregunta del Oráculo/Explorar se envía sola al elegir filósofo, una sola vez (sin reenvío al recargar)
- [x] P1: profundidad progresiva (Breve/Equilibrado/Profundo), nombres del menú, portada simplificada con ejemplo educativo, contraste en modo oscuro
- [x] P2: PDF de conversación y síntesis, enlaces privados revocables (copia fija, caducidad 7/30 días o nunca, sin indexar)
- [x] P3: motor socrático adaptativo (intervenciones A–F y andamiaje), Laboratorio de argumentos con extracción y orígenes, confrontación entre pensadores, cierre con revisión y caso de transferencia

# Kionas Docente — Rúbricas de pensamiento crítico
- [x] P1 Rúbrica analítica de seis dimensiones, niveles 1–4 y NO, versiones y exportación
- [x] P2 Generador de actividades alineadas y plantilla de decisión argumentada
- [x] P3 Banco de formas A–D con reservadas y plan pre/post contrabalanceado
- Fuera de alcance por decisión del dueño: corrección asistida y evaluación institucional (P4–P5)

# Retirada del Laboratorio de argumentos
- [x] Quitar la entrada del menú y el botón de la conversación
- [x] `/laboratorio` redirige al inicio
- [x] Eliminar la página, el mapa SVG y el código propio
- [x] Borrar los mapas guardados

# Ampliación filosófica y diálogo progresivo
- [x] P0 Auditar catálogo canónico, duplicados y consumidores sin alterar datos guardados
- [x] P1 Incorporar cinco autores y cuatro categorías con perfiles y fuentes
- [x] P2 Integrar catálogo, exploración, comparación, búsqueda y grafo existentes
- [x] P3 Validar y ajustar profundidad contextual compartida
- [x] P4 Verificar rigor, filtros, conteos y accesibilidad
- [x] P5 Ejecutar pruebas y recorridos reales en escritorio y móvil; documentar límites (docs/philosophical-expansion.md)

# Planes y Dodo Payments (modo de prueba)
- [x] Catálogo de 7 planes, permisos por función y avisos contextuales
- [x] Pago autenticado, webhook firmado e idempotente, portal de cliente
- [x] Docente / Docente Plus, Familia y segundo adulto con historiales privados
- [x] Pruebas de reglas, permisos y aislamiento familiar
- [x] Clave de prueba, secreto de webhook e ids de producto guardados; seis precios mensuales USD verificados
- [ ] Probar compra, suspensión y cancelación reales en modo de prueba (requiere lo anterior)
- [ ] Correo de invitación al segundo adulto
- [x] Kionas Integral (US$14, Explora + Profundiza): catálogo, /planes con ahorro, avisos, permisos y pruebas
- [x] `DODO_PRODUCT_INTEGRAL` guardado y precio verificado contra Dodo TEST
- [x] Invitación a los planes para el plan gratuito cada 2 interacciones (cerrable, pestañas, Integral recomendado)
