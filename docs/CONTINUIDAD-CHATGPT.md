# Continuidad de desarrollo NKB — ChatGPT

**Fecha de auditoría:** 27 de diciembre de 2026  
**Repositorio:** https://github.com/totaltito/nkb  
**Rama base auditada:** `main`  
**Último commit auditado:** `602a12f54defc581c0fb666b402573c93046e42a`  
**Aplicación:** https://totaltito.github.io/nkb/

## 1. Propósito de este documento

Este archivo permite retomar el desarrollo en una conversación nueva de ChatGPT sin depender del historial de un chat anterior. Es un registro de continuidad, no reemplaza la especificación funcional ni el estado técnico.

Fuentes de verdad, en este orden:
1. Código y pruebas de la rama que se esté trabajando.
2. Historial de commits, Pull Requests y GitHub Actions.
3. `docs/ESPECIFICACION-FUNCIONAL-NKB.md` para el diseño aprobado.
4. `docs/ESTADO-IMPLEMENTACION.md` para funciones y límites documentados.
5. Este documento para el punto de continuidad de la auditoría.

No asumir que una función está completa solo porque figure en documentación. Verificar el código y los criterios de aceptación.

## 2. Estado de GitHub al auditar

- `main` apunta a `602a12f54defc581c0fb666b402573c93046e42a`.
- El último commit se titula `Consolidar fuentes clínicas y estado del proyecto`.
- No había Pull Requests abiertos.
- Los PR #56 (bitácora), #57 (índice de texto PDF) y #58 (fuentes clínicas y estado) estaban fusionados.
- La ejecución de validación asociada al cambio reciente terminó correctamente: `npm ci`, `npm test` y `npm run build`.
- La ejecución de publicación terminó correctamente, incluyendo `actions/deploy-pages`.
- La rama `main` no tenía protección activa al momento de la auditoría. Activar reglas de protección es una tarea de configuración del repositorio; no se modifica desde el código de la aplicación.

## 3. Evaluación del plan funcional de 11 etapas

Esta clasificación es una auditoría preliminar del código existente, no una certificación de que cada criterio visual, científico y móvil esté completamente satisfecho.

| Etapa | Evaluación | Evidencia y pendientes |
|---|---|---|
| 0. Especificación y diseño técnico | Documentada | La especificación funcional y el diseño de modelos están en `docs/`. |
| 1. Base visual y navegación | Implementada en su base | HUB, navegación inferior, buscador global, temas claro/oscuro, tarjetas reordenables y autoría. |
| 2. Biblioteca de patologías | Implementada en su base | CRUD de patologías, catálogo por sistemas, niveles de desarrollo, relaciones y vínculos a modelos. El contenido clínico introductorio sigue pendiente de revisión científica. |
| 3. Biblioteca científica unificada | Implementada en su base | Registro de artículos, fuentes externas, grupos de resultados y evaluación crítica. Revisar cobertura y límites de cada proveedor antes de prometer exhaustividad. |
| 4. Conocimientos y entorno de estudio | Implementada en su base | Fuente por secciones, síntesis, apuntes, conceptos, preguntas, etiquetas, guardado automático y persistencia de sección/posición aproximada. IA y traducción son flujos manuales. |
| 5. Modelo cardiovascular interactivo | Parcial | Existe visualización propia del ciclo cardíaco con variantes normal, estenosis e insuficiencia mitral, fases y control de reproducción/velocidad. Falta cerrar revisión científica trazable, aceptación móvil/offline y pruebas específicas. |
| 6. PDF y documentos | Implementada en su base | Lector local, búsqueda de texto, selección, marcadores y anotaciones. OCR para documentos escaneados sigue pendiente. |
| 7. Glosario, progreso y objetivos | Implementada en su base | Glosario, resumen de progreso y componente de objetivos. Auditar en detalle rutas flexibles y criterios de experiencia antes de dar todo el alcance por cerrado. |
| 8. Autoevaluación | Implementada en su base | Preguntas y respuestas vinculables a artículos, casos y patologías; verificar cobertura de todos los formatos y revisión de borradores. |
| 9. Asistente IA y traducción | Implementada en modalidad manual | NKB prepara prompts y guarda respuestas como borradores; traducción manual conserva original. No existe integración cloud automática y no debe añadirse sin diseño de privacidad/costos. |
| 10. Actualizaciones científicas y ampliación de modelos | Parcial | Hay seguimiento limitado de novedades y catálogo de cinco sistemas. Solo cardiovascular tiene visualización especializada; los otros cuatro son secuencias introductorias. |

## 4. Próximo trabajo recomendado

Retomar la **Etapa 5: completar y validar el modelo cardiovascular**, sin comenzar todavía una expansión masiva a otros sistemas.

Orden propuesto para una entrega pequeña:
1. Revisar `docs/DISENO-SISTEMA-MODELOS-INTERACTIVOS.md`, `src/modelos.ts`, `src/ModeloCardiovascular.tsx` y `src/ModelosPatologia.tsx`.
2. Contrastar cada explicación fisiológica y cada variante con fuentes científicas verificables. Distinguir contenido introductorio de contenido revisado.
3. Verificar que las fuentes citadas respaldan realmente las afirmaciones; no inventar referencias, cifras ni relaciones causales.
4. Comprobar funcionamiento de las variantes normal, estenosis e insuficiencia mitral, controles, navegación desde distintas patologías y reutilización del modelo.
5. Revisar accesibilidad, pantallas Android, rendimiento y disponibilidad offline.
6. Añadir pruebas automatizadas para la lógica que corresponda y ejecutar `npm ci`, `npm test` y `npm run build`.
7. Actualizar `docs/ESTADO-IMPLEMENTACION.md` solo con lo que se haya verificado.
8. Presentar un Pull Request pequeño para revisión. No fusionar ni publicar sin aprobación del usuario.

No crear todavía modelos clínicos cuantitativos ni presentar los modelos cualitativos como calculadoras o simuladores clínicos.

## 5. Límites conocidos que deben preservarse

- Actualización científica: hasta tres patologías y cinco resultados por patología, con prioridad de los últimos tres años; no equivale a vigilancia exhaustiva ni revisión sistemática.
- Cochrane: cobertura automática limitada a registros de Cochrane Database of Systematic Reviews indexados en PubMed; no equivale a toda Cochrane Library ni CENTRAL.
- NICE: enlace al portal público; no consumir API sin licencia/autorización.
- PDF: OCR no integrado.
- Modelos renal, respiratorio, digestivo e inmunológico: secuencias didácticas cualitativas, no simulaciones cuantitativas.
- Desbloqueo biométrico: no integrado; existe PIN.
- Dependencias: el último estado documentado registra vulnerabilidades moderadas en `glob`, `minimatch` y `workbox-build`; reevaluar con auditoría actual antes de actualizar. Evitar upgrades mayores incompatibles.
- No incluir datos identificables de pacientes ni claves/secretos en el repositorio.

## 6. Protocolo de continuidad para ChatGPT

Al abrir una conversación nueva:
1. Leer este documento y los dos documentos principales de diseño/estado.
2. Consultar GitHub para confirmar el HEAD actual; no asumir que el SHA aquí anotado sigue siendo el último.
3. Revisar PR abiertos, últimos commits y Actions.
4. Comprobar si existe una rama de trabajo no fusionada antes de crear otra.
5. Retomar únicamente el siguiente paso aprobado.
6. Trabajar en rama y PR; no modificar `main` directamente.
7. Antes de que el contexto de conversación se agote, actualizar este documento en la misma rama/PR o en un cambio de documentación separado, incluyendo SHA, archivos, pruebas, pendientes y siguiente paso.
8. No afirmar que un cambio fue guardado, fusionado o desplegado hasta verificar la respuesta de GitHub.

**Principio rector:** el código real y GitHub determinan el estado; el chat solo coordina el trabajo.


## 7. Continuidad — revisión de Etapa 5 (27-12-2026)

**Estado de ramas y PR al continuar la auditoría:**
- `main` continúa en `602a12f54defc581c0fb666b402573c93046e42a`.
- PR #59 (este documento) permanece abierto, en borrador y sin fusionar. Sus validaciones anteriores terminaron correctamente; cualquier actualización de este archivo vuelve a requerir CI.
- PR #60: https://github.com/totaltito/nkb/pull/60 — correcciones acotadas al modelo cardiovascular. Rama: `fix/modelo-cardiovascular-flujo-accesibilidad`. HEAD auditado al actualizar este checkpoint: `2d975fa86cfa8941f3ddad67b5230554abcf1810`. PR abierto, en borrador y no fusionado; CI estaba en ejecución (no declarar validación hasta consultar GitHub).

### Auditoría del modelo cardiovascular

Archivos revisados: `src/ModeloCardiovascular.tsx`, `src/modelos.ts`, `src/ModelosPatologia.tsx`, `tests/modelos.test.ts`, `src/app.css` y `docs/DISENO-SISTEMA-MODELOS-INTERACTIVOS.md`.

Hallazgos y cambios propuestos en PR #60:
1. El marcador de flujo de salida aórtico se dibujaba siempre; se condicionó a la fase de eyección.
2. La lógica de flujo mitral, aórtico y regurgitante se extrajo a `obtenerFlujosFase` y se añadieron pruebas unitarias para sus combinaciones principales.
3. El CSS ya respetaba movimiento reducido para la animación del SVG, pero el temporizador React seguía avanzando fases. Se añadió lectura de `prefers-reduced-motion`, se desactiva la reproducción automática con esa preferencia y se conservan controles manuales.
4. Se añadió una fuente específica para insuficiencia mitral: NCBI Bookshelf, `https://www.ncbi.nlm.nih.gov/books/NBK553135/`.
5. Las fuentes actuales respaldan el ciclo cardíaco (NBK459327), estenosis mitral (NBK430742) e insuficiencia mitral (NBK553135). Esto no equivale a una revisión clínica independiente completa ni cambia el estado de revisión a «revisado».

### Pendientes al retomar

1. Consultar el estado final de CI del PR #60 y revisar logs si falla. No fusionar sin autorización.
2. Revisar visualmente en móvil Android las flechas, controles, desbordamientos y estados de movimiento reducido; CI no sustituye esta comprobación manual.
3. Completar revisión científica de cada afirmación y dejar explícita la limitación cualitativa; no introducir valores hemodinámicos ni cálculos.
4. Revisar accesibilidad con teclado/lector de pantalla y la interacción de reproducción al cambiar de preferencia de movimiento.
5. Mantener PR #59 y #60 sin fusionar hasta aprobación del usuario. No desplegar desde estas ramas.

