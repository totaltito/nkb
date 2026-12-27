# Diseño del sistema reutilizable de modelos interactivos de NKB

**Estado:** diseño parcialmente implementado; documento actualizado al 27-12-2026.  
**Alcance:** arquitectura funcional y técnica, estado real y trabajo pendiente.  
**Punto de partida:** el sistema reutilizable ya está integrado en la aplicación; los contenidos incluidos siguen siendo introductorios y pendientes de verificación científica.

## 1. Objetivo

Evitar que cada modelo quede programado directamente dentro de una patología. NKB debe poder reutilizar un mismo recurso educativo en distintas patologías y permitir que una patología reúna varios modelos, explicaciones y variantes.

Ejemplo: el modelo del ciclo cardíaco puede servir para estenosis mitral, insuficiencia mitral, estenosis aórtica e insuficiencia cardíaca. Cada patología puede destacar alteraciones distintas sin duplicar el funcionamiento normal.

## 2. Situación actual y problema

El sistema ya no depende de una condición específica para mostrar el modelo solo en estenosis mitral. El catálogo y la pantalla de vínculos están separados: `src/modelos.ts` define los modelos y `src/ModelosPatologia.tsx` permite vincularlos o desvincularlos desde cada patología. La relación se guarda dentro de `Patologia.relaciones` con el tipo `modelo`.

El modelo cardiovascular compara el ciclo normal, la estenosis mitral y la insuficiencia mitral. Además, el catálogo contiene modelos introductorios secuenciales de ventilación/perfusión, nefrona, digestión/absorción y respuesta inmunitaria. Estos cuatro utilizan un componente secuencial genérico, no simulaciones fisiológicas cuantitativas.

**Dirección de evolución:** mantener separado el catálogo, los vínculos, el contenido educativo y los componentes visuales; completar progresivamente las referencias, la revisión científica y las visualizaciones específicas.

## Estado de implementación

| Elemento | Estado actual |
|---|---|
| Catálogo independiente | Implementado en `src/modelos.ts` |
| Vínculos entre patologías y modelos | Implementados mediante relaciones locales de tipo `modelo` |
| Ciclo cardíaco | Visualización propia con variantes normal, estenosis e insuficiencia mitral |
| Ventilación/perfusión | Secuencia educativa introductoria |
| Nefrona y formación de orina | Secuencia educativa introductoria |
| Digestión y absorción | Secuencia educativa introductoria |
| Respuesta inmunitaria | Secuencia educativa introductoria |
| Componentes visuales | Registro básico por tipo de componente; visualización cardiovascular y secuencial |
| Verificación científica | Pendiente en los cinco modelos; los enlaces de fuentes son punto de partida, no una validación completa |
| Vínculos afirmación-fuente y revisión por secciones | Pendientes de ampliar |

**Límite importante:** los modelos secuenciales son recursos didácticos cualitativos. No calculan resultados individuales, no sustituyen una simulación fisiológica validada ni sirven para diagnóstico o decisiones clínicas.

## 3. Conceptos principales

### 3.1 Modelo educativo

Es un recurso interactivo que explica un mecanismo, estructura, proceso o relación fisiológica. Tiene identidad propia y puede estar relacionado con varias patologías.

Ejemplos:
- Ciclo cardíaco.
- Hemodinámica y flujo a través de válvulas.
- Mecánica ventilatoria.
- Intercambio gaseoso.
- Filtración glomerular.
- Equilibrio hidroelectrolítico.
- Inflamación y respuesta inmunitaria.

### 3.2 Vínculo con una patología

Relaciona un modelo con una patología e indica por qué es útil allí. Una patología puede tener varios modelos; un modelo puede utilizarse en muchas patologías.

El vínculo puede incluir:
- Propósito educativo dentro de esa patología.
- Orden sugerido, sin obligar a seguirlo.
- Variante o alteración que se quiere destacar.
- Nivel de desarrollo y estado de revisión del contenido específico.

### 3.3 Variante o escenario educativo

Es una presentación alternativa de un mismo modelo para comparar una condición normal con una alteración. No es una patología independiente ni una simulación clínica.

