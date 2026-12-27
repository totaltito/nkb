# NKB — Especificación funcional y plan de implementación

**Producto:** Nursing Knowledge Base (NKB)  
**Autoría visible:** Desarrollada por Raúl Hernández EU  
**Estado:** Diseño funcional aprobado; implementación del rediseño pendiente de aprobación por etapas.  
**Repositorio:** https://github.com/totaltito/nkb  
**Aplicación actual:** https://totaltito.github.io/nkb/

---

## 1. Propósito y principios

NKB será una biblioteca científica personal y un entorno de aprendizaje para enfermería. Su finalidad es ayudar a comprender, relacionar y estudiar conocimiento científico, no convertirse en una herramienta de administración que agregue trabajo.

### Principios obligatorios

1. **Estudiar primero:** la lectura, comprensión y continuidad del aprendizaje deben ser más fáciles que registrar o administrar información.
2. **Local-first y offline-first:** los datos personales se guardan en el dispositivo. Las funciones básicas de consulta y estudio de contenido guardado deben seguir disponibles sin conexión.
3. **Una sola fuente de verdad:** cada artículo, patología, concepto, caso o nota se registra una vez y se relaciona con otros elementos.
4. **Trazabilidad:** las afirmaciones científicas deben conservar su fuente, ubicación y fragmento cuando corresponda.
5. **Separación de procedencia:** distinguir contenido publicado, síntesis NKB, notas personales y contenido generado por IA.
6. **Control del usuario:** las sugerencias son opcionales; la IA no modifica apuntes ni relaciones automáticamente.
7. **No inventar:** los datos no disponibles se marcan como no informados o no verificados. Nunca se inventan autores, DOI, resultados, muestras, conclusiones ni niveles de evidencia.
8. **Progreso sin presión:** no habrá rachas, calificaciones obligatorias, rankings ni fechas límite impuestas.
9. **Privacidad clínica:** no almacenar datos identificables de pacientes ni enviar casos, notas o PDFs a servicios externos sin acción explícita del usuario.
10. **Evolución conservadora:** cada etapa se implementa y valida por separado, preservando datos y funciones existentes.
11. **Estudio antes que tecnología:** antes de desarrollar cualquier función, preguntar si facilita encontrar información, comprenderla, relacionarla, aprenderla o retomar el estudio. Si no mejora claramente alguno de esos objetivos, no se implementa.
12. **Amplitud útil antes que profundidad innecesaria:** priorizar una experiencia de estudio completa y coherente por sobre perfeccionar indefinidamente un único módulo o crear herramientas complejas de uso marginal.

## 2. Usuarios, dispositivos y restricciones

- Uso prioritario: teléfono Android, especialmente pantallas móviles.
- Navegador inicial: Chrome para Android.
- No se requiere PC para el uso cotidiano.
- No se requiere experiencia de programación.
- Preferencia por soluciones gratuitas y servicios con modalidad gratuita; no prometer gratuidad ilimitada de servicios externos.
- No habrá backend ni cuentas obligatorias en la primera arquitectura.
- No habrá IA local en el teléfono como requisito.
- La aplicación publicada no debe perder sus datos actuales durante el rediseño.

## 3. Estructura principal y navegación

### 3.1 HUB de estudio

El HUB será la pantalla de inicio y mostrará información útil y dinámica:

- Continuar último estudio, siempre visible.
- Patologías y casos en curso.
- Novedades científicas.
- Sugerencias de aprendizaje.
- Resumen de progreso.
- Accesos a Patologías, Biblioteca científica, Estudio, Conocimientos y Mi progreso.
- Accesos rápidos para crear una nota o una pregunta.

El HUB será personalizable: reordenar tarjetas, ocultar secciones y restaurar la disposición inicial. No se impondrán metas ni se interrumpirá el estudio con avisos.

### 3.2 Navegación global