**Fuentes clínicas consultadas:**
- Cardiac Cycle: https://www.ncbi.nlm.nih.gov/books/NBK459327/
- Mitral Stenosis: https://www.ncbi.nlm.nih.gov/books/NBK430742/
- Mitral Regurgitation: https://www.ncbi.nlm.nih.gov/books/NBK553135/


## 8. Continuidad — ajuste de insuficiencia mitral y CI (27-12-2026)

- PR #59 sigue abierto, en borrador y sin fusionar. Su HEAD actual al registrar esta nota: `4643c3ae4c1223f9fae081c98a2cd1e63307058d`. La validación del SHA previo `2b221744b339e6600a2ff507d8633e83c08f5316` terminó correctamente; no se encontró una ejecución nueva asociada al HEAD documental actualizado.
- PR #60 sigue abierto, en borrador y sin fusionar: https://github.com/totaltito/nkb/pull/60.
- HEAD actual de PR #60: `1d3cd27c3dbbd808f0a925bc4dec8dc79fdc5c0e`.
- La comparación con `main` confirma 7 commits por delante, 0 por detrás y cambios limitados a `src/ModeloCardiovascular.tsx` y `tests/modelos.test.ts`.
- Las ejecuciones push #611 y pull_request #612 del PR #60 terminaron correctamente. En la ejecución #611, `npm ci`, `npm test` y `npm run build` finalizaron en success. La ejecución pull_request #612 también terminó en success.
- La revisión de la insuficiencia mitral detectó que el reflujo estaba representado solo durante la eyección. Se amplió a contracción isovolumétrica (fase 4) y eyección (fase 5), y se adaptaron la descripción de válvulas y el texto del flujo en fase 4. Se añadieron aserciones unitarias para ambas fases.
- La preferencia `prefers-reduced-motion` desactiva la reproducción automática; los controles manuales de avance y selección de fase siguen disponibles.
- No se ha hecho prueba física en Android ni una auditoría con lector de pantalla. Esos puntos siguen pendientes; CI no los sustituye.
- No se ha fusionado ningún PR ni desplegado cambios de estas ramas.

### Próximo paso al retomar
1. Consultar ejecución push #611 y pull_request #612 del PR #60; si fallan, leer logs y corregir en la misma rama.
2. Revisar accesibilidad del modelo con lector de pantalla y teclado, además de prueba visual en Android real.
3. Mantener las afirmaciones clínicas y los modelos como contenido introductorio pendiente de revisión científica completa.
4. Mantener PR #59 y #60 en borrador hasta aprobación expresa del usuario.


## 9. Continuidad — precisión fisiológica de insuficiencia mitral (27-12-2026)

- PR #60 HEAD actualizado: `441233a5fc2ef1354e7a8e1edb1507441adaeba4`.
- Nueva revisión: el reflujo mitral sistólico hace que la contracción inicial no sea verdaderamente isovolumétrica, porque el volumen ventricular puede disminuir hacia la aurícula izquierda. La fase se etiqueta en esta variante como «Contracción ventricular inicial (sin intervalo isovolumétrico efectivo)».
- Se declara explícitamente que el esquema usa un patrón holosistólico simplificado; no representa todos los mecanismos ni patrones temporales de insuficiencia mitral.
- Se añadió como referencia complementaria el artículo de revisión sobre análisis presión-volumen del ventrículo izquierdo: https://pmc.ncbi.nlm.nih.gov/articles/PMC7084193/.
- Se mantiene la prueba unitaria de reflujo en fases 4 y 5. La última modificación de contenido disparó la ejecución push #617, que estaba en cola al escribir esta nota. Consultar CI antes de considerar validada la última revisión.
- PR #60 permanece abierto, en borrador, sin fusionar. PR #59 también permanece abierto y en borrador. No hay despliegue de estas ramas.


## 10. Continuidad — accesibilidad del modelo y etiquetas dinámicas (27-12-2026)

- PR #60 HEAD: `7ad84fd3271ae22259f05ddd047140fc779f40cf`; permanece abierto, borrador y sin fusionar.
- Cambios añadidos desde el último checkpoint:
  - El indicador de fase y su nombre accesible dejan de anunciar «Contracción isovolumétrica» cuando se selecciona insuficiencia mitral; usan «Contracción ventricular inicial».
  - Se muestra un aviso visible y anunciado con `role=status` cuando la preferencia del sistema desactiva la reproducción automática.
  - Se conserva la navegación manual de fases.
  - Se incorpora compatibilidad con el API legado `MediaQueryList.addListener/removeListener` en navegadores móviles antiguos.
  - El CSS ya desactiva la animación del flujo mediante `prefers-reduced-motion`; se mantiene esa regla.
- Archivos modificados por PR #60: `src/ModeloCardiovascular.tsx`, `src/app.css`, `tests/modelos.test.ts`.
- GitHub Actions #623 (push) estaba en cola al registrar esta nota. Consultar resultado para el SHA anterior antes de dar por validada esta revisión.
- La prueba en Android físico, teclado y lector de pantalla continúa pendiente; no afirmar accesibilidad completa hasta hacerla.
- PR #59 permanece abierto, borrador y sin fusionar. No se ha desplegado ni fusionado ninguno de los PR.

### Siguiente paso
1. Confirmar CI #623.
2. Revisar contraste, foco visible, orden de tabulación, lectura de SVG y anuncios `aria-live`.
3. Ejecutar prueba manual en Android real o navegador móvil y registrar qué dispositivo/navegador se usó.
4. No marcar etapa 5 como completa hasta cerrar estas validaciones y revisión científica.


## 11. Principio rector de producto y alcance visual (27-12-2026)

El usuario reafirma que el objetivo principal de NKB es **facilitar el estudio de enfermería**. La aplicación no debe convertirse en un proyecto de desarrollo tecnológico interminable ni acumular funciones por el solo hecho de que sean técnicamente posibles.

Antes de proponer o implementar cualquier función, responder: ¿facilita encontrar información, comprenderla, relacionarla, aprenderla o retomar el estudio? Si no mejora claramente uno de esos objetivos, se pospone o descarta. Priorizar amplitud funcional útil y coherencia general antes que perfeccionar indefinidamente un módulo aislado.

### Decisión sobre modelos y recursos visuales
- Conservar el modelo cardiovascular especializado ya desarrollado; cerrar únicamente correcciones imprescindibles de precisión, funcionamiento y accesibilidad. No seguir ampliándolo sin una necesidad educativa concreta.
- No desarrollar modelos interactivos/simuladores especializados para los demás sistemas como requisito general.
- Conservar los diagramas, imágenes o recursos visuales existentes si son útiles, ligeros, fiables y están correctamente atribuidos. No eliminarlos indiscriminadamente.
- No crear por ahora una infraestructura nueva de gestión de imágenes/GIF ni una biblioteca visual masiva.
- Para los demás sistemas, usar texto y esquemas sencillos como base; añadir un diagrama, fotografía o animación externa solo cuando ayude claramente a entender un concepto. Preferir carga bajo demanda, enlaces o recursos ligeros y licencias verificadas.
- Evitar incluir medios pesados en la precarga PWA o en el paquete inicial. La caché offline de medios será selectiva y justificada, no automática.
- Si un recurso externo desaparece, la explicación principal debe seguir disponible y la referencia debe indicar su origen.

### Decisión de trabajo
El inventario de recursos visuales existentes debe hacerse antes de cualquier eliminación. Clasificar cada elemento como conservar, optimizar, reemplazar o retirar según utilidad educativa, peso, licencia, fiabilidad y efecto en el rendimiento. No retirar recursos ni modificar la aplicación publicada sin revisión y autorización.

Este criterio modifica la prioridad de la especificación: para los sistemas no cardiovasculares, los recursos visuales ligeros sustituyen la expectativa de construir modelos interactivos especializados. Las próximas tareas deben priorizar completar y validar funciones de estudio existentes, no añadir complejidad visual.



## 12. Continuidad — estado CI y mejora de búsqueda (27-12-2026)

### Estado verificado de Pull Requests
- PR #59, documentación: abierto, en borrador, sin fusionar. HEAD: `2d4312c9085b48755bbb8b4b513e4caab980c6d8`. GitHub Actions push #630 y pull_request #631 terminaron correctamente.
- PR #60, correcciones acotadas del modelo cardiovascular: abierto, en borrador, sin fusionar. HEAD: `7ad84fd3271ae22259f05ddd047140fc779f40cf`. GitHub Actions push #623 y pull_request #624 terminaron correctamente. Esto valida instalación, pruebas y compilación, no la revisión manual en Android, teclado o lector de pantalla.
- PR #61, acceso directo desde el buscador: https://github.com/totaltito/nkb/pull/61. Rama `fix/buscador-acceso-directo`, HEAD `d9dd8c9dd027b0c1aeb6d8baf6d78f6d083b5022`. PR abierto, en borrador y sin fusionar. GitHub Actions push #637 terminó correctamente (`npm ci`, `npm test` y `npm run build`); pull_request #638 estaba en ejecución al registrar este checkpoint.
- Ninguno de estos PR se ha fusionado ni desplegado. No se ha modificado `main`.

### Mejora de experiencia de estudio detectada
La auditoría de `src/BuscadorGlobal.tsx` detectó que el buscador obtenía IDs de los resultados, pero al seleccionarlos solo navegaba a la sección general. Por ejemplo, un resultado de artículo abría Biblioteca sin seleccionar el artículo.
PR #61 transmite el tipo e ID del resultado y abre directamente:
- Artículos: selecciona el artículo en Biblioteca científica.
- Patologías: selecciona la patología y muestra su sistema correspondiente.
Los demás tipos de resultado conservan por ahora su navegación anterior; no se afirma que el acceso directo esté resuelto para todos los tipos.

### Inventario inicial de recursos visuales
Se revisó el árbol completo de archivos versionados de `main` en el SHA `602a12f54defc581c0fb666b402573c93046e42a`. No se encontraron archivos de imagen, GIF, vídeo ni una carpeta estática de medios. El modelo cardiovascular dibuja su esquema mediante SVG dentro del componente. Este inventario cubre archivos versionados; no certifica todos los recursos remotos que pudieran enlazarse desde contenido o documentación.
No hay archivos estáticos de imagen/GIF identificados que deban retirarse. No crear infraestructura visual nueva ni eliminar el SVG didáctico existente sin una evaluación educativa.

