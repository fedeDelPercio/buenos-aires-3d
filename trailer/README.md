# Tráiler de BAGAME

[Ver el tráiler](https://buenos-aires-3d-dun.vercel.app/trailer) · [MP4](https://buenos-aires-3d-dun.vercel.app/BAGAME.mp4)

La película dura 42 segundos, en 1920 × 1080 a 24 cuadros por segundo con sonido estéreo. El archivo `BAGAME.mp4` y la portada están listos para publicar. El juego carga el video únicamente si abrís el tráiler y le das play. La versión sin conexión funciona por separado.

## Volver a grabar

Desde la raíz del proyecto, con las dependencias de Node instaladas, Chrome y FFmpeg en el PATH, ejecutá en orden

```sh
node trailer/capturar.mjs --prueba
node trailer/capturar.mjs
node trailer/banda.mjs
node trailer/editar.mjs
npm run build:web
node trailer/verificar.mjs
```

- `plan.mjs` define los cortes. La prueba genera `backups/rodaje/prueba.jpg` con tres vistas de cada plano. Para repetir una toma usá, por ejemplo, `node trailer/capturar.mjs volante lluvia`.
- `capturar.mjs` usa el motor local, sin interfaz, con cámara y reloj controlados para el rodaje. En los planos de conducción se despeja el carril frente a la cámara. Estas modificaciones solo se aplican al servidor temporal de grabación.
- `banda.mjs` sintetiza la música y los efectos. Usa la grabación de Julio y el aviso de la estación Uruguay incluidos en el juego. Se acortó una pausa de la entrevista sin alterar la velocidad de las voces.
- `editar.mjs` monta los 1.008 cuadros y suma la marca, el móvil de TV, los subtítulos y la placa final. Con `--master` genera una copia de mayor tasa de bits, excluida del repositorio.
- `verificar.mjs` comprueba la reproducción y el acceso al juego en la versión web compilada. Podés pasarle como argumento la URL de la publicación sin la barra final.
