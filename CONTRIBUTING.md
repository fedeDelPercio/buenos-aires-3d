# Cómo colaborar

Usá Git y Node.js 24 con npm. En Windows, si PowerShell bloquea `npm.ps1`, usá `npm.cmd` en lugar de `npm`. En GitHub, hacé un fork si tenés esa opción y usá su URL para clonar. Si tenés acceso de escritura, podés trabajar en una rama del repositorio compartido.

## Preparar el juego

Aceptá la invitación al repositorio privado en GitHub. Para trabajar en tu propio fork, cambiá la URL del primer comando por la de tu copia.

```sh
git clone https://github.com/fedeDelPercio/buenos-aires-3d.git argentina-3d
cd argentina-3d
git switch -c codex/mi-mejora
npm ci
npm ci --prefix online
```

Para el paseo individual, ejecutá `npm run dev` y abrí la dirección que muestra Vite. Los cambios del cliente en `src/` se reflejan al guardar. Los recursos y el mapa procesado ya están en `public/`.

Para probar salas, ejecutá estos comandos desde la raíz.

```sh
npm run build:web
npm run play
```

Abrí [el servidor local](http://127.0.0.1:5277/), presioná **N**, creá una sala y abrí la invitación en una ventana de incógnito del mismo equipo. Después de cambiar el código, detené el servidor con **Ctrl+C** y repetí los dos comandos. Este flujo funciona sin cuenta de Vercel.

## Enviar una propuesta

1. Probá el cambio en el modo que afecta. Para la prueba general, ejecutá `npm run build` y después `npm test`. La primera orden genera `Buenos Aires.html` y la segunda necesita Google Chrome instalado.
2. Revisá `git status --short` y `git diff`. Agregá solo los archivos que cambiaste para esta propuesta. Por ejemplo, si editaste el mapa en `src/ui.js`, usá lo siguiente.

```sh
git add src/ui.js
git diff --cached
git commit -m "Mejora las etiquetas del mapa"
git push -u origin HEAD
```

3. En GitHub, elegí **Compare & pull request** hacia la rama principal del repositorio original. Explicá cómo probar el cambio y adjuntá las capturas al PR. Si agregaste recursos, incluí su procedencia y condiciones de uso.

El PR queda para revisión. La publicación del juego es un paso manual separado. No hace falta compartir credenciales ni subir compilaciones.