### Próximos pasos
1. Confirmar el resultado final de GitHub Actions #638 y revisar los jobs.
2. Validar manualmente PR #61: abrir resultados de artículos y patologías desde otra sección y desde la misma sección; comprobar que se selecciona el elemento correcto y que la navegación habitual no se rompe.
3. Mantener PR #59, #60 y #61 en borrador hasta revisión y autorización expresa. No fusionar ni desplegar.
4. Continuar la auditoría de experiencia priorizando que la búsqueda, la lectura, las relaciones, la autoevaluación y la continuidad permitan estudiar con menos pasos. Ampliar el acceso directo a otros tipos de resultados solo si la implementación mantiene un alcance pequeño y verificable.
5. No añadir simuladores ni infraestructura de imágenes/GIF por defecto. Cada mejora debe justificar cómo facilita encontrar, comprender, relacionar, aprender o retomar el estudio.


## 13. Mejora de continuidad del estudio desde Inicio (27-12-2026)

PR #61 se amplió para aprovechar el guardado automático que ya existe en `EstudioArticulo`:
- Inicio consulta los registros locales de estudio y localiza el artículo existente con modificación más reciente.
- La tarjeta «Retomar tu aprendizaje» muestra el título, la sección y el punto aproximado de lectura.
- Al seleccionarla, navega a Biblioteca científica, abre el artículo y muestra directamente el Entorno de estudio. El entorno recupera su sección y punto de lectura guardados.
- Si no existe un artículo estudiado válido, se conserva el acceso anterior a casos y preguntas.
- No se añade tabla, migración ni servicio remoto; se reutilizan los registros locales existentes.
- El porcentaje es un punto aproximado de lectura controlado por el usuario, no una medición automática del contenido leído.

HEAD actual PR #61: `5a7593afac3941b1137912297affcc1fcd4d6ff8`.
- GitHub Actions push #649 terminó correctamente: instalación, pruebas y compilación.
- GitHub Actions pull_request #650 estaba en ejecución al registrar este checkpoint.
- PR #61 permanece abierto, en borrador y sin fusionar. La validación manual de navegación y recuperación de estado sigue pendiente.
- No hay cambios en `main` ni nuevo despliegue.

Criterio de continuidad: no añadir una función genérica de historial de sesiones. La tarjeta actual debe resolver el caso concreto de retomar la lectura sin duplicar datos ni añadir pantallas.



## 14. Continuidad — acceso directo a PDF desde búsqueda (27-12-2026)

- Se verificó el estado de PR #59, #60 y #61: los tres continúan abiertos, en borrador, sin fusionar y con mergeable=true.
- PR #59 HEAD: `e5b9c565b9a0724f6182d85968d0cc40d01c03ae`. Sus ejecuciones push #651 y pull_request #652 terminaron correctamente.
- PR #60 HEAD: `7ad84fd3271ae22259f05ddd047140fc779f40cf`. Sus ejecuciones push #623 y pull_request #624 terminaron correctamente.
- PR #61 se amplió para que seleccionar un resultado PDF en el buscador global cambie a la pestaña de documentos y abra ese archivo en el lector, sin crear tablas ni migraciones.
- PR #61 HEAD actual: `49929f975d5573dca5ab3b6e464f8a379e944acb`. Las ejecuciones push #656 y pull_request #657 estaban en cola al registrar este checkpoint; no declarar CI correcto hasta consultar el resultado.
- PR #61 incluye ahora acceso directo a artículos, patologías y PDF, además de retomar el último artículo estudiado desde Inicio. La búsqueda de notas, conceptos y preguntas todavía navega a su sección general; no se afirma que abra el registro concreto.
- La prueba manual de PR #61 sigue pendiente: seleccionar resultados de cada tipo, comprobar el lector PDF, verificar que el artículo correcto se abre en modo estudio y confirmar recuperación de sección/posición. No se ha probado en Android físico.
- No se ha fusionado ni desplegado ninguno de estos PR. No hay cambios en `main`.

### Próxima prioridad
1. Consultar los resultados de CI #656 y #657 del HEAD actual de PR #61.
2. Realizar, si el usuario puede abrir una vista de prueba local, la comprobación manual descrita. No desplegar para facilitar la prueba sin autorización expresa.
3. En una siguiente mejora pequeña, evaluar acceso directo a una ficha/apunte, concepto o pregunta desde búsqueda. Antes de tocarlo, identificar cómo se selecciona cada registro en su componente y conservar la navegación actual como fallback.
4. Mantener la regla de producto: cada cambio debe reducir pasos para encontrar, comprender, relacionar, aprender o retomar contenidos de enfermería. Evitar ampliar el alcance sin beneficio educativo claro.


## 15. Tutorial de estudio completo sobre estenosis mitral (27-12-2026)

Se creó PR #62: https://github.com/totaltito/nkb/pull/62
- Añade una ruta de nueve etapas accesible desde Inicio, centrada en estudiar estenosis mitral de principio a fin y utilizar los módulos existentes.
- La secuencia conecta objetivos, buscador, patología/modelo cardiovascular, biblioteca científica/PDF, entorno de estudio, fichas/glosario, relaciones fisiopatológicas, casos, autoevaluación, bitácora y progreso.
- El tutorial conserva etapa y etapas completadas en almacenamiento local, sin crear tablas ni migraciones.
- El caso propuesto es académico y ficticio; se advierte que el tutorial no sustituye protocolos ni supervisión clínica.
- Primera iteración: guía las actividades y señala qué registros debe crear el estudiante en cada módulo. No inserta datos personales ni datos de demostración automáticamente. Antes de sembrar datos de ejemplo, revisar tipos, relaciones, identificadores y pantallas de edición para que los registros queden conectados y sean claramente distinguibles del contenido personal.
- Pendiente comprobar navegación, persistencia y diseño móvil, además del resultado final de CI.

HEAD PR #62: `5e43121b8858b41260b3d672c102e8e3534d9a6c`.
- GitHub Actions push #52121853424 estaba en ejecución al registrar este checkpoint.
- No se había observado todavía ejecución pull_request para este SHA.
- PR #62 permanece abierto, en borrador y sin fusionar. No se ha desplegado.

### Siguiente trabajo educativo
1. Confirmar CI de PR #62 y corregir cualquier fallo.
2. Revisar los formularios y modelos existentes para construir un conjunto pequeño y coherente de datos académicos de demostración de estenosis mitral: patología, artículo/fuente con metadatos verificables, ficha, conceptos, caso y preguntas, objetivo y bitácora.
3. Añadir esos registros de forma explícita y reversible, sin contaminar la biblioteca personal ni inventar referencias científicas. Preferir un paquete de demostración que el estudiante pueda incorporar voluntariamente.
4. Conectar cada etapa del tutorial al registro exacto cuando los módulos lo permitan; evitar crear datos duplicados o nuevas tablas si las actuales bastan.
5. Mantener PR #59, #60, #61 y #62 abiertos y sin fusionar/desplegar salvo autorización expresa.


### Actualización del conjunto de demostración (27-12-2026)
La primera versión del tutorial se amplió dentro del mismo PR #62:
- Incluye una acción explícita para incorporar datos ficticios de demostración a los módulos existentes: ficha, caso, preguntas del caso, conceptos, pregunta de autoevaluación, objetivo y bitácora, relacionados con la patología cardiovascular.
- Todos los registros creados por el paquete usan IDs reservados `demo-estenosis-mitral-*` y títulos/textos con `DEMO`; la acción de retirada elimina solo esos IDs y las relaciones `demo-relacion-*`.
- La incorporación es idempotente y no sobrescribe registros de demostración que el estudiante ya haya editado.
- No se crea artículo ni PDF ficticio. La etapa de evidencia requiere una fuente real y verificable, añadida por el estudiante.
- HEAD actualizado PR #62: `2ee2000cbd800f68f2bf70191595922b3f42c939`. CI de ese HEAD todavía no aparecía al registrar esta actualización; consultar antes de declararlo correcto.
- La revisión manual de importación, edición y retirada sigue pendiente.


### Corrección de compilación del tutorial
- Una ejecución intermedia de CI para PR #62 falló en `tsc` por caracteres literales de salto de línea introducidos al editar `src/Tutorial.tsx`. Las pruebas unitarias sí pasaron (106/106).
- Se corrigieron los caracteres en el import y en las declaraciones de estado.
- HEAD actual PR #62: `8b49cfb18415cad074799b2b50cac348e0c4fe2c`.
- GitHub Actions push #52122245884 estaba en ejecución y pull_request #52122251299 en cola al registrar este checkpoint. No declarar CI correcto hasta confirmar ambas ejecuciones.
- PR #62 sigue en borrador y no se ha fusionado ni desplegado.

### Fuente científica integrada en los datos de demostración (27-12-2026)
El conjunto de demostración de PR #62 ahora incorpora una revisión real de acceso abierto:
- Rudiktyo E, Teske AJ, Yonas E, et al. *Upstream and Downstream Cardiovascular Changes in Rheumatic Mitral Stenosis: An Update*. Journal of Clinical Medicine. 2025;14:2639. DOI: `10.3390/jcm14082639`; PMCID: `PMC12027831`.
- Texto completo: https://pmc.ncbi.nlm.nih.gov/articles/PMC12027831/
- PDF original: https://pmc.ncbi.nlm.nih.gov/articles/PMC12027831/pdf/
- El artículo describe expresamente su metodología como revisión narrativa y declara licencia CC BY; el registro de demostración marca que hay que revisar el texto completo y no tratarlo como guía clínica ni extrapolar recomendaciones terapéuticas.
- Se crea también un registro `EstudioArticulo` y se vincula la revisión a los conceptos, pregunta de autoevaluación, objetivo, bitácora y relaciones de la patología.
- El PDF no se copia automáticamente al almacenamiento local; el estudiante puede descargarlo desde el editor oficial e importarlo desde el módulo PDF.
- HEAD PR #62: `b44271cf28398745ce99cd6a6145bf2f75a2ef38`; CI pendiente de ejecución.
### Última revisión del paquete de demostración
- La ficha bibliográfica utiliza la autoría completa, DOI, PMCID, enlace al texto completo y metodología declarada por el artículo: revisión narrativa.
- El registro `EstudioArticulo` queda vinculado al artículo; conceptos, autoevaluación, objetivo, bitácora y patología también quedan relacionados.
- El botón de retirada elimina el artículo y su registro de estudio junto a los demás IDs reservados de demostración.
- HEAD actual PR #62: `3c959b0a62268a63b909ce65f23c0a4fd6b4a389`. CI aún pendiente al registrar esta actualización.
### Validación final del tutorial (27-12-2026)
- HEAD PR #62: `3c959b0a62268a63b909ce65f23c0a4fd6b4a389`.
- GitHub Actions push #52122439697 y pull_request #52122445031 terminaron correctamente: `npm ci`, `npm test` (106 pruebas) y `npm run build`.
- PR #62 permanece abierto, en borrador, sin fusionar ni desplegar.
- Sigue pendiente la prueba manual real de la interfaz: importar y retirar el paquete de demostración, revisar vínculos entre registros, navegar a módulos, retomar etapa y comprobar diseño móvil.