Ejemplo del ciclo cardíaco:
- Funcionamiento fisiológico.
- Estenosis mitral: resistencia al llenado ventricular y consecuencias hemodinámicas.
- Insuficiencia mitral: flujo retrógrado durante la sístole.

Las variantes no deben inventar cálculos ni resultados individuales. Si no hay un modelo cuantitativo validado, la comparación será explícitamente cualitativa.

### 3.4 Componente visual

Es la pieza de interfaz que representa el contenido: esquema anatómico, flujo, secuencia temporal, comparación, gráfica conceptual o explorador de estructuras. Debe poder recibir diferentes datos sin tener que reconstruir toda la pantalla.

## 4. Cómo se organizará

La relación general será:

`Sistema → Patología → Vínculos → Modelos educativos → Variantes y bloques de contenido`

El modelo también puede estar vinculado a más de una patología. No se copiará el mismo modelo para cada una.

### Ejemplo ilustrativo

| Patología | Modelo reutilizado | Variante o foco |
|---|---|---|
| Estenosis mitral | Ciclo cardíaco | Obstrucción al llenado |
| Insuficiencia mitral | Ciclo cardíaco | Regurgitación sistólica |
| Estenosis aórtica | Ciclo cardíaco y flujo valvular | Obstrucción a la eyección |
| Insuficiencia cardíaca | Ciclo cardíaco | Alteraciones del llenado o eyección, según el contexto |

La tabla expresa relaciones educativas posibles, no afirma que todos esos modelos o variantes ya estén construidos.

## 5. Experiencia dentro de NKB

### Desde una patología

En el espacio de la patología habrá una sección **Modelos interactivos**. Mostrará los modelos relacionados, cada uno con:
- Nombre y breve explicación.
- Qué ayuda a comprender en esa patología.
- Nivel de desarrollo: introductorio, en desarrollo o revisado.
- Acceso para abrir el modelo.

Si no hay modelos asociados, se mostrará un mensaje sencillo y no un espacio vacío ni un error.

### Desde un modelo

El modelo tendrá una pantalla propia con:
1. Objetivo de aprendizaje.
2. Explicación breve del fenómeno.
3. Esquema o visualización interactiva.
4. Controles de exploración.
5. Variantes disponibles, cuando existan.
6. Explicación de qué cambia y por qué.
7. Referencias y estado de verificación.
8. Patologías relacionadas para continuar estudiando.

En móvil, el contenido se mostrará en una sola columna; los controles serán grandes y la explicación estará cerca del esquema. Las animaciones podrán pausarse y respetarán la preferencia de movimiento reducido.

### Navegación

El usuario podrá entrar al mismo modelo desde cualquiera de las patologías relacionadas. NKB conservará el contexto de origen para que «volver» lleve a la patología desde la que se abrió.

## 6. Arquitectura técnica propuesta

### 6.1 Catálogo independiente

Crear un catálogo de modelos con identificadores estables. No usar el nombre visible de la patología como condición de renderizado.

Cada definición incluirá, como mínimo:
- `id` estable.
- Título, descripción y sistema.
- Tipo de modelo.
- Objetivos de aprendizaje.
- Identificador del componente visual.
- Contenido y variantes disponibles.
- Referencias y estado de revisión.
- Versión del contenido.

### 6.2 Registro de componentes visuales

Crear un registro controlado de tipos de visualización. El registro decide qué componente seguro se utiliza para cada tipo de modelo.

Tipos iniciales sugeridos:
- Anatomía interactiva con estructuras seleccionables.
- Flujo o circulación con dirección de movimiento.
- Secuencia por fases o pasos.
- Comparación entre estado normal y alteración.
- Proceso fisiológico con variables cualitativas.

No se permitirá ejecutar código arbitrario guardado en IndexedDB ni descargar componentes ejecutables desde fuentes externas. Cada visualización será parte del código revisado de NKB.

### 6.3 Contenido separado del componente

El componente visual recibirá contenido estructurado: nombres, descripciones, fases, etiquetas, relaciones y variantes. Así, cambiar una explicación o agregar una variante compatible no exigirá reescribir la navegación de Patologías.

