# Cifrado local de NKB

## Qué protege

NKB cifra en IndexedDB los campos de contenido que no necesita utilizar como índices: fichas, apuntes, síntesis, conceptos, preguntas, borradores IA, registros de casos, artículos guardados, metadatos y contenido binario de PDF. El cifrado se aplica en el almacenamiento local mediante el middleware de Dexie y XSalsa20-Poly1305 (TweetNaCl).

La contraseña maestra se transforma en una clave de 256 bits con PBKDF2-HMAC-SHA-256 y una sal aleatoria de 128 bits, usando 600.000 iteraciones. La contraseña no se almacena ni se envía al servidor. La clave permanece en memoria mientras la aplicación está desbloqueada.

## Metadatos que permanecen visibles

IndexedDB necesita conservar algunos campos para localizar y ordenar registros. Permanecen visibles los identificadores, fechas de modificación, estados y algunos identificadores de relación. Se retiraron los índices de nombres de conceptos y patologías, y de títulos/nombres de archivos PDF para que esos textos también se cifren. Los índices restantes no contienen el cuerpo de los apuntes o documentos, pero sí pueden revelar estructura y actividad de la biblioteca.

Las preferencias visuales y la sal de derivación se conservan en el almacenamiento del navegador. La sal no es secreta; se conserva en IndexedDB y como copia auxiliar en el almacenamiento local del navegador para derivar la misma clave al volver a introducir la contraseña.

## Primera activación y migración

En la primera apertura después de instalar esta versión, NKB pide crear una contraseña maestra. El middleware cifra los registros existentes sin exportarlos a Internet y mantiene los índices necesarios. La migración se ejecuta en el propio dispositivo.

Ante una contraseña incorrecta o un error de validación de clave, la aplicación no debe borrar tablas. Si falla el desbloqueo, se puede recargar e intentar de nuevo.

## Responsabilidades del usuario

- Usa una frase de contraseña larga, única y fácil de conservar en un gestor de contraseñas.
- No borres los datos del sitio de NKB en Chrome: la sal también se conserva en IndexedDB, pero borrar todos los datos del sitio elimina tanto la biblioteca como su configuración.
- Guarda una copia de seguridad protegida con contraseña en otro lugar seguro.
- La contraseña maestra no se puede recuperar. Si se pierde, no será posible descifrar la biblioteca local.
- Los PDF y archivos Markdown exportados por separado no se cifran automáticamente; protégelos al guardarlos o compartirlos.
- El PIN opcional sigue siendo un bloqueo adicional de interfaz, no sustituye a la contraseña maestra.

## Límites

El cifrado protege los datos almacenados en IndexedDB cuando NKB está cerrada o bloqueada por recarga. Mientras NKB está desbloqueada, los datos descifrados existen en la memoria de la aplicación para poder trabajar con ellos. No protege frente a un dispositivo comprometido, extensiones maliciosas, capturas de pantalla ni acceso físico a una sesión ya desbloqueada.

La biblioteca sigue siendo local-first y funciona sin conexión después de cargar la aplicación. GitHub aloja el código, no los registros personales del usuario.
