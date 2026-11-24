# Mi Cámara PWA — Guía breve

## 1. Abrir en VS Code
Descomprime la carpeta y abre `mi-camara-pwa` en VS Code.

## 2. Probar en computadora
Usa la extensión Live Server: clic derecho sobre `index.html` → Open with Live Server.
Abre la dirección `http://localhost:5500` (o la que indique Live Server).
En `localhost` puedes probar el permiso de cámara.

## 3. Publicar con GitHub Pages
1. Crea un repositorio público de GitHub, por ejemplo `mi-camara-pwa`.
2. Sube a la **raíz** del repositorio `index.html`, `style.css`, `app.js`, `manifest.json`, `service-worker.js` y la carpeta `icons`.
3. Ve a Settings → Pages → Build and deployment → Deploy from a branch.
4. Elige `main`, carpeta `/(root)` y guarda.
5. Abre el enlace que GitHub Pages te muestre, generalmente `https://TU-USUARIO.github.io/mi-camara-pwa/`.

## 4. Probar en tu celular
- Abre el enlace HTTPS publicado.
- Pulsa Abrir cámara. Primero verás un mensaje propio de la app.
- Pulsa Cancelar y comprueba que **no** aparece el permiso del navegador.
- Repite y pulsa Continuar. Acepta el permiso nativo.
- Pulsa Cambiar cámara. Después Apagar cámara.
- Android/Chrome: usa el botón Instalar si aparece o la opción del menú del navegador.
- iPhone/Safari: Compartir → Agregar a inicio (el botón JS no está disponible en iOS).

## 5. Evidencias que puedes capturar
- Archivos y manifest con iconos 192x192 y 512x512.
- Pantalla principal y aviso de pre-permiso.
- Permiso nativo del navegador.
- Vista de cámara frontal/trasera y botón Apagar.
- Icono en pantalla de inicio y app abierta sin barra de navegador.

## Consideraciones
- La cámara requiere HTTPS o localhost; abrir `index.html` directamente como `file://` no es la prueba correcta.
- Algunos equipos tienen una sola cámara, así que Cambiar cámara podría seguir usando el mismo lente.
- Una PWA puede mostrar su interfaz sin conexión gracias al service worker, pero eso no garantiza que el permiso de cámara funcione igual en todos los navegadores desconectados.
- Si editas código y no ves cambios, cambia CACHE_NAME a `mi-camara-pwa-v2` y vuelve a cargar.
