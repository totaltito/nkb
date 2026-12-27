# Lector PDF local

NKB utiliza PDF.js para representar los documentos guardados en IndexedDB, sin enviar el archivo a un servidor ni depender del visor PDF externo del navegador.

## Funciones

- Lectura por página y ajuste de zoom al ancho disponible.
- Navegación por página y marcadores.
- Búsqueda de una palabra o frase en el texto extraíble de todas las páginas, con resultados que permiten saltar a la página.
- Indexación opcional del texto extraíble para que el buscador global encuentre términos dentro del PDF.
- Selección de texto en la capa de texto de PDF.js, incluso en pantallas táctiles compatibles.
- Anotaciones que conservan tanto la nota del usuario como el fragmento seleccionado y la página.
- Persistencia local y respaldo ZIP ampliado; el respaldo conserva los fragmentos de anotación. El índice de texto es regenerable y no se duplica en el ZIP; después de restaurar un PDF, se puede volver a indexar con un toque.
- Funcionamiento sin conexión después de guardar el PDF y cargar la aplicación.

## Límites

- Los PDF escaneados como imagen no contienen texto seleccionable; requieren OCR, que no está integrado.
- La búsqueda recorre las páginas cuando el usuario la solicita y puede tardar en documentos extensos.
- La precisión de selección depende de cómo se haya generado el PDF y de su capa de texto.
- Importa solo documentos que tengas derecho a utilizar. NKB no elimina restricciones de acceso ni autoriza redistribución.