Cuando un fenómeno necesite una interacción completamente nueva, sí será necesario desarrollar y probar un componente visual nuevo. El sistema reutilizable reduce trabajo; no convierte cualquier fenómeno complejo en una animación automática.

### 6.4 Vínculos muchos-a-muchos

Mantener separadas las entidades:
- Modelo educativo.
- Patología.
- Vínculo entre ambos.

Esto permite reutilización y evita guardar copias de un mismo modelo en cada patología.

### 6.5 Almacenamiento y respaldo

La primera implementación debe seguir funcionando offline y respetar la arquitectura actual:
- Modelos educativos integrados en la aplicación y disponibles sin conexión.
- Vínculos y progreso personal guardados localmente cuando corresponda.
- Los nuevos registros se incluirán en exportación e importación ZIP.
- Restaurar un respaldo antiguo no debe borrar ni duplicar modelos incorporados por una versión nueva de la aplicación.
- Las definiciones integradas se identificarán por versión; los datos personales se mantendrán separados del contenido base.

Antes de agregar tablas o migraciones se revisará el esquema Dexie vigente y la lógica de respaldo para preservar compatibilidad.

## 7. Fuentes, trazabilidad y revisión científica

Cada modelo debe mostrar:
- Fuentes utilizadas y enlaces verificables.
- Qué partes del contenido están respaldadas por cada fuente.
- Fecha de revisión del contenido.
- Estado: introductorio pendiente de verificar, en revisión o revisado.
- Limitaciones de la representación.

Separar claramente:
1. Información documentada en fuentes.
2. Explicación didáctica redactada para NKB.
3. Interpretación o simplificación del modelo.
4. Contenido pendiente de verificar.

No presentar una animación como evidencia científica por sí misma. No inventar valores, presiones, gradientes, porcentajes, resultados ni referencias. Las fuentes deben ser accesibles y adecuadas al fenómeno explicado.

Los modelos son recursos educativos, no herramientas de diagnóstico, cálculo de gravedad, prescripción ni sustitutos de protocolos o juicio clínico.

## 8. Cómo se agregarán nuevos modelos y patologías

### Agregar una patología nueva

1. Crear la patología en la biblioteca.
2. Seleccionar uno o más modelos que ya existan en el catálogo.
3. Elegir el foco o variante disponible para esa patología.
4. Revisar la explicación y las referencias asociadas.
5. Guardar el vínculo sin copiar el modelo.

La selección de modelos existentes podrá ofrecerse desde la interfaz cuando esa función esté implementada.

### Agregar una nueva variante a un modelo existente

1. Definir qué fenómeno se quiere explicar.
2. Documentarlo con fuentes adecuadas.
3. Añadir la variante y sus diferencias respecto del estado normal.
4. Vincularla a la patología correspondiente.
5. Probar que no altere las demás variantes ni patologías que reutilizan el modelo.

### Agregar un tipo de modelo nuevo

1. Diseñar el objetivo educativo y la interacción.
2. Elegir si se puede resolver con un componente visual existente.
3. Si no es posible, desarrollar un componente nuevo y reutilizable.
4. Incorporar contenido y referencias.
5. Probar móvil, accesibilidad, rendimiento y funcionamiento offline.
6. Publicarlo solo después de pruebas y aprobación.

**Distinción importante:** en la primera versión, el usuario podrá vincular patologías a modelos ya disponibles. Crear una visualización interactiva completamente nueva seguirá siendo una tarea de desarrollo; no se ofrecerá un editor libre de animaciones que prometa construir cualquier modelo sin programación.

## 9. Primer conjunto de modelos reutilizables

El primer catálogo se desarrollará gradualmente, priorizando los cinco sistemas elegidos para NKB.

| Sistema | Modelos base propuestos | Ejemplos de aplicación |
|---|---|---|
| Cardiovascular | Ciclo cardíaco, flujo y hemodinámica, conducción eléctrica, circulación sistémica y pulmonar | Estenosis e insuficiencias valvulares, arritmias, insuficiencia cardíaca |
| Respiratorio | Mecánica ventilatoria, intercambio gaseoso, relación ventilación/perfusión | Asma, EPOC, neumonía |
| Renal | Nefrona y filtración, reabsorción/secreción, equilibrio de agua y electrolitos | Lesión renal aguda, enfermedad renal crónica |
| Digestivo | Motilidad y digestión, absorción, función hepatobiliar y pancreática | Reflujo, enfermedad inflamatoria intestinal, pancreatitis |
| Inmunológico | Respuesta innata/adaptativa, inflamación, autoinmunidad | Enfermedades autoinmunes y reumatológicas |