- Barra inferior para las áreas principales.
- Buscador global accesible desde cualquier sección.
- Acceso rápido a notas y preguntas.
- Ruta de navegación contextual cuando sea útil.
- Acceso directo al último punto de estudio.
- Navegación adaptada a pantallas pequeñas; evitar menús densos y controles pequeños.

### 3.3 Cinco áreas principales

1. **Patologías:** catálogo y espacios permanentes de conocimiento.
2. **Biblioteca científica:** registro único de artículos, guías y fuentes.
3. **Estudio:** lectura y aprendizaje contextual.
4. **Conocimientos:** síntesis, conceptos, relaciones y glosario.
5. **Mi progreso:** continuidad, objetivos, preguntas y apuntes.

Los casos clínicos son entidades separadas, relacionadas con una o más patologías.

## 4. Biblioteca de patologías y casos

### 4.1 Catálogo

Catálogo inicial amplio, organizado por sistemas:

- Cardiovascular.
- Respiratorio.
- Renal y urinario.
- Neurológico.
- Digestivo.
- Endocrino y metabólico.
- Hematológico.
- Musculoesquelético.
- Inmunológico y reumatológico.
- Dermatológico.
- Infeccioso.
- Ginecológico y obstétrico.
- Otros.

El usuario podrá agregar, editar y personalizar patologías. Cada una mostrará su nivel de desarrollo: básico, en estudio o desarrollado.

El contenido introductorio del catálogo debe identificarse claramente como introductorio y pendiente de verificación cuando no tenga fuentes. No debe presentarse como evidencia validada.

### 4.2 Patologías modelo

Se prepararán cinco modelos de referencia:

- **Cardiovascular:** primer modelo completo; estenosis mitral como primera patología desarrollada.
- **Renal y urinario:** modelo preparado para desarrollo posterior.
- **Respiratorio:** modelo preparado para desarrollo posterior.
- **Digestivo:** modelo preparado para desarrollo posterior.
- **Inmunológico y reumatológico:** modelo preparado para desarrollo posterior.

La estructura común de cada patología incluirá anatomía, fisiología normal, fisiopatología, manifestaciones y evolución, evaluación/diagnóstico, tratamiento, farmacología y cuidados de enfermería.

### 4.3 Relaciones entre patologías y conceptos

- Una patología puede relacionarse con varias patologías, conceptos, artículos y casos.
- Las relaciones pueden crearse manualmente o sugerirse automáticamente.
- Cada sugerencia automática debe explicar el motivo.
- Debe distinguirse una relación respaldada por fuentes de una asociación pendiente de verificar.
- Ninguna relación propuesta se confirma sin aprobación del usuario.

### 4.4 Casos

- Un caso es independiente de la patología y puede relacionarse con varias.
- Se permiten varios casos activos.
- Estados: en curso, pausado, cerrado y reabierto.
- Cerrar o pausar no elimina el caso ni los conocimientos relacionados.
- Debe conservarse el historial.
- No incluir identificadores personales ni datos que permitan reconocer pacientes.

## 5. Biblioteca científica y búsqueda

### 5.1 Registro único de artículos

Un artículo se registra una sola vez y puede vincularse a múltiples patologías, conceptos y casos. La biblioteca se puede consultar desde una patología o desde el apartado general.

### 5.2 Fuentes y funciones

- **PubMed:** descubrimiento de literatura biomédica e indexación MEDLINE.
- **Europe PMC:** literatura biomédica y acceso a abstracts y textos completos disponibles.
- **Cochrane Library:** revisiones sistemáticas y otras evidencias Cochrane; disponibilidad sujeta a acceso del proveedor.
- **OpenAlex:** descubrimiento y metadatos académicos.
- **Crossref:** metadatos y resolución de DOI.
- **Guías:** sociedades científicas y organismos oficiales.

La interfaz debe indicar qué fuentes se consultaron, cuáles no respondieron o no estuvieron disponibles y las limitaciones de cobertura. No prometer exhaustividad.

### 5.3 Búsqueda por dos dimensiones

El usuario podrá combinar áreas e intenciones, además de escribir una pregunta libre.