## 16. Continuidad — visibilidad de contraseñas y estado de validación (27-12-2026)

### PR #63 — mostrar u ocultar contraseñas
- URL: https://github.com/totaltito/nkb/pull/63
- Rama: `feat/mostrar-contrasenas-ojo`.
- HEAD: `9cf6af9a0e14ea9842131256d83db55f40567d54`.
- Estado verificado: abierto, en borrador, mergeable=true, merged=false.
- Añade el componente reutilizable `src/CampoConVisibilidad.tsx`, con botón accesible para alternar entre campo oculto y texto visible.
- Aplicado a PIN nuevo, confirmación de PIN, PIN actual, pantalla de desbloqueo, contraseña maestra y confirmación, contraseña de exportación y contraseña de importación de respaldo.
- La visibilidad es temporal y no cambia el cifrado, la derivación de claves ni el almacenamiento.
- GitHub Actions push #52123145753 (run #701) terminó correctamente: `npm ci`, `npm test` y `npm run build`.
- Pendiente prueba manual en móvil/escritorio, teclado y lector de pantalla. No fusionar ni desplegar sin autorización expresa.

### Estado actualizado de PR anteriores
- PR #59 documentación: HEAD `7174af1b40e9b69a898480f33eb1afab77485e16`; push #52122518341 (run #696) terminó correctamente. La actualización de este checkpoint generará una nueva ejecución.
- PR #60 cardiovascular: HEAD `7ad84fd3271ae22259f05ddd047140fc779f40cf`; push #623 y pull_request #624 terminaron correctamente. Pruebas manuales Android, teclado y lector de pantalla pendientes.
- PR #61 búsqueda y retomar estudio: HEAD `49929f975d5573dca5ab3b6e464f8a379e944acb`; push #52119656519 (run #656) terminó correctamente. La validación manual de navegación y recuperación de posición sigue pendiente.
- PR #62 tutorial de estudio: HEAD `3c959b0a62268a63b909ce65f23c0a4fd6b4a389`; push #52122439697 y pull_request #52122445031 terminaron correctamente (106 pruebas y compilación). Prueba manual de datos demo, relaciones, navegación y móvil pendiente.
- Los PR #59–#63 siguen abiertos en borrador y no fusionados. No se ha desplegado ninguno de estos cambios; `main` no se ha modificado.

### Próxima prioridad
1. Mantener la mejora de contraseñas lista para prueba manual; no añadir más complejidad de seguridad que no aporte al uso.
2. Cuando el usuario pueda probar una vista local, comprobar el ojo en todos los campos, especialmente en móvil y al usar teclado/lector de pantalla.
3. Priorizar validación funcional del buscador y del tutorial para asegurar que los flujos de estudio conectan realmente los módulos existentes.
4. No fusionar ni desplegar ningún PR sin autorización expresa.

**Regla de producto:** cada avance debe ayudar a encontrar, comprender, relacionar, aprender o retomar el estudio de enfermería. Preferir mejoras pequeñas, verificables y coherentes.


## 17. Continuidad — ajuste visual del control de contraseña (27-12-2026)

- PR #63 HEAD actualizado: `53e423d3ec8bf54834404161cf1e7fff14017bc6`.
- Revisión de estilos globales detectó que la clase común `.button` aplica `width:100%`; el botón del ojo ahora establece `width:auto`, tamaño mínimo táctil y conserva su espacio junto al campo. Esto evita que el botón se expanda como si fuera un botón de acción de ancho completo.
- La validación del SHA anterior `9cf6af9a0e14ea9842131256d83db55f40567d54` terminó correctamente en push #52123145753 (run #701) y pull_request #52123158628 (run #702).
- Para el nuevo HEAD, push #52125687286 (run #705) estaba en curso y pull_request #52125693187 (run #706) en cola al registrar esta nota. Consultar ambos resultados antes de considerar validada la revisión visual.
- PR #63 sigue abierto, en borrador, sin fusionar. No se ha desplegado.

### Validación confirmada de los PR de estudio
- PR #60: pull_request #52116814346 (run #624) success.
- PR #61: push #52119656519 (run #656) y pull_request #52119661683 (run #657) success.
- PR #62: push #52122439697 (run #692) y pull_request #52122445031 (run #693) success.
- PR #59, actualización documental: push #52125637045 (run #703) success.
- Estas ejecuciones validan instalación, pruebas automatizadas y build; no reemplazan las pruebas manuales de navegación, móvil, teclado y lector de pantalla.
- Todos los PR #59–#63 siguen abiertos en borrador y no fusionados. No se ha desplegado ninguno; `main` permanece intacta.

### Próxima tarea
Priorizar pruebas manuales de los flujos de estudio ya implementados (buscador, retomar artículo y tutorial de estenosis mitral). No abrir nuevas líneas de trabajo que dupliquen funcionalidades ni ampliar modelos especializados sin necesidad educativa concreta.


## 18. PR #64 — Incorporar SciELO a la búsqueda científica

- PR: https://github.com/totaltito/nkb/pull/64
- Rama: `feat/fuente-scielo-busqueda`.
- HEAD registrado al actualizar esta continuidad: `8ee0547d08a174da601b2f40b790a5994f154ce8`.
- Añade SciELO como quinta fuente a la búsqueda multifuente, manteniendo PubMed, Europe PMC, OpenAlex y Crossref.
- Consulta el buscador de la Red SciELO mediante salida RSS y normaliza metadatos disponibles (título, autores, fecha/año, revista, resumen, DOI y enlace).
- Conserva procedencia SciELO y distingue el tipo documental como pendiente de verificar cuando no viene informado. La indexación en SciELO no se presenta como garantía de calidad metodológica.
- Se usa la pregunta original en SciELO para favorecer la recuperación de literatura en español; la consulta real y el comportamiento CORS desde la PWA siguen pendientes de prueba manual.
- Pruebas unitarias añadidas para RSS. La primera ejecución CI detectó un error de sintaxis en el analizador; se corrigió en el HEAD indicado. Las nuevas ejecuciones push #716 (run id 52149691951) y pull_request #717 (run id 52149697402) estaban en cola al documentar.
- Validaciones manuales pendientes: conectividad/CORS del buscador SciELO desde navegador, calidad y pertinencia de resultados reales, extracción de campos, enlaces y deduplicación frente a otras fuentes.
- PR abierto en borrador, no fusionado ni desplegado. No fusionar ni desplegar sin autorización expresa.

## 19. Continuidad — pruebas de conservación de fuentes en PR #64 (27-12-2026)

- Se revisaron los PR #59–#64. Todos permanecen abiertos, en borrador y sin fusionar; los PR #59–#63 conservan los HEAD registrados en las secciones anteriores. `main` no se modificó.
- PR #64 continúa en `feat/fuente-scielo-busqueda` y mantiene las cinco fuentes: PubMed, Europe PMC, OpenAlex, Crossref y SciELO.
- HEAD PR #64: `0283d2ceb3b50ccfe1c34e0bb97f0166cddb2e7e`.
- En el HEAD anterior `24634888a4c3d3239c722e6da784e58fd5dd2c14` finalizaron correctamente las ejecuciones push #734 y pull_request #735, incluyendo instalación, pruebas y compilación.
- Se corrigió un salto de línea literal `\\n` en la lista de fuentes de `docs/ESPECIFICACION-FUNCIONAL-NKB.md`.
- Se añadieron pruebas de integración a `tests/literatura.test.ts` para comprobar que:
  1. Un mismo DOI devuelto por Europe PMC y SciELO se fusiona en un único registro y conserva ambas procedencias.
  2. Los metadatos complementarios (resumen y DOI) no se pierden durante la deduplicación.
  3. Si SciELO falla, los resultados válidos de Europe PMC y otras fuentes siguen disponibles.
- GitHub Actions del HEAD `0283d2ceb3b50ccfe1c34e0bb97f0166cddb2e7e` están en ejecución: push #736 (run id 52177823857) y pull_request #737 (run id 52177830596). Consultar ambos resultados antes de considerar validadas las pruebas nuevas.
- El acceso real al RSS de SciELO desde la PWA, CORS y la pertinencia de resultados reales todavía no están verificados. No afirmar que la integración remota funciona hasta probarlo en navegador o disponer de una prueba de integración remota reproducible.
- PR #64 permanece abierto, en borrador, no fusionado ni desplegado. No fusionar ni publicar sin autorización expresa.

### Siguiente paso
1. Revisar los resultados de Actions #736 y #737 y corregir cualquier fallo en la misma rama.
2. Si CI está verde, revisar el parser RSS frente a la respuesta real de SciELO y documentar con precisión cualquier limitación de CORS/conectividad.
3. Actualizar el cuerpo del PR con los resultados confirmados y pendientes reales.
4. Mantener todos los PR abiertos hasta que el usuario autorice expresamente su fusión.


## 20. Revisión de integración y CI actualizado (27-12-2026)

### CI confirmado
- PR #59 HEAD `e4f77e8cfd30dcd33fb0c998ee436c972e905949`: push #738 (run id `52177875003`) y pull_request #739 (run id `52177882316`) completados con conclusión `success`.
- PR #64 HEAD `0283d2ceb3b50ccfe1c34e0bb97f0166cddb2e7e`: push #736 (run id `52177823857`) y pull_request #737 (run id `52177830596`) completados con conclusión `success`.
- Los HEAD de PR #60–#63 continúan siendo los registrados en las secciones anteriores; sus ejecuciones CI conocidas finalizaron correctamente.
- Consulta actual de GitHub: PR #59–#64 abiertos, en borrador, no fusionados y con `mergeable=true`. No se ha modificado `main` ni se ha desplegado.