Este es un mapa inicial, no una lista de contenido ya validado. Se decidirá qué modelos construir primero según utilidad educativa, fuentes disponibles y posibilidad de representarlos correctamente.

## 10. Secuencia de implementación propuesta

La implementación se dividirá en entregas pequeñas:

### A. Base reutilizable
- Extraer el modelo actual de estenosis mitral de la pantalla de patologías.
- Crear catálogo y vínculos independientes.
- Mostrar los modelos asociados a una patología.
- Mantener el modelo actual funcionando y sin perder contenido.

### B. Convertir el primer modelo en plantilla reutilizable
- Separar ciclo cardíaco normal de sus variantes patológicas.
- Mantener estenosis mitral como primera variante.
- Añadir una segunda variante cardiovascular solo cuando su contenido esté documentado y revisado.
- Comprobar que el mismo modelo se abre desde más de una patología sin duplicarse.

### C. Incorporar modelos de otros sistemas
- Construir primero los modelos fisiológicos base.
- Vincularlos a patologías relevantes.
- Añadir alteraciones patológicas progresivamente, no todas a la vez.

### D. Gestión de modelos desde la biblioteca
- Permitir consultar modelos por sistema y tema.
- Permitir vincular modelos existentes a patologías desde la interfaz.
- Más adelante, evaluar un editor limitado para bloques educativos predefinidos, sin código arbitrario.

Cada entrega tendrá sus propias pruebas y aprobación. No se deben desarrollar los cinco sistemas en una sola modificación masiva.

## 11. Criterios de aceptación

El sistema se considerará correctamente implementado cuando:
1. El modelo ya no dependa del nombre literal «Estenosis mitral» en `Patologias.tsx`.
2. Un modelo pueda vincularse a varias patologías sin duplicar su definición.
3. Una patología pueda mostrar varios modelos.
4. Las variantes estén separadas y expliquen claramente qué cambia.
5. Los modelos y sus explicaciones funcionen offline.
6. Las fuentes, fecha y estado de revisión sean visibles.
7. Los datos personales y el progreso no se mezclen con el contenido base.
8. Los respaldos antiguos sigan restaurándose correctamente.
9. La interfaz funcione en Android y respete los temas visuales y accesibilidad.
10. Las pruebas automatizadas, compilación y despliegue se verifiquen antes de publicar.
11. No se afirme que una visualización estima parámetros clínicos si no existe un cálculo validado.

## 12. Fuera de alcance de esta primera arquitectura

- Editor libre para dibujar cualquier anatomía o programar animaciones desde el teléfono.
- Simuladores hemodinámicos o cálculos clínicos cuantitativos.
- Generación automática de modelos clínicos por IA sin revisión.
- Descarga dinámica de código ejecutable.
- Sustituir el estudio de fuentes científicas por una animación.
- Construir todos los modelos de los cinco sistemas en una única etapa.

## 13. Decisiones que se solicitan aprobar

1. **Modelos independientes y reutilizables:** un mismo modelo puede relacionarse con varias patologías.
2. **Variantes por patología:** las alteraciones se presentan como variantes del modelo cuando comparten el mismo mecanismo base, sin duplicar la fisiología normal.
3. **Catálogo inicial integrado en NKB:** modelos disponibles offline; el usuario puede vincular modelos existentes a patologías.
4. **Desarrollo controlado:** las visualizaciones nuevas se incorporan mediante componentes revisados; no se promete un creador libre de modelos.
5. **Implementación gradual:** primero adaptar el modelo cardiovascular actual; luego ampliar los cinco sistemas, con entregas pequeñas y aprobadas.

No se realizarán cambios de código, migraciones ni publicación por aprobar este diseño. La implementación requerirá autorización posterior.
