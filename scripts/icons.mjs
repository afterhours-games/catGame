import { PNG } from 'pngjs'
import { writeFileSync } from 'node:fs'
for (const n of [192, 512]) {
  const png = new PNG({ width: n, height: n })
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = Math.abs(x / n - 0.5),
        b = y / n
      const ellipse = (u, v, w, h) => ((a - u) / w) ** 2 + ((b - v) / h) ** 2 < 1
      const ear = b > 0.14 + Math.abs(a - 0.29) * 1.8 && a < 0.31 + b * 0.06 && b < 0.5
      let color = 0x23204e
      if (ear || ellipse(0, 0.542, 0.375, 0.302)) color = 0xffb63f
      if (ellipse(0, 0.66, 0.245, 0.184)) color = 0xfff6d9
      if (ellipse(0.145, 0.52, 0.043, 0.06) || ellipse(0, 0.626, 0.034, 0.021)) color = 0x392240
      if (ellipse(0.15, 0.498, 0.012, 0.014)) color = 0xffffff
      png.data.writeUInt32BE(color * 256 + 255, (y * n + x) * 4)
    }
  writeFileSync('public/icon-' + n + '.png', PNG.sync.write(png))
}