### Revisión estática de cambios
- PR #60: las seis fases del ciclo y las condiciones de flujo mitral/aórtico/regurgitante son coherentes con el modelo didáctico descrito. Se mantiene la limitación explícita de que es una representación cualitativa, no un cálculo hemodinámico.
- PR #61: se revisó el paso de resultados de búsqueda a Biblioteca/Patologías y la apertura del artículo en modo estudio. La tarjeta de retomar utiliza registros locales `EstudioArticulo` y valida que el artículo todavía exista. Falta comprobar el recorrido real de navegación y recuperación de posición en navegador.
- PR #62: se verificó que el identificador `cardiovascular-1` corresponde a la primera patología del catálogo cardiovascular (estenosis mitral). El paquete de demostración usa identificadores reservados y la retirada elimina esos registros y relaciones identificadas; no elimina la patología base ni registros personales. Falta comprobar la operación completa en la interfaz y la persistencia tras recargar.
- PR #63: el componente de visibilidad mantiene el valor controlado y no modifica el cifrado ni el almacenamiento. Falta comprobar visualización, foco, teclado y lector de pantalla en los distintos campos.
- PR #64: la revisión estática confirma normalización de RSS, extracción de CDATA antes de retirar HTML, procedencia múltiple al deduplicar y conservación de resultados de otras fuentes si SciELO falla. Las pruebas automatizadas no demuestran que el endpoint remoto responda desde el navegador ni que CORS permita la consulta.

### Límites y siguiente trabajo
1. La integración real de SciELO sigue sin confirmación: las consultas web al endpoint no fueron accesibles y eso no permite concluir que el servicio esté caído ni que CORS falle. No presentar la búsqueda remota como validada.
2. Mantener como pendientes las pruebas manuales esenciales de PR #61–#63 y el flujo de datos demo de PR #62. No pedir al usuario que las realice todavía si pueden seguir avanzándose revisiones automatizadas o correcciones autónomas.
3. Continuar con una auditoría cruzada de los flujos de estudio y del estado general de la aplicación; corregir solo defectos reproducibles o riesgos concretos.
4. Preparar una propuesta de cierre de PR cuando la revisión técnica esté completa. No cambiar el estado de borrador, fusionar ni desplegar sin autorización expresa.

**Criterio de cierre:** completar el recorrido encontrar → comprender → consultar evidencia → estudiar → relacionar → practicar → guardar progreso → retomar. No añadir módulos avanzados que no sean necesarios para ese recorrido.


## 21. Auditoría de archivos compartidos entre PR (27-12-2026)

Se compararon los archivos modificados de los PR #59–#64 para anticipar la integración conjunta. Hay archivos compartidos, aunque eso no implica por sí solo un conflicto textual:

- PR #59 y #64: `docs/ESPECIFICACION-FUNCIONAL-NKB.md`.
- PR #60 y #62: `src/app.css`.
- PR #61 y #62: `src/Inicio.tsx` y `src/main.tsx`.
- PR #61 y #63: `src/main.tsx`.
- PR #62 y #63: `src/main.tsx`.

Las modificaciones revisadas de `src/main.tsx` incorporan funcionalidades distintas (navegación/retomar, tutorial y visibilidad de contraseñas). Las de `src/Inicio.tsx` y `src/app.css` también parecen estar en zonas funcionales distintas. Aun así, la integración conjunta debe validarse con una compilación y pruebas después de combinar los cambios; el CI verde de cada PR aislado no demuestra la compatibilidad del conjunto.

No se modificaron ramas funcionales ni se fusionó ningún PR. Mantener como requisito previo al cierre una comprobación de integración que incluya los seis cambios, sin desplegar ni alterar `main` antes de la autorización del usuario.


## 22. Verificación adicional de flujos y CI (27-12-2026)

### CI por HEAD de los seis PR
Se volvió a consultar GitHub Actions para los HEAD vigentes:
- PR #59, HEAD `bbba78ee518d78ca25da015f77b6bac72eb22299`: push #742 (run id `52178258471`) y pull_request #743 (run id `52178261708`), ambos `success`.
- PR #60, HEAD `7ad84fd3271ae22259f05ddd047140fc779f40cf`: push #623 y pull_request #624, ambos `success`.
- PR #61, HEAD `49929f975d5573dca5ab3b6e464f8a379e944acb`: push #656 y pull_request #657, ambos `success`.
- PR #62, HEAD `3c959b0a62268a63b909ce65f23c0a4fd6b4a389`: push #692 y pull_request #693, ambos `success`.
- PR #63, HEAD `53e423d3ec8bf54834404161cf1e7fff14017bc6`: push #705 y pull_request #706, ambos `success`.
- PR #64, HEAD `0283d2ceb3b50ccfe1c34e0bb97f0166cddb2e7e`: push #736 y pull_request #737, ambos `success`.
Nota: los identificadores de ejecución de #60–#63 se corresponden con los IDs de Actions consultados en GitHub; los números #623/#624, etc. son los números de ejecución visibles en el historial previo.

### Verificaciones estáticas adicionales
- PR #61: `EstudioArticulo.posicion` se guarda como valor de 0 a 100 en el entorno de estudio. La tarjeta de Inicio lo presenta correctamente como punto aproximado y la ruta de retomar abre el artículo en la Biblioteca y monta `EntornoEstudio`.
- PR #61: la navegación conserva el destino del resultado durante el cambio de hash y pasa el identificador a Biblioteca/Patologías; la ficha de patología espera a que se cargue el catálogo antes de seleccionarla.
- PR #62: la ruta `tutorial` está incluida en el mapa de títulos usado por el lector del hash, por lo que el enlace desde Inicio se resuelve. La navegación del tutorial usa destinos existentes.
- PR #63: el componente de visibilidad es controlado, mantiene el valor en el estado del formulario, usa botón `type=button` con nombre accesible y conserva Enter para desbloqueo en los campos donde ya existía.
- PR #64: el endpoint RSS sigue sin poder verificarse desde esta herramienta de navegación. No es evidencia de indisponibilidad ni de fallo CORS; la prueba remota desde navegador real continúa pendiente.

### Decisión de integración
- Los seis HEAD tienen CI verde por separado.
- Se han identificado solapamientos de archivos entre #59/#64, #60/#62, #61/#62, #61/#63 y #62/#63.
- La API informa `mergeable=true` individualmente, pero no se ha ejecutado un build sobre una combinación de los seis cambios.
- No se ha creado una rama de integración ni se han fusionado PR. No se modificó `main` ni se publicó.
- Siguiente paso: preparar una integración temporal aislada solo si puede validarse sin cambiar el estado de los PR originales; de lo contrario, mantener explícita la limitación y pedir autorización antes de cualquier operación que altere PR o ramas funcionales.


## 23. Continuidad — cierre de comprobaciones CI y auditoría SciELO (27-12-2026)

### Estado actualizado de PR y CI
- PR #59 HEAD actual: `b638e73b611579a2c7f238bcc32e6a548cefbd04`. GitHub Actions push #746 (run id `52178938242`) y pull_request #747 (run id `52178944560`) terminaron con conclusión `success`.
- PR #60–#64 mantienen los HEAD registrados en la sección 22. Sus ejecuciones push y pull_request siguen siendo las últimas comprobaciones CI conocidas y finalizaron correctamente.
- Consulta de metadatos: PR #59–#64 continúan abiertos, en borrador, no fusionados y con `mergeable=true` individualmente. No hay hilos de revisión inline registrados en ninguno de los seis PR.
- El estado `mergeable=true` individual no sustituye una compilación de la combinación completa.

### Integración conjunta: limitación técnica
- Se intentó preparar una copia local aislada para combinar los seis HEAD y ejecutar build/tests, sin modificar ramas remotas.
- La clonación no pudo comenzar porque el entorno de ejecución no pudo resolver `github.com` (error DNS). Esto es una limitación de conectividad del entorno, no un fallo del repositorio ni una prueba de incompatibilidad entre PR.
- Por tanto, la combinación de los seis cambios sigue sin compilarse ni probarse conjuntamente. No se creó rama temporal, no se alteraron PR, no se modificó `main` y no se desplegó.

### Evidencia adicional sobre SciELO
- Se localizó documentación histórica de la interfaz SciELO que muestra explícitamente la exportación de resultados de búsqueda en RSS/XML desde `search.scielo.org/index.php`: https://eventos.scielo.org/scielo-embrapa/files/2014/02/SciELO-e-a-interoperabilidade-editores.pdf (sección «Interface de pesquisa», páginas 27–28 del documento).
- Esto respalda que el formato RSS utilizado por PR #64 ha existido en la interfaz de búsqueda; no demuestra que la URL y los parámetros actuales sigan operativos, que el endpoint responda desde una PWA ni que CORS permita llamadas directas desde el navegador.
- La prueba de red real y la validación de resultados actuales siguen pendientes. No sustituirlas por la evidencia histórica ni afirmar que SciELO está caído.

### Próximas acciones
1. Mantener los PR abiertos en borrador mientras no exista validación conjunta y revisión funcional suficiente.
2. Reintentar la integración temporal cuando exista un entorno con acceso GitHub, sin cambiar las ramas originales.
3. Seguir revisando el recorrido educativo y corregir solo defectos concretos; no ampliar módulos por razones tecnológicas.
4. No marcar PR como listos, fusionar ni desplegar sin autorización expresa del usuario.


## 24. Revisión de PR de Dependabot #65–#68 (27-12-2026)

### Resultados CI
- PR #65 `fake-indexeddb 6.0.0 → 6.2.9`: push #726 y pull_request #727 terminaron `success`.
- PR #66 `react 18.3.1 → 19.3.1` y `@types/react 18.3.12 → 19.3.4`: push #728 y pull_request #729 terminaron `failure` durante `npm ci`; no llegaron a ejecutarse pruebas ni compilación.
- PR #67 `tslib 2.8.1 → 2.9.1`: push #730 y pull_request #731 terminaron `success`.
- PR #68 `vite-plugin-pwa 0.21.1 → 2.0.0`: push #732 y pull_request #733 terminaron `success`.