**Área:** fisiología, fisiopatología, manifestaciones/evolución, evaluación/diagnóstico, tratamiento, farmacología y cuidados de enfermería.

**Intención:** fundamentos, profundizar mecanismo, evidencia reciente, comparar tratamientos, guías, estudios clínicos y casos clínicos (estos últimos solo cuando se soliciten).

No priorizar reportes de casos para búsquedas de fundamentos o fisiopatología. La actualidad no debe desplazar evidencia fundamental. Una publicación reciente no equivale automáticamente a un cambio de conocimiento.

### 5.4 Presentación de resultados

Tres grupos visuales, sin duplicar registros:

1. Fundamentales: fisiología, fisiopatología y mecanismos.
2. Aportes recientes.
3. Guías y evidencia clínica.

Un artículo puede aparecer en más de un grupo mediante relaciones, sin duplicarse en la base de datos.

### 5.5 Lectura y evaluación

**Vista rápida:** objetivo, pregunta, diseño, resultados, conclusiones, limitaciones y relevancia.

**Estudio profundo:** texto completo cuando esté legítimamente disponible, análisis crítico, explicación, relación con patología/enfermería y apuntes.

Cinco criterios separados y editables manualmente:

- Pertinencia.
- Aporte educativo.
- Calidad metodológica.
- Actualidad.
- Aplicabilidad clínica.

No se calcula una nota única. Se muestran razones explícitas. No se infiere calidad solo por tipo de publicación ni se confunde abstract con texto completo.

## 6. Entorno de estudio y aprendizaje progresivo

### 6.1 Niveles de explicación

El usuario puede comenzar en cualquier nivel, avanzar, retroceder o desviarse:

1. Fundamentos: funcionamiento normal.
2. Mecanismo: fisiopatología.
3. Integración clínica: manifestaciones, diagnóstico y tratamiento.
4. Aplicación en enfermería: vigilancia, intervenciones, complicaciones y fundamentos.

Las explicaciones deben construirse a partir de artículos seleccionados, conservar referencias y separar evidencia de interpretación.

### 6.2 Espacio de lectura

- Lectura por secciones.
- Panel lateral de notas que se abre y oculta, adaptado a móvil.
- Referencias, conceptos, preguntas pendientes y fragmentos PDF relacionados.
- Guardado automático del punto exacto de lectura (sección y posición aproximada).
- Opción de reiniciar la lectura.
- Funcionamiento offline para el contenido guardado.

### 6.3 Anatomía, fisiología y recursos visuales

El objetivo de los recursos visuales es facilitar la comprensión, no aumentar la complejidad técnica de NKB. El modelo cardiovascular especializado existente se conserva como recurso diferencial, sujeto a validación y a los límites didácticos ya documentados. Para los demás sistemas no se desarrollarán simuladores ni modelos interactivos especializados por defecto.

Se priorizarán diagramas, ilustraciones, fotografías educativas y animaciones breves cuando aporten una ventaja clara para comprender una estructura o proceso. Se podrán enlazar recursos externos fiables o mostrar recursos ligeros seleccionados; no se construirá una plataforma compleja de gestión de medios.

Criterios para cada recurso:
- Debe explicar o aclarar un concepto concreto del tema estudiado.
- Debe proceder de una fuente identificable y contar con permiso/licencia de uso compatible; registrar atribución y enlace.
- Debe cargarse bajo demanda, con carga diferida y formatos/tamaños adecuados para móvil.
- No debe aumentar de forma relevante el paquete inicial ni bloquear el uso de la aplicación.
- Si el recurso externo deja de estar disponible, el contenido de estudio y la referencia deben seguir siendo comprensibles.
- No se descargará ni almacenará en caché offline automáticamente salvo que exista una necesidad de estudio clara y una decisión explícita.

No añadir imágenes decorativas ni recursos por completar un catálogo. Si un texto o esquema sencillo explica mejor el concepto, no hace falta una imagen.

## 7. Conocimientos, apuntes, etiquetas y glosario

