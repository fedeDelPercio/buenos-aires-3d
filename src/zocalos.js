import { batch, canvasTex, rect, textures } from './engine.js'

// One shared atlas for the smaller street returns, interior courtyards and
// service entrances. Sample the same plaster, glass and halls as the block.
export function buildSkins() {
  textures.zocalo = canvasTex(1536, 768, (ctx) => {
    const paint = (c, x, y, w, h) => {
      ctx.fillStyle = c
      ctx.fillRect(x, y, w, h)
    }
    function fade(x, y, w, h, top, bottom) {
      const g = ctx.createLinearGradient(0, y, 0, y + h)
      g.addColorStop(0, top)
      g.addColorStop(1, bottom)
      paint(g, x, y, w, h)
    }
    function crop(tex, sx, sy, sw, sh, x, y, w, h) {
      const img = textures[tex].image
      ctx.drawImage(img, sx * img.width, sy * img.height, sw * img.width, sh * img.height, x, y, w, h)
    }
    for (let tile = 0; tile < 8; tile++) {
      ctx.save()
      ctx.translate((tile % 4) * 384, Math.floor(tile / 4) * 384)
      crop('plaster', 0.08 * tile, 0.065 * tile, 0.44, 0.44, 0, 0, 384, 384)
      paint('#d6c5ac60', 0, 0, 384, 384)
      for (let y = 24; y < 333; y += 44) {
        paint('#382d2244', 0, y, 384, 1.4)
        paint('#ffffff60', 0, y + 1.4, 384, 1.3)
        for (let x = (y - 24) % 88 ? 0 : 64; x < 384; x += 128) paint('#372d232e', x, y + 2, 1.3, 42)
      }
      paint('#171918ab', 0, 332, 384, 52)
      paint('#efddc3a8', 0, 333, 384, 3)
      for (let x = 0; x < 384; x += 96) paint('#17171899', x, 335, 2, 49)
      if (tile === 1) {
        // Ventilated masonry.
        for (let x of [41, 215]) {
          paint('#363533', x, 77, 128, 74)
          for (let y = 80; y < 149; y += 7) fade(x + 3, y, 122, 7, '#99948c', '#202120')
          paint('#d1c6b6', x - 5, 151, 138, 4)
        }
      } else if (tile >= 2) {
        const shutter = tile === 2 || tile === 3,
          hall = tile === 4 || tile === 5,
          x = shutter ? 31 : hall ? 81 : 57,
          y = shutter ? 86 : 68,
          w = 384 - 2 * x,
          bottom = hall || shutter ? 375 : 273
        paint('#00000062', x - 9, y - 8, w + 18, bottom - y + 12)
        paint('#222322', x, y, w, bottom - y)
        if (shutter) {
          for (let j = y + 9; j < bottom - 6; j += 8)
            fade(x + 8, j, w - 16, 8, tile === 2 ? '#626563' : '#bcbab2', tile === 2 ? '#272828' : '#726e68')
          paint('#1b1b1b', 176, 346, 32, 6)
        } else if (hall) {
          crop(
            'vidrieras',
            tile === 4 ? 0.129 : 0.044,
            tile === 4 ? 0.753 : 0.52,
            tile === 4 ? 0.25 : 0.28,
            0.214,
            x + 7,
            y + 8,
            w - 14,
            bottom - y - 12,
          )
          paint('#1c253255', x, y, w, bottom - y)
          for (const i of [x + 35, 189, 343 - x]) {
            paint('#191b1c', i, y, 6, bottom - y)
            paint('#aba593', i, y + 4, 1, bottom - y - 8)
          }
          paint('#282a2b', x, 136, w, 7)
          paint('#5c5651', x, 354, w, 16)
          paint('#423c37', 322, 223, 23, 39)
          for (let k = 226; k < 258; k += 6) paint('#bfb8a7', 326, k, 14, 3)
        } else {
          crop(
            'frentes',
            tile === 6 ? 0.534 : 0.39,
            tile === 6 ? 0.56 : 0.538,
            tile === 6 ? 0.124 : 0.075,
            0.106,
            x + 7,
            y + 7,
            w - 14,
            bottom - y - 12,
          )
          for (let i = x + 14; i < 384 - x; i += 16) {
            paint('#191a1d', i, y, 3, bottom - y)
            paint('#96978e', i, y + 5, 1, bottom - y - 7)
          }
          for (let j of [104, 233]) paint('#282826', x, j, w, 4)
        }
        fade(x, y, w, 56, '#000000b5', '#00000000')
        paint('#ccc1b2', x - 13, bottom, w + 26, 5)
        fade(x - 13, bottom + 5, w + 26, 11, '#16141780', '#16141700')
      }
      fade(0, 0, 384, 67, '#231f1bc4', '#231f1b00')
      fade(0, 309, 384, 75, '#16161600', '#16161695')
      paint('#665f57', 0, 0, 384, 10)
      paint('#cec6b8', 0, 9, 384, 4)
      ctx.restore()
    }
  })
}