### Hallazgo bloqueante en PR #66
- El manifiesto actualiza `react` a 19.3.1 pero deja `react-dom` en 18.3.1. El log de npm es explícito: `react-dom@18.3.1` declara peer `react@^18.3.1`, incompatible con React 19.3.1; `npm ci` termina con `ERESOLVE`.
- También conserva `@types/react-dom` 18.3.1 junto con `@types/react` 19.3.4. Para una migración real a React 19 se deben actualizar en conjunto `react`, `react-dom`, `@types/react` y `@types/react-dom`, y revisar compatibilidad de dependencias y tipos antes de aceptar el cambio.
- No usar `--force` ni `--legacy-peer-deps` como solución: ocultaría el desajuste de versiones. PR #66 no está listo para integrar.

### Consideraciones para los otros PR
- PR #65: actualización de una dependencia de pruebas (fake-indexeddb); CI verde. La integración conjunta debe volver a ejecutar pruebas.
- PR #67: actualización puntual de tslib; CI verde.
- PR #68: actualización mayor de vite-plugin-pwa a 2.0.0; CI verde con Node 22 y Vite 6.4.6, versiones aceptadas por los metadatos de la dependencia. Aun así, antes de integrar comprobar en navegador instalación/actualización de la PWA, precache, navegación offline y recuperación de nuevas versiones; el build no demuestra esos comportamientos.

### Decisión
- PR #65, #67 y #68 son candidatos a revisión de integración, no aprobaciones automáticas. PR #68 requiere además comprobación funcional de PWA.
- PR #66 debe corregirse en su rama Dependabot con el conjunto coherente de versiones React/React DOM y tipos, o mantenerse sin integrar.
- Los PR #59–#68 permanecen abiertos y no fusionados. No se ha modificado `main`, no se ha desplegado y no se ha alterado ningún PR de Dependabot.
## 25. Integración conjunta en runner GitHub Actions (27-12-2026)

### Validación documental PR #59
- HEAD 7d7e93d3aa90ce445d858d8fffab995cb023c7a4: GitHub Actions push #750 (run id 52179738553) y pull_request #751 (run id 52179742545) finalizaron success.
- PR #59 sigue abierto, en borrador y sin fusionar.

### Integración aislada de PR funcionales #59–#64
- Se creó el PR temporal de QA #69: https://github.com/totaltito/nkb/pull/69, rama qa/integracion-prs-59-64-2026-12-27.
- El runner partió de main y obtuvo los HEAD de los PR #59–#64 mediante refs de pull request. La combinación se hizo solo dentro del runner efímero; no se actualizaron ramas funcionales ni main.
- La integración detectó dos conflictos textuales: src/main.tsx entre #61 y #62, y package.json entre #67 y #68. Las resoluciones se aplicaron solo en el runner: se conservó la navegación de #61 y se añadió Tutorial de #62; además se mantuvieron simultáneamente tslib 2.9.1 y vite-plugin-pwa 2.0.0. package-lock.json se comprobó para ambas versiones.
- El job temporal aplica esa resolución de forma explícita en el runner y detiene la integración ante cualquier otro conflicto no previsto.
- En la ejecución push #760 (run id 52180242068), la combinación #59–#64 completó correctamente: combinación de los seis PR, npm ci, npm test y npm run build.
- La validación ordinaria del PR #69 en esa misma ejecución también terminó correctamente. Esto acredita compatibilidad técnica del conjunto bajo la resolución descrita, pero no reemplaza pruebas manuales de interfaz, accesibilidad, navegación ni comportamiento móvil.

### Segunda comprobación de dependencias
- Se amplió el job temporal para integrar también Dependabot #65 (fake-indexeddb), #67 (tslib) y #68 (vite-plugin-pwa), manteniendo excluido #66 por el conflicto React/React DOM documentado en la sección 24.
- La integración final se ejecutó para el HEAD 6a67b72351e8f2273286947ab2f4cabaca1a3f85: push #768 (run id 52180503634) y pull_request #769 (run id 52180510576), ambos con conclusión success.
- El runner combinó #59–#64, #65, #67 y #68; resolvió el solapamiento #67/#68 manteniendo tslib 2.9.1 y vite-plugin-pwa 2.0.0, y verificó que package-lock.json reflejara ambas versiones. Completó npm ci, npm test y npm run build.
- La validación ordinaria del PR temporal también terminó success. Esto valida la combinación de dependencias y el build, pero no demuestra la instalación/actualización PWA ni el precache y la navegación offline. Esas pruebas manuales siguen pendientes.

### Estado y límites
- PR #59–#68 siguen sin fusionar. PR #69 es temporal y no debe fusionarse: solo existe para ejecutar QA en GitHub Actions.
- No se ha modificado main, no se ha desplegado y no se ha cambiado el estado de ningún PR funcional ni Dependabot.
- No hay autorización para fusionar ni publicar.

## 26. Smoke test PWA y comprobación externa SciELO (27-12-2026)

### PWA: service worker y navegación offline
- Se amplió el PR temporal #69 con un smoke test automatizado usando Chromium/Playwright 1.58 en runner Ubuntu 24.04 y el build integrado de #59–#65, #67 y #68.
- HEAD de QA: 6d8b6038e04bfdbe121f1ef17c6a464b64bf3aa0.
- GitHub Actions push #790 (run id 52181667577) y pull_request #791 (run id 52181674397) terminaron success.
- Recorrido automatizado completado en Chromium:
  - creación y desbloqueo de biblioteca cifrada;
  - mostrar y ocultar contraseña;
  - abrir tutorial, añadir y retirar datos de demostración;
  - búsqueda global del artículo y apertura de su entorno de estudio;
  - retomar el artículo desde la tarjeta de Inicio con el entorno de estudio abierto;
  - recarga sin conexión y nuevo desbloqueo de la biblioteca local.
- Evidencia PWA: service worker activo; scope http://127.0.0.1:4173/nkb/; script http://127.0.0.1:4173/nkb/sw.js; recarga offline HTTP 200; contenido visible; cero errores JavaScript.
- Esto valida el flujo principal integrado en Chromium de runner. No sustituye instalación/actualización real en Android/iOS, recuperación de versiones nuevas, permisos ni comportamiento específico de cada navegador/dispositivo.

### SciELO: resultado no concluyente por protección anti-bot
- Desde el runner de GitHub Actions, la consulta RSS de prueba a search.scielo.org respondió HTTP 403 y devolvió HTML de desafío Bunny Shield, no XML/RSS.
- La respuesta no incluyó Access-Control-Allow-Origin. Al tratarse de un desafío anti-bot, esto no demuestra que SciELO esté caído ni que CORS falle para navegadores normales.
- El job registra el resultado como no concluyente y continúa; no se modificó el endpoint de SciELO ni se introdujo un proxy.
- La conectividad real desde la PWA servida en https://totaltito.github.io/nkb/ sigue pendiente de verificación en navegador normal. PR #64 recibió esta limitación en su descripción.

### Estado consolidado
- Integración temporal #59–#65, #67 y #68: npm ci, npm test, npm run build y smoke test offline Chromium completados con éxito.
- #66 permanece excluido por ERESOLVE entre React 19 y react-dom 18.
- PR #69 permanece abierto en borrador y no debe fusionarse: solo sirve como entorno de QA temporal.
- Todos los PR funcionales #59–#68 siguen abiertos y sin fusionar. No se ha modificado main ni se ha desplegado.

## 27. Lista de comprobaciones pendientes antes de cerrar PRs (27-12-2026)

### Comprobado automáticamente en la integración conjunta
- #59–#64, #65, #67 y #68 se combinaron en el runner; npm ci, npm test y npm run build pasaron.
- El smoke test Chromium cubrió creación/desbloqueo cifrado, visibilidad de contraseña, tutorial, alta/baja de datos demo, búsqueda global, apertura del entorno de estudio, retomar desde Inicio y desbloqueo offline. Push #790 y pull_request #791: success.
- #66 no se integró ni se probó en conjunto por ERESOLVE React 19 / react-dom 18.

### Pruebas manuales aún necesarias
1. **#60 Cardiovascular:** precisión del contenido con revisión de enfermería/fisiología, teclado, lector de pantalla, prefers-reduced-motion y diseño móvil.
2. **#61 Búsqueda/retomar:** seleccionar patologías y PDF desde resultados; comprobar sección y posición reales guardadas al retomar; probar teclado y móvil.
3. **#62 Tutorial:** revisar visualmente las nueve etapas, legibilidad, orientación y controles en móvil; verificar que los datos demo no interfieren con registros personales.
4. **#63 Contraseñas:** comprobar PIN, contraseña maestra, exportación e importación; teclado, foco, etiquetas y lector de pantalla.
5. **#64 SciELO:** probar desde un navegador normal en el origen real de la PWA; verificar CORS, feed RSS, pertinencia, metadatos, DOI y deduplicación. El 403 Bunny Shield de GitHub Actions es inconcluso.
6. **#68 PWA:** instalar y actualizar en Android/iOS y navegadores de escritorio; probar precache, modo offline, recuperación de una nueva versión y reapertura después de cerrar el navegador.
7. **#66 Dependabot:** no integrar hasta resolver conjuntamente React, React DOM y ambos paquetes de tipos; revisar compatibilidad y ejecutar pruebas completas.

### Condición de cierre
- No marcar ningún PR como aprobado únicamente por CI o por el smoke test automatizado.
- Revisar la lista manual y el estado de dependencias; corregir defectos reproducibles.
- Presentar el conjunto final para autorización. No fusionar PR, modificar main ni desplegar sin autorización expresa.
- Mantener el principio rector: cerrar los flujos que ayudan a estudiar enfermería; no abrir trabajo técnico adicional sin beneficio educativo concreto.

## 28. Estado consolidado para continuidad (27-12-2026)