### 7.1 Tres espacios separados

- Conocimiento científico publicado.
- Síntesis NKB.
- Mis apuntes.

El usuario puede editar síntesis y apuntes, pero no el contenido original de los artículos. Las actualizaciones no sobrescriben apuntes personales.

### 7.2 Apuntes y preguntas

Mis apuntes incluye notas, dudas, reflexiones, conceptos por revisar e ideas/conexiones. Las preguntas pendientes pueden tener estados: pendientes, en revisión, resueltas o descartadas, conservando historial de resueltas.

No se creará una bitácora duplicada.

### 7.3 Etiquetas

- Sugerir etiquetas contextuales al escribir.
- Priorizar las existentes.
- Permitir nuevas etiquetas y múltiples etiquetas por elemento.
- Detectar duplicados, sinónimos y posibles fusiones.
- Permitir jerarquías.
- El usuario aprueba toda asignación, fusión o reorganización.

### 7.4 Glosario científico

- Términos médicos y de enfermería.
- Definiciones sencillas y técnicas.
- Explicaciones progresivas.
- Sinónimos y abreviaturas.
- Ejemplos relacionados con patologías.
- Referencias.
- Definiciones personales.
- Diferenciar definición publicada, sugerencia de IA y definición personal.

Durante la lectura podrá sugerir términos importantes. Debe comprobar duplicados y pedir aprobación antes de agregarlos.

## 8. Asistente de IA y traducción

### 8.1 Funciones

El asistente podrá explicar, profundizar, comparar, relacionar, analizar críticamente y crear apuntes. Podrá iniciarse desde un artículo, patología, concepto o pregunta libre.

### 8.2 Contexto integrado

Al consultar una patología podrá usar, según autorización del usuario, artículos, síntesis NKB, apuntes, conceptos, fragmentos seleccionados de PDFs, preguntas y casos relacionados.

El usuario podrá incluir o excluir fuentes y elementos del contexto. No se enviará contenido personal automáticamente.

### 8.3 Reglas de seguridad y trazabilidad

- Toda salida de IA es un borrador revisable.
- Distinguir contenido de fuente, síntesis e interpretación de IA.
- Vincular referencias verificables y ubicaciones cuando existan.
- No inventar citas ni datos.
- No modificar apuntes ni relaciones automáticamente.
- No diagnosticar ni sustituir juicio clínico, protocolos institucionales o supervisión profesional.
- No enviar casos, apuntes o PDFs a servicios externos sin acción explícita.

### 8.4 Modalidad

- Primera modalidad: uso manual con ChatGPT u otra IA, copiando resultados revisados a NKB.
- IA cloud opcional en una etapa futura.
- No implementar IA local en el Motorola como requisito.
- Nunca guardar claves API en el frontend. Cualquier integración cloud segura requerirá una arquitectura de servidor/proxy y evaluación de costos, privacidad y límites.
- La biblioteca y el estudio guardado deben funcionar sin IA.

### 8.5 Traducción

DeepL y LibreTranslate podrán evaluarse como opciones para abstracts. Conservar siempre el original, mostrar traducción debajo, identificar el servicio, permitir copiar/guardar y advertir posibles errores terminológicos. No traducir automáticamente PDFs completos. No prometer servicios gratuitos ilimitados.

## 9. Autoevaluación y progreso

### 9.1 Autoevaluación

Opcional, sin notas ni calificaciones obligatorias:

- Selección múltiple.
- Respuesta breve.
- Fisiología y fisiopatología.
- Farmacología.
- Aplicación a enfermería.
- Casos integradores de aprendizaje (sin simulación de decisiones clínicas).

Puede generar preguntas a partir de un artículo individual guardado, vinculadas a sus objetivos, metodología, resultados, conclusiones y limitaciones. No se generarán cuestionarios que mezclen varios artículos.

Las preguntas generadas por IA son borradores revisables. El feedback debe incluir explicación y referencias cuando estén disponibles.

### 9.2 Seguimiento