// tile 0 is also cropped onto narrow strips so a 40 cm pier never contains
// an entire doorway. Keep detail within the existing near-field batches.
export function plinth(x, z, X, Z, w, ht, seed, partial = false) {
  const a = (x + X) / 2,
    b = (z + Z) / 2
  if (
    Math.min(x, X) < -397.63 &&
    Math.max(x, X) > -406.38 &&
    Math.min(z, Z) < 31.6 &&
    Math.max(z, Z) > 12.54
  ) {
    // Preserve the per-fragment cutaway for Güerrín's interior.
    batch('solid', a, b).wall(x, z, X, Z, 0, ht, 0x927e6b)
    return
  }
  const count = Math.max(1, Math.round(w / 4.1)),
    span = w / count,
    dx = (X - x) / w,
    dz = (Z - z) / w,
    r = -Math.atan2(dz, dx),
    skin = batch('zocalo', a, b, 225),
    color = [0xeddcca, 0xbfb9b4, 0xd5d2c8, 0xc9c2ba, 0xecd7c4][seed % 5]
  const edge = w > 1.5 ? batch('detail', a, b, 156) : null
  if (edge) edge.box(a, ht - 0.06, b, w, 0.12, 0.29, 0x989086, r)
  const portal = w > 5.5 || Math.round(a + b + seed) % 4 === 0
  // Survey splinters can stop a few centimetres short of the adjacent wall.
  // Fold the veneer around each end, leaving a reveal to avoid z-fighting.
  if (partial) {
    const end = rect(0.119, 0.504, 0.012, 0.492)
    for (const [px, pz, bias] of [[x, z, -0.034], [X, Z, 0.034]]) {
      skin.panel(px + dx * bias, ht / 2, pz + dz * bias, 0.21, ht, r + Math.PI / 2, color, 0, end)
    }
  }
  const lip = partial ? 0.035 : 0
  for (let i = 0; i < count; i++) {
    const tile =
      span < 2.05 || ht < 2.5
        ? 0
        : partial
          ? (seed + i) % 2
          : portal && i === seed % count && ht >= 3.1 && span > 2.55
            ? 4 + (seed % 2)
            : ht < 3.1
              ? [0, 1, 2, 3, 1][(seed + i) % 5]
              : [6, 7, 0, 1, 6, 3, 7][(seed + i) % 7]
    const left = i === 0 ? lip : 0,
      right = i === count - 1 ? lip : 0,
      u = (i + 0.5) * span + (right - left) / 2,
      cx = x + dx * u,
      cz = z + dz * u,
      width = tile ? 0.246 : Math.min(0.246, 0.0625 * span)
    skin.panel(
      cx,
      ht / 2,
      cz,
      span + left + right,
      ht,
      r + Math.PI,
      color,
      0,
      rect((tile % 4) * 0.25 + 0.125 - width / 2, tile > 3 ? 0.004 : 0.504, width, 0.492),
    )
    if (partial || !edge) continue
    if (tile >= 4) {
      const hall = tile < 6
      edge.box(
        cx,
        ht * (hall ? 0.023 : 0.282),
        cz,
        span * (hall ? 0.65 : 0.77),
        0.096,
        hall ? 0.36 : 0.26,
        0x9f9990,
        r,
      )
      if (hall)
        for (const offset of [-0.09, 0.09])
          edge.box(
            cx + dx * offset + dz * 0.06,
            1.14,
            cz + dz * offset - dx * 0.06,
            0.036,
            0.61,
            0.07,
            0xb8a586,
            r,
          )
    }
  }
}