### Pull requests abiertos
| PR | Estado | HEAD | Nota |
|---|---|---|---|
| #59 | draft, CI verde | 9e749fd21b81cd7da657733cb91cffb3e39729e3 | Documentación y continuidad actualizada; push #794 y PR #795 success. |
| #60 | draft, CI verde | 7ad84fd3271ae22259f05ddd047140fc779f40cf | Modelo cardiovascular, revisión manual accesibilidad pendiente. |
| #61 | draft, CI verde | 49929f975d5573dca5ab3b6e464f8a379e944acb | Búsqueda global, acceso directo y retomar estudio; smoke integrado pasó. |
| #62 | draft, CI verde | 3c959b0a62268a63b909ce65f23c0a4fd6b4a389 | Tutorial y datos demo; smoke integrado pasó alta/baja. |
| #63 | draft, CI verde | 53e423d3ec8bf54834404161cf1e7fff14017bc6 | Visibilidad de contraseña; prueba del campo maestro pasó. |
| #64 | draft, CI verde | 0283d2ceb3b50ccfe1c34e0bb97f0166cddb2e7e | SciELO; endpoint bloqueado por Bunny Shield en runner, conectividad real pendiente. |
| #65 | abierto, CI verde | f980f46507408a9fcfbb8ac6e7c89fda649d64a3 | fake-indexeddb; integrado y probado en runner. |
| #66 | abierto, CI falla | 93ea4f878b32a887af969ccead058e4ad3237599 | React 19 / react-dom 18: ERESOLVE; excluido. |
| #67 | abierto, CI verde | 7e57bcb94a2f7ec5b976c4422ebda9e60fbc1c6d | tslib; integrado con #68 en runner. |
| #68 | abierto, CI verde | 9ae1ef06f42eec65588674bb0b1b774c9a051cfe | vite-plugin-pwa 2.0.0; build y smoke offline Chromium pasaron. |
| #69 | draft, CI verde | 6d8b6038e04bfdbe121f1ef17c6a464b64bf3aa0 | QA temporal; no fusionar. |

### Evidencia integrada definitiva
- PR temporal #69 combinó #59–#65, #67 y #68; excluyó #66.
- Push #790 (run id 52181667577) y pull_request #791 (run id 52181674397): success.
- npm ci, npm test, npm run build y recorrido Chromium completo: success.
- No se ha fusionado ningún PR, no se ha modificado main y no se ha desplegado.

### Próximos pasos
1. Completar las pruebas manuales descritas en sección 27.
2. Resolver o dejar explícitamente excluido #66; no forzar dependencias.
3. Confirmar SciELO desde navegador real; si sigue sin responder, decidir si mantener la fuente como experimental o retirarla del alcance antes de aprobar #64.
4. Revisar estado final de cada PR y preparar una propuesta de integración para autorización expresa.
5. No fusionar ni desplegar sin autorización expresa.

## 29. Auditoría de seguridad del conjunto integrado (27-12-2026)

- En la combinación #59–#65, #67 y #68, npm audit reportó 4 vulnerabilidades moderadas y 0 altas/críticas.
- Paquetes del árbol de desarrollo/build afectados:
  - glob 11.1.0 (rango reportado 9.0.0–13.0.7);
  - minimatch 10.2.6 (rango reportado 7.0.0–11.0.7);
  - workbox-build 7.4.1 (rango reportado >=7.4.0);
  - vite-plugin-pwa 2.0.0 (rango reportado >=1.2.0, a través de workbox-build).
- La auditoría separada de dependencias de producción con npm audit --omit=dev reportó 0 vulnerabilidades (0 low, 0 moderate, 0 high, 0 critical). Los cuatro hallazgos están en la cadena de herramientas de compilación/PWA; no aparecen en dependencias runtime distribuidas.
- npm audit marcó vite-plugin-pwa 1.1.0 como una corrección disponible con cambio semver major. No se aplicó downgrade, override ni actualización automática: primero hay que verificar compatibilidad de Workbox/PWA, instalación, build y offline.
- La integración funcional y el recorrido Chromium continúan pasando, pero #68 no debe considerarse libre de riesgo de cadena de suministro. Antes de fusionar, decidir si probar vite-plugin-pwa 1.1.0, un override compatible de glob/minimatch o aceptar explícitamente el riesgo moderado de build-time.
- No ejecutar npm audit fix, --force ni --legacy-peer-deps de forma automática. Mantener el bloqueo #66 independiente (React 19 / react-dom 18).
- Evidencia: PR temporal #69, ejecución push #800 (run id 52182481765) y pull_request #801 (run id 52182486406), ambos success; los informes de auditoría están en los logs del job de integración.

## 30. Verificación posterior de continuidad y alternativa PWA (27-12-2026)

### Estado actualizado de CI
- El HEAD actual de PR #59 es `f1a593742c4a94a513f54216c648eb736d6d9ac0`.
- En ese SHA, GitHub Actions terminó correctamente: push #802 (run id `52182650760`) y pull_request #803 (run id `52182655037`).
- La sección 29 quedó validada por ambos flujos; no hay CI pendiente para el HEAD actual de PR #59.
- El PR #59 sigue abierto en borrador y no fusionado.

### Evaluación temporal de vite-plugin-pwa 1.1.0
- En la rama temporal de QA #69 se probó sustituir únicamente en el runner `vite-plugin-pwa 2.0.0` por `1.1.0`; no se modificaron package.json, package-lock.json ni ramas de producto.
- La variante 1.1.0 instaló dependencias, ejecutó pruebas y compilación, generó el service worker (7 entradas de precache) y superó el smoke test Chromium.
- El smoke test confirmó service worker activo, recarga offline HTTP 200, pantalla de desbloqueo disponible, desbloqueo de la biblioteca local, contenido visible y cero errores JavaScript.
- La auditoría del árbol completo con 1.1.0 reportó 3 vulnerabilidades moderadas (glob, minimatch y workbox-build), 0 altas/críticas. `npm audit --omit=dev` reportó 0 vulnerabilidades en producción.
- La variante 1.1.0 elimina del informe el hallazgo atribuido directamente a vite-plugin-pwa 2.0.0, pero **no corrige todos los hallazgos**. La prueba es evidencia de compatibilidad en el runner, no una recomendación automática de downgrade ni una aprobación de seguridad.
- Antes de modificar PR #68 se debe identificar una resolución segura y compatible de glob/minimatch/Workbox, o decidir explícitamente si se acepta el riesgo moderado de build-time. No ejecutar `npm audit fix`, overrides ni downgrades sin validar lockfile, build, tests y PWA offline.

### Estado de PRs y límites
- PR #59–#68 permanecen abiertos y sin fusionar; PR #69 permanece abierto en borrador como QA temporal y **no debe fusionarse**.
- PR #66 sigue fallando por el desacople React 19 / react-dom 18 y permanece excluido de la integración.
- PR #69, HEAD `b455b0e880e482d68f50da19c8e6ec32ecffab6f`, tiene push #804 (run id `52182718572`) y pull_request #805 (run id `52182724065`) en success. Ambos incluyen la prueba temporal 1.1.0.
- La respuesta 403 Bunny Shield de SciELO sigue siendo no concluyente; no se ha introducido proxy ni cambiado el endpoint.
- No se ha fusionado ningún PR, modificado `main` ni desplegado.


## 31. Confirmación de CI y estado final de revisión (27-12-2026)

### Continuidad documental
- PR #59 apunta al HEAD `203355ad6b06479ca7a08c8db1e09199045ef792` en la consulta de estado.
- En ese HEAD, push #806 (run id `52183633498`) y pull_request #807 (run id `52183637647`) finalizaron `success`.
- El HEAD documental anterior `05878ae1eddbf8f019f3d9b02bdbc8ab904f5089` también tenía push #792 y pull_request #793 en `success`; la verificación vigente es #806/#807.

### Estado de PRs reconsultado
- PR #59: abierto, draft, mergeable; documentación y continuidad.
- PR #60: abierto, draft, mergeable; correcciones cardiovasculares. CI previo verde; siguen pendientes revisión de precisión y comprobaciones manuales de accesibilidad/dispositivo.
- PR #61: abierto, draft, mergeable; buscador y retomar estudio. Smoke test integrado Chromium cubrió el recorrido del artículo; patologías, PDF y persistencia de posición requieren revisión manual adicional.
- PR #62: abierto, draft, mergeable; tutorial. Smoke test integrado cubrió apertura y alta/baja del paquete DEMO; revisión visual de las nueve etapas en móvil pendiente.
- PR #63: abierto, draft, mergeable; visibilidad de contraseñas. Smoke test cubrió contraseña maestra; PIN, importación/exportación, teclado y lector de pantalla pendientes.
- PR #64: abierto, draft, mergeable; SciELO. CI verde, pero el probe desde GitHub Actions recibe HTTP 403 Bunny Shield; conectividad real y CORS desde navegador normal siguen sin confirmar.
- PR #65: abierto, no draft, mergeable; fake-indexeddb 6.2.9. Push #726 y pull_request #727: success.
- PR #66: abierto, no draft, mergeable; React y tipos React 19 con React DOM/tipos DOM 18. Push #728 y pull_request #729: failure por conflicto de dependencias ERESOLVE. No forzar ni integrar.
- PR #67: abierto, no draft, mergeable; tslib 2.9.1. Push #730 y pull_request #731: success.
- PR #68: abierto, no draft, mergeable; vite-plugin-pwa 2.0.0. El build y smoke offline integrados pasaron, pero npm audit reporta vulnerabilidades moderadas en la cadena dev/build. La prueba temporal de 1.1.0 también pasó build/offline, pero conserva tres hallazgos moderados (glob, minimatch y workbox-build); no se ha aplicado downgrade ni override. No aprobar seguridad solo por el smoke test.
- PR #69: abierto, draft, mergeable; instrumento temporal de QA. No fusionar.

### Criterio de integración
- La integración conjunta en el runner combinó #59–#65, #67 y #68 y superó instalación, pruebas, build y recorrido Chromium; #66 quedó excluido.
- El éxito de integración no reemplaza pruebas manuales, evaluación clínica del contenido ni revisión de seguridad de dependencias.
- #65 y #67 son candidatos técnicos de bajo alcance con CI verde; su integración sigue requiriendo autorización del usuario.
- #68 requiere resolver o aceptar explícitamente el riesgo moderado de la cadena de build antes de recomendar integración.
- #64 requiere confirmar SciELO desde navegador normal o decidir mantener la fuente como experimental/no habilitada.
- No fusionar PRs, cerrar PRs, modificar `main` ni desplegar sin autorización expresa.
- No se ha modificado `main`, no se ha fusionado ningún PR y no se ha desplegado.


## 32. Cierre de la verificación documental de esta etapa (27-12-2026)