Registro automático de temas y secciones estudiadas, último punto de lectura, artículos consultados, conceptos revisados, preguntas pendientes, avance por patología y última actividad.

El tiempo de estudio, si se muestra, será orientativo. El sistema permite retomar donde se dejó y evita repetir contenido innecesariamente.

### 9.3 Objetivos y rutas

- Objetivos personales sin fechas límite.
- Rutas de aprendizaje adaptables y reordenables.
- Posibilidad de saltar o cambiar etapas.
- Sugerencias de repaso opcionales y configurables.
- Sugerencias discretas al finalizar una sesión, no interrupciones durante el estudio.
- Se puede aceptar, ignorar o posponer cada sugerencia.

## 10. Actualización científica

Al abrir la aplicación con conexión podrá comprobar novedades; también habrá botón de actualización manual. No se promete actualización periódica en segundo plano con el navegador cerrado.

La implementación actual revisa hasta tres patologías y cinco resultados por patología, priorizando publicaciones de los últimos tres años. La comparación se limita a los resultados recuperados por esas consultas; no es una vigilancia exhaustiva ni una revisión sistemática.

Los cambios de metadatos y resumen se registran con fecha, fuente y enlace. Se conserva el dato anterior y el nuevo, y el usuario puede aplicar o descartar cada cambio. La clasificación como ampliación, modificación o posible contradicción es manual y requiere leer la fuente; no se infiere automáticamente. Los datos nuevos nunca reemplazan automáticamente el artículo, la síntesis ni los apuntes.

## 11. Buscador global

Un único buscador global sobre patologías, casos, artículos, resúmenes, conceptos, explicaciones, notas, bitácora/apuntes, preguntas, PDFs con texto indexable, rutas y objetivos.

Filtros por sistema, tema, tipo y fecha. Los resultados muestran relaciones y contexto. No crear un buscador duplicado ni obligar a usar favoritos para localizar contenido.

## 12. Diseño visual y accesibilidad

Dos temas seleccionables desde Configuración:

- **Científico:** azul y turquesa.
- **Elegante:** azul oscuro, blanco y turquesa.

Ambos con modo claro y oscuro, intercambiables sin pérdida de datos. El usuario puede personalizar colores predeterminados.

Colores de área:

- Fisiología: azul.
- Fisiopatología: rojo.
- Diagnóstico: violeta.
- Tratamiento: verde.
- Farmacología: ámbar.
- Enfermería: turquesa.

El color nunca será el único indicador. Debe existir contraste suficiente en ambos modos.

Criterios: diseño moderno, profesional, limpio y no saturado; mobile-first; botones grandes; texto ajustable y legible; lectura cómoda; navegación simple; transiciones suaves; compatibilidad con lector de pantalla cuando sea posible.

Autoría visible y discreta: **“Desarrollada por Raúl Hernández EU”** en inicio, Acerca de NKB y créditos/documentación.

## 13. Datos, privacidad, respaldo y offline

### 13.1 Arquitectura inicial

Mantener la PWA existente:

- React + TypeScript + Vite.
- Service Worker / vite-plugin-pwa.
- IndexedDB + Dexie.
- fflate y Zod para respaldos y validación.
- GitHub Pages para publicar la aplicación.
- Sin backend ni cuentas obligatorias en primera etapa.

GitHub aloja código, no datos personales del usuario. La biblioteca y los datos permanecen en el dispositivo.

### 13.2 Offline

Disponible offline: patologías guardadas, casos, apuntes, artículos guardados, PDFs locales, glosario, conceptos, progreso y recursos interactivos descargados.

Requieren conexión: nuevas búsquedas externas, actualización científica, traducciones y servicios externos de IA.

### 13.3 Respaldo y restauración

- Exportar/importar ZIP.
- Opción habitual sin PDF.
- Opción de respaldo con documentos: incluir todos o seleccionar PDFs.
- Restauración debe conservar relaciones e IDs o remapearlos de forma segura.
- Importación conservadora, sin sobrescribir datos locales silenciosamente.
- Protección con contraseña y cifrado real del contenido del respaldo.
- Confirmar antes de compartir o exportar documentos.

