import sharp from 'sharp'

const directory = 'public/remake'
const width = 1021
const height = 584
const gap = 6
const paper = '#f8f5eb'
const frames = [
  ['saffron_t03', 'Saffron Reach · Daylight'],
  ['saffron_t21', 'Saffron Reach · Night'],
  ['tern_t04', 'Tern Inlet · Daylight'],
  ['tern_t10', 'Tern Inlet · Daylight'],
]

const tiles = await Promise.all(frames.map(async ([file, label], i) => {
  const type = await sharp({text: {text: label, font: 'sans-serif bold 36', rgba: true}})
    .png().toBuffer({resolveWithObject: true})
  const badge = await sharp({
    create: {width: type.info.width + 32, height: type.info.height + 24, channels: 3, background: paper},
  }).composite([{input: type.data, left: 16, top: 12}]).png().toBuffer()
  const tile = await sharp(directory + '/refs/' + file + '.jpg').resize(width, height)
    .composite([{input: badge, left: 18, top: 18}]).png().toBuffer()
  return {input: tile, left: (i % 2) * (width + gap), top: Math.floor(i / 2) * (height + gap)}
}))

const png = directory + '/reference-grid.png'
await sharp({create: {width: 2 * width + gap, height: 2 * height + gap, channels: 3, background: paper}})
  .composite(tiles).removeAlpha().png().toFile(png)
await sharp(png).resize(1400).webp({quality: 84}).toFile(directory + '/reference-grid.webp')