- La actualización de la sección 31 quedó en el commit `39cb8675ef49e38b611cb6f680ca4014b2163eff` de la rama de documentación.
- GitHub Actions push #808 (run id `52184058475`) y pull_request #809 (run id `52184062774`) finalizaron `success` para ese commit.
- PR #59 continúa abierto, en borrador, mergeable y sin fusionar.
- Se reexaminaron los patches de #65 y #67: ambos se limitan a actualizar la versión directa y su entrada/resolución en package-lock; no contienen cambios de aplicación. CI individual verde y smoke integrado verde. Son candidatos de bajo riesgo, no se fusionaron.
- Se reexaminó #68: actualiza vite-plugin-pwa 0.21.1 a 2.0.0, Workbox de 7.3.x a 7.4.1 y eleva Node mínimo del plugin a 20.19.0. El runner usa Node 22 y el smoke PWA pasa. Persisten hallazgos moderados en dependencias de build. La alternativa 1.1.0 probada en runner no elimina todo el riesgo; no aplicar override/downgrade sin lockfile reproducible y verificación completa.
- Investigación de advisories: los reportes públicos identifican glob y minimatch transitivos en workbox-build 7.4.1; el upstream Workbox tiene seguimiento abierto sobre sus rangos de dependencias. No se aplicó workaround no verificado. Referencias: https://github.com/GoogleChrome/workbox/issues/3599 y https://github.com/GoogleChrome/workbox/issues/3580.
- La etapa de auditoría automatizada y documentación queda cerrada: CI documental verde, integración automatizada verde, riesgos y pruebas manuales restantes registrados. La etapa de integración/publicación del producto **no** queda cerrada: requiere autorización expresa para merge/deploy y comprobaciones manuales de dispositivo, accesibilidad y SciELO.
- Sin cambios en `main`; no se fusionó ni cerró ningún PR; no se desplegó.

## 33. Criterios mínimos de aceptación y pendientes extensibles (27-12-2026)

Esta sección sustituye las listas abiertas de comprobaciones repetitivas por criterios mínimos, evidencia disponible y pendientes concretos. No amplía el alcance funcional ni convierte las pruebas manuales futuras en requisitos para seguir desarrollando indefinidamente.

### Criterios mínimos por cambio

| PR | Requisito funcional mínimo | Evidencia disponible | Pendiente / decisión |
|---|---|---|---|
| #59 | La documentación debe reflejar el alcance real, límites y continuidad sin modificar la aplicación. | PR documental; CI del HEAD vigente informado como success. | Ningún pendiente funcional. Actualizar solo cuando cambie una decisión o el estado real. |
| #60 | Los flujos por fase deben ser coherentes para normal, estenosis e insuficiencia mitral; el movimiento reducido no debe forzar animación. | Pruebas unitarias de fases/variantes y CI success; cambios de accesibilidad incluidos. | Revisión puntual con teclado/lector de pantalla y un móvil real. No ampliar el modelo ni crear cálculos clínicos. |
| #61 | Elegir un artículo o patología desde búsqueda debe llevar al destino concreto; «Retomar» debe reabrir el artículo estudiado. | Smoke Chromium integrado: artículo localizado, ficha abierta y entorno de estudio retomado sin errores JS. | Confirmar manualmente patología, PDF y restauración de sección/posición. Si se detecta fallo reproducible, corregirlo; no ampliar a todos los tipos de resultado sin necesidad. |
| #62 | El tutorial debe abrirse, conservar su avance y permitir añadir/retirar el paquete DEMO sin borrar datos personales. | Smoke Chromium integrado: tutorial abierto, datos DEMO añadidos y retirados correctamente. | Revisión visual breve de legibilidad y navegación en móvil. No exigir nueve pruebas manuales independientes si el recorrido principal funciona. |
| #63 | El usuario debe poder mostrar y volver a ocultar credenciales sin alterar su almacenamiento ni seguridad. | Smoke Chromium integrado: contraseña maestra alterna visible/oculta; CI success. | Comprobar una vez PIN y exportación/importación, más foco/teclado. Lector de pantalla solo para confirmar nombre y estado accesibles del control. |
| #64 | SciELO solo cuenta como fuente operativa si entrega resultados utilizables y no interrumpe las otras fuentes cuando falla. | Tests de normalización, CDATA, deduplicación y resiliencia; CI success. El runner recibió HTTP 403 Bunny Shield, no RSS. | No declarar conectividad real. Mantener como experimental/no imprescindible hasta probar desde navegador normal; si no funciona, dejarla desactivada o retirarla sin afectar las otras cuatro fuentes. |
| #65 | La actualización de fake-indexeddb no debe cambiar comportamiento de la app ni romper instalación/pruebas. | Patch limitado a versión/lockfile; CI individual e integración conjunta success. | Sin pendiente funcional conocido. |
| #66 | React y sus tipos deben mantener versiones compatibles entre sí y con React DOM. | CI falla en npm ci por React 19 frente a react-dom 18 y tipos desalineados. | Bloqueado. No forzar instalación; reconsiderar solo como migración coordinada y separada. |
| #67 | La actualización de tslib debe conservar instalación, tests y build. | Patch limitado a versión/lockfile; CI individual e integración conjunta success. | Sin pendiente funcional conocido. |
| #68 | La PWA debe generar service worker y permitir abrir/desbloquear contenido local sin conexión. | Build y smoke Chromium integrado: service worker activo, recarga offline HTTP 200, biblioteca local desbloqueada y sin errores JS. | Hay hallazgos moderados en dependencias de build y falta instalación/actualización real en dispositivo. No integrar hasta decidir mitigación compatible o aceptación explícita del riesgo. |
| #69 | El runner debe comprobar la integración sin introducir cambios de QA en la aplicación publicada. | Integración temporal, tests, build y smoke Chromium success. | Herramienta temporal únicamente; nunca fusionar. |

### Pendientes imprescindibles antes de considerar cada función cerrada

1. #60: comprobar que el control manual y el aviso de movimiento reducido son utilizables con teclado y en móvil; no equivale a una certificación completa de accesibilidad.
2. #61: confirmar los destinos de patología y PDF y que la posición guardada del artículo se recupera.
3. #62: confirmar que el recorrido se entiende y se lee correctamente en una pantalla móvil; los datos DEMO deben seguir siendo claramente identificables y reversibles.
4. #63: confirmar que el control se aplica también a PIN y contraseñas de copia de seguridad y que tiene etiqueta/estado accesible.
5. #64: una prueba desde navegador normal del origen publicado. Hasta entonces, no depender de SciELO para la búsqueda principal.
6. #68: decidir el riesgo moderado de build y realizar una instalación/actualización real de PWA antes de adoptar el cambio de versión.

Estas comprobaciones se ejecutan una vez por criterio y se registra el resultado. Solo se repiten si cambia el código relacionado, falla una prueba o aparece un defecto reproducible.

### Mejoras que pueden reservarse para futuras decisiones

No bloquean la integración de las funciones básicas y no deben implementarse sin una necesidad educativa concreta:

- Extender «Retomar tu aprendizaje» a otros tipos de contenido si los registros de uso muestran que reduce pasos reales.
- Convertir el tutorial de estenosis mitral en una plantilla reutilizable para otras patologías cuando exista contenido revisado y una ruta de estudio clara.
- Incorporar OCR para PDF escaneados si la falta de texto seleccionable impide estudiar documentos relevantes.
- Valorar biometría, sincronización o copia remota solo tras definir privacidad, recuperación y seguridad de datos.
- Evaluar IA o traducción automática solo con un diseño explícito de privacidad, coste y control del estudiante; el flujo manual actual sigue siendo válido.
- Añadir recursos visuales o modelos de otros sistemas solo cuando expliquen mejor un concepto que texto/esquema y exista contenido fiable.
- Revisar la actualización mayor de React como proyecto independiente, no como arreglo incidental de Dependabot.
- Reevaluar dependencias PWA cuando exista una solución reproducible para los hallazgos moderados.

### Decisión de cierre de esta revisión

- La evidencia automatizada es suficiente para considerar probados los flujos principales cubiertos por el smoke test; no certifica todos los dispositivos ni toda la accesibilidad.
- #59, #60, #61, #62, #63, #65 y #67 quedan como candidatos funcionales/técnicos para una decisión de integración, sujetos a los pendientes puntuales anteriores.
- #64 queda experimental hasta verificar el servicio real; #66 bloqueado por incompatibilidad; #68 retenido por riesgo moderado de build y prueba de actualización real pendiente.
- #69 se conserva solo como herramienta temporal de QA.
- No se fusiona, cierra ni publica ningún PR por esta anotación. No se modifica `main`.
- No abrir otra ronda de auditoría salvo cambio de código, fallo reproducible o decisión explícita de producto.


## 34. Sincronización de SciELO con main (31-12-2026)

- PR #64 continúa abierto, en borrador y sin fusionar: https://github.com/totaltito/nkb/pull/64.
- Se integraron en la rama `feat/fuente-scielo-busqueda` los 7 commits que faltaban de `main` mediante un commit de merge `477ebfcc58de0ead3e481248572b3b33efd48923`; el commit anterior de la rama era `163b465510b96844e74924a7f5fbe622285c8863` y el segundo padre es el main `bc58af7b43a7b3d303f8df1a8fe8d63a751f9f3d`.
- La comparación posterior confirma `ahead_by=17`, `behind_by=0`; el diff del PR sigue limitado a seis archivos: especificación, estado de implementación, `src/Casos.tsx`, `src/NovedadesCientificas.tsx`, `src/literatura.ts` y `tests/literatura.test.ts`.
- Se resolvió el único solapamiento documental conservando la descripción más completa de SciELO (RSS experimental + enlace directo) y eliminando una segunda entrada duplicada.
- Se actualizó la descripción del PR: ya no contiene identificadores de Actions obsoletos y registra la limitación anti-bot/CORS sin afirmar que el acceso RSS directo demuestre que `fetch()` funciona desde la PWA.
- Nueva ejecución Actions push #52970718402 para el merge commit: estaba en cola al registrar esta nota. Debe comprobarse su resultado antes de marcar la rama validada. No había todavía ejecución `pull_request` registrada para este SHA en la consulta.
- La prueba previa del HEAD anterior sigue siendo válida como evidencia histórica: 112 tests y build success (#837); después de integrar main hay que usar exclusivamente el resultado del nuevo CI para aceptar el HEAD actual.
- El usuario confirmó que al abrir el RSS de SciELO ve varios elementos `item` con títulos. Esto confirma que el feed entrega contenido en esa apertura, pero no valida CORS ni la lectura del RSS desde el origen de la PWA.
- No se fusionó el PR #64, no se tocó `main` y no se publicó nada. La fusión final requiere autorización expresa porque publica automáticamente GitHub Pages.
