import { T } from './engine.js'

// Prop de utilería. Dos billetes ilustrados y ligeramente curvados.
export function efectivo() {
  const group = new T.Group()
  const geo = new T.PlaneGeometry(0.147, 0.067, 28, 8)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    pos.setZ(i, 0.0061 * Math.cos(45 * x + 0.7) + 0.002 * Math.sin(x * 111 + y * 30))
  }
  geo.computeVertexNormals()
  for (let j = 0; j < 2; j++) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 232
    const c = canvas.getContext('2d')
    const paper = c.createLinearGradient(0, 0, 490, 184)
    paper.addColorStop(0, j ? '#8fc6d3' : '#c791b0')
    paper.addColorStop(0.54, '#f8edd0')
    paper.addColorStop(1, j ? '#74b5a5' : '#9b94ab')
    c.fillStyle = paper
    c.fillRect(0, 0, 512, 232)
    c.strokeStyle = j ? '#055c7355' : '#62276155'
    for (let l = 0; l < 74; l++) {
      c.beginPath()
      for (let x = 0; x < 512; x += 3)
        c.lineTo(x, 3.6 * l + 21 * Math.sin(x * 0.067 + l * 0.085) + 18 * Math.cos(x * 0.024 - l * 0.08))
      c.stroke()
    }
    c.strokeRect(9, 9, 494, 214)
    c.save()
    c.translate(375, 111)
    for (let l = 0; l < 48; l++) {
      c.rotate(Math.PI / 24)
      c.beginPath()
      c.ellipse(42, 0, 62, 19, 0, 0, Math.PI * 2)
      c.stroke()
    }
    c.restore()
    c.fillStyle = j ? '#204d60' : '#633856'
    c.font = 'bold 18px serif'
    c.fillText('BUENOS AIRES', 33, 36)
    c.font = 'bold 69px serif'
    c.fillText(j ? '1000' : '500', 30, 107)
    c.font = 'bold 17px serif'
    c.fillText('P E S O S', 37, 132)
    c.font = 'bold 34px serif'
    c.fillText(j ? '1000' : '500', 420, 211)
    c.beginPath()
    c.moveTo(247, 207)
    c.lineTo(253, 43)
    c.lineTo(261, 22)
    c.lineTo(269, 43)
    c.lineTo(275, 207)
    c.fill()
    for (let i = 0; i < 21; i++) c.fillRect(i * 19 + 10, 205 - (i % 6) * 6, 16, 11 + (i % 6) * 6)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const m = new T.Mesh(geo, new T.MeshLambertMaterial({ map, side: T.DoubleSide }))
    m.position.set(-0.01 * j, 0.006 * j, 0.003 * j)
    m.rotation.z = 0.12 - j * 0.29
    group.add(m)
  }
  group.visible = false
  return group
}