### 13.4 Seguridad

- PIN o biometría opcionales si el dispositivo y navegador lo permiten.
- Diferenciar bloqueo de interfaz de cifrado real.
- Papelera y confirmación antes de eliminar.
- Guardado automático y recuperación ante cierres.
- No almacenar datos identificables de pacientes.
- No subir datos privados, PDFs protegidos ni claves a GitHub.

La protección de datos locales y el cifrado de respaldos deben diseñarse y probarse; no afirmar que existe cifrado local completo si solo hay bloqueo de pantalla.

## 14. Arquitectura de información y modelo de datos futuro

El modelo deberá contemplar entidades independientes y relaciones muchos-a-muchos cuando corresponda:

- Sistema/especialidad.
- Patología.
- Caso.
- Artículo/fuente.
- Concepto/glosario.
- Afirmación científica.
- Respaldo de afirmación (artículo, página/sección, fragmento, tipo de relación).
- Síntesis NKB.
- Nota personal.
- Pregunta pendiente.
- Etiqueta.
- Ruta/objetivo.
- Sesión/posición de lectura.
- Documento PDF y anotaciones.
- Evaluación/criterios de artículo.
- Cuestionario y preguntas.
- Preferencias de interfaz y avisos.

Antes de migrar IndexedDB se debe definir un esquema versionado, migraciones Dexie, validación Zod, compatibilidad con respaldos anteriores y pruebas de restauración. Los registros actuales de fichas, artículos, afirmaciones, casos y preguntas deben preservarse.

## 15. Plan de implementación por etapas

Cada etapa debe desarrollarse en cambios pequeños, con pruebas, revisión móvil y respaldo. No se avanza a la siguiente sin aprobación explícita del usuario.

### Etapa 0 — Especificación y diseño técnico
- Consolidar requisitos y criterios de aceptación.
- Mapear pantallas y navegación.
- Definir modelo de datos y migraciones.
- Definir estrategia de respaldo, privacidad y accesibilidad.
- Identificar riesgos y dependencias.
- **No modificar la aplicación publicada.**

### Etapa 1 — Base visual y navegación
- HUB inicial.
- Barra inferior, buscador global accesible y accesos rápidos.
- Dos temas y modo claro/oscuro.
- Autoría y Acerca de NKB.
- Mantener accesibles las funciones actuales durante la transición.

### Etapa 2 — Biblioteca de patologías
- Catálogo inicial por sistemas.
- Crear/editar patologías.
- Relaciones patología-concepto-caso-artículo.
- Estados de desarrollo.
- Modelo cardiovascular como recurso especializado; los demás sistemas se organizan con contenidos de estudio y recursos visuales seleccionados, sin exigir simuladores propios.
- No presentar contenido no verificado como evidencia.

### Etapa 3 — Biblioteca científica unificada
- Artículos únicos y relaciones múltiples.
- Clasificación en tres grupos.
- Búsqueda por área e intención.
- Vista rápida y estudio profundo.
- Cinco criterios de evaluación independientes.
- Conservar integración actual con fuentes y búsquedas.

### Etapa 4 — Conocimientos y entorno de estudio
- Separación fuente/síntesis/apuntes.
- Lectura por secciones y panel de notas.
- Guardado de posición.
- Conceptos y relaciones trazables.
- Etiquetas y preguntas pendientes.

### Etapa 5 — Modelo cardiovascular interactivo
- Anatomía y fisiología normal.
- Esquemas tocables.
- Animaciones del ciclo cardíaco y flujo sanguíneo.
- Comparación normal/estenosis mitral.
- Contenido científico revisado y referencias.
- Probar rendimiento y uso offline en Android.

### Etapa 6 — PDF y documentos
- Lector integrado.
- Almacenamiento local, búsqueda, marcadores y anotaciones.
- Vincular fragmentos a apuntes y afirmaciones.
- Respaldo selectivo de PDFs.
- OCR solo si es viable en rendimiento y almacenamiento.

