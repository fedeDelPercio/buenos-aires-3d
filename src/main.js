import('./game.js')
  .then((m) => m.start())
  .catch((e) => {
    console.error(e)
    const loading = document.querySelector('#loading')
    if (loading)
      loading.textContent = /webgl/i.test(e.message)
        ? 'No se pudo iniciar WebGL. Abrí la demo en Chrome o Edge con aceleración gráfica.'
        : 'No se pudo cargar la ciudad. Revisá la conexión y volvé a cargar la página.'
  })
