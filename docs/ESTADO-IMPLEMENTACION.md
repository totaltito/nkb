# Estado de implementación de NKB

**Actualizado:** 27 de diciembre de 2026  
**Aplicación:** https://totaltito.github.io/nkb/  
**Repositorio:** https://github.com/totaltito/nkb

Este documento distingue funciones implementadas de límites que siguen pendientes. La aplicación es una herramienta personal de aprendizaje; no diagnostica, no prescribe y no sustituye el juicio profesional ni los protocolos institucionales.

## Funciones implementadas

| Área | Estado |
|---|---|
| HUB, navegación, temas claro/oscuro y personalización de tarjetas | Implementado |
| Biblioteca de patologías por sistemas, relaciones y casos | Implementado |
| Biblioteca científica y búsqueda multifuente | PubMed, Europe PMC, OpenAlex, Crossref y SciELO (RSS experimental; enlace directo alternativo si no responde) |
| Grupos Fundamentales, Aportes recientes y Guías/evidencia clínica | Implementado; clasificación manual |
| Evaluación crítica de artículos | Cinco criterios separados, sin puntuación global automática |
| Seguimiento de cambios científicos | Historial por artículo, comparación anterior/nuevo, fuente y fecha; aplicar/descartar y clasificación humana |
| Fuentes de guías y revisiones | Búsqueda de guías y revisiones en PubMed; consulta Cochrane limitada a registros indexados en PubMed; portales oficiales externos |
| Entorno de estudio | Fuente, síntesis, apuntes, conceptos y preguntas vinculadas |
| Asistente IA | Flujo manual de copiar/pegar; las respuestas quedan como borradores revisables |
| Autoevaluación y repetición espaciada | Implementado |
| Bitácora voluntaria | Notas, duración y vínculos opcionales con artículos/casos; cifrada y respaldada |
| Modelos educativos | Catálogo de cinco sistemas; modelo cardiovascular especializado y secuencias introductorias para los otros cuatro |
| Lector PDF local | PDF.js, páginas, zoom, búsqueda, selección, marcadores y anotaciones con fragmentos |
| Buscador global | Patologías, artículos, apuntes, preguntas, objetivos, bitácora y texto de PDF indexados manualmente |
| Traducción | Flujo manual de resúmenes; conserva original y traducción por separado |
| Seguridad y respaldo | Cifrado local, bloqueo por PIN y respaldo ZIP con AES-GCM cuando se protege con contraseña |

## Límites conocidos

1. **Actualización científica:** revisa como máximo tres patologías y cinco resultados por patología, priorizando los últimos tres años. No es una revisión sistemática ni vigilancia exhaustiva. La clasificación de ampliación, cambio o posible contradicción la realiza el usuario tras leer la fuente.
2. **Cochrane:** la consulta automática cubre registros de *Cochrane Database of Systematic Reviews* indexados en PubMed, no todo Cochrane Library ni CENTRAL. El portal completo se abre manualmente.
3. **NICE:** se enlaza el portal público. La API requiere autorización/licencia; no se consume automáticamente.
4. **PDF:** el texto escaneado como imagen necesita OCR, aún no integrado. El índice de texto es opcional y regenerable; no se duplica en el respaldo ZIP.
5. **Modelos:** solo el cardiovascular tiene una visualización especializada. Los modelos respiratorio, renal, digestivo e inmunológico son secuencias didácticas cualitativas, no simulaciones cuantitativas ni calculadoras clínicas.
6. **Biometría:** el desbloqueo disponible es por PIN. No hay desbloqueo biométrico integrado.
7. **GitHub:** la rama `main` aún requiere activar protección mediante Rulesets/Branch protection en la configuración del repositorio.
8. **Dependencias:** la última auditoría de CI registra tres vulnerabilidades moderadas en la cadena de construcción (`glob`, `minimatch` y `workbox-build`), sin alertas altas ni críticas. La corrección de `glob` requiere una actualización compatible de Workbox; no se fuerza una actualización mayor incompatible.

## Privacidad y uso

- Los datos personales se guardan localmente en el navegador y se cifran con la configuración local de NKB.
- El código del repositorio es público, pero eso no publica la biblioteca local del teléfono.
- Los respaldos deben exportarse con contraseña para usar cifrado AES-GCM.
- No introducir nombres, identificadores ni otros datos identificables de pacientes.
- No importar ni redistribuir documentos protegidos sin autorización.
- Los modelos y contenidos educativos no deben utilizarse para tomar decisiones clínicas individuales.

## Validación

Las mejoras recientes se fusionaron mediante solicitudes de cambios y se validaron con instalación limpia, pruebas automatizadas y compilación. La publicación se comprueba por separado en GitHub Pages; una fusión por sí sola no se considera confirmación de despliegue.