### Etapa 7 — Glosario, progreso y objetivos
- Glosario integrado y sugerencias aprobables.
- Seguimiento automático y continuidad.
- Objetivos y rutas flexibles.
- HUB con progreso y sugerencias al finalizar sesión.

### Etapa 8 — Autoevaluación
- Preguntas voluntarias.
- Cuestionarios por artículo individual.
- Explicaciones y referencias.
- Identificación de temas a reforzar sin calificaciones.

### Etapa 9 — Asistente IA y traducción
- Flujo manual guiado primero.
- Contexto seleccionable por patología.
- Borradores trazables.
- Evaluar integración cloud y traducción solo después de revisar costos, privacidad y límites.

### Etapa 10 — Actualizaciones y ampliación de modelos
- Comprobación de novedades.
- Comparación de síntesis anterior/nueva.
- Recursos visuales educativos seleccionados para los sistemas restantes, solo cuando aporten valor al estudio.
- Ampliación del catálogo y mejora de los contenidos de estudio.

## 16. Criterios de aceptación transversales

Una etapa no se considera terminada hasta que:

1. No pierde ni altera datos existentes.
2. Mantiene compatibilidad con respaldos previos o documenta y prueba la migración.
3. Funciona en móvil Android y en pantallas pequeñas.
4. Sus controles son legibles, accesibles y cómodos.
5. No depende de conexión para contenido que se prometió offline.
6. No presenta datos no verificados como hechos.
7. No envía información a servicios externos sin consentimiento.
8. Incluye pruebas automatizadas para lógica y migraciones relevantes.
9. Pasa `npm ci`, `npm test` y `npm run build`.
10. Se revisa el despliegue y se prueba la versión publicada antes de darla por finalizada.
11. Se informa claramente qué está implementado, qué es preliminar y qué queda pendiente.

## 17. Riesgos y decisiones técnicas que requieren evaluación

- **Alcance:** el proyecto es grande; priorizar etapas pequeñas y evitar implementar varias áreas complejas simultáneamente.
- **Contenido clínico:** los modelos y animaciones requieren fuentes fiables y revisión; no generar contenido clínico como si estuviera validado.
- **Animaciones:** preferir SVG/HTML/CSS o recursos ligeros interactivos; probar memoria, batería y rendimiento Android.
- **PDF:** búsqueda y OCR pueden aumentar almacenamiento y consumo; OCR queda condicionado a viabilidad.
- **Cifrado:** el ZIP con contraseña debe usar cifrado autenticado y derivación de clave adecuada; no basta con ocultar o comprimir el archivo.
- **IA cloud:** una aplicación estática no puede proteger secretos API. Requiere backend/proxy seguro y análisis de costos.
- **Fuentes externas:** límites, disponibilidad, licencias y acceso completo varían por proveedor.
- **Catálogo amplio:** la cobertura inicial debe distinguir contenido introductorio de contenido desarrollado y referenciado.
- **Sincronización:** no incluir sincronización automática entre dispositivos en la primera versión; usar exportación/importación hasta diseñar una opción segura.

## 18. Fuera de alcance inicial

- IA local ejecutándose en el Motorola.
- Backend, cuentas obligatorias y sincronización automática.
- Simulaciones de toma de decisiones clínicas.
- Cuestionarios que mezclen varios artículos.
- Mapas conceptuales como herramienta independiente.
- Bitácora separada de Mis apuntes.
- Buscador duplicado o sistema paralelo de favoritos para localizar contenido.
- Envío automático de información privada a IA o servicios externos.
- Sustituir juicio clínico, diagnóstico profesional o protocolos institucionales.

---

**Regla de trabajo:** el diseño funcional está aprobado, pero cada etapa de implementación debe presentarse, probarse y aprobarse antes de comenzar la siguiente. La aprobación de este documento no autoriza cambios masivos ni publicación automática del rediseño.
