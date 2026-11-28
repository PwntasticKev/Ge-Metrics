import { Resvg } from '@resvg/resvg-js'
import { writeFileSync } from 'node:fs'
// Regenerate: npm i @resvg/resvg-js && node icon.mjs ../images (then flatten icon.png to RGB).
const OUT = process.argv[2]
const BLUE='#3355FF', GOLD='#F5C542', GOLD_D='#D9A21B', WHITE='#FFFFFF'
// Glyph drawn in a 1024 box, centered. sepColor = halo behind the arrow so it separates from the coin.
const glyph = ({ coin=GOLD, rim=GOLD_D, ring=GOLD_D, arrow=WHITE, sep=BLUE } = {}) => `
  <circle cx="500" cy="548" r="290" fill="${rim}"/>
  <circle cx="500" cy="524" r="272" fill="${coin}"/>
  <circle cx="500" cy="524" r="178" fill="none" stroke="${ring}" stroke-width="30"/>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    ${sep ? `<path d="M236 712 L424 524 L560 620 L800 372" stroke="${sep}" stroke-width="140"/><path d="M640 342 L830 342 L830 532" stroke="${sep}" stroke-width="140"/>` : ''}
    <path d="M236 712 L424 524 L560 620 L800 372" stroke="${arrow}" stroke-width="84"/>
    <path d="M640 342 L830 342 L830 532" stroke="${arrow}" stroke-width="84"/>
  </g>`
const svg = (inner, { scale=1, bg=null, radius=0 } = {}) => {
  const t = (1 - scale) * 512
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  ${bg ? `<rect width="1024" height="1024" rx="${radius}" fill="${bg}"/>` : ''}
  <g transform="translate(${t} ${t}) scale(${scale})">${inner}</g></svg>`
}
const png = (s, w) => new Resvg(s, { fitTo: { mode: 'width', value: w } }).render().asPng()
const out = (name, s, w) => writeFileSync(`${OUT}/${name}`, png(s, w))

out('icon.png', svg(glyph(), { scale: 0.86, bg: BLUE }), 1024)
// iOS dark: transparent background, iOS draws the dark plate.
out('ios-dark.png', svg(glyph({ sep: '#202020', arrow: '#A9B8FF' }), { scale: 0.86 }), 1024)
// iOS tinted: grayscale glyph, iOS applies the tint.
out('ios-tinted.png', svg(glyph({ coin: '#E6E6E6', rim: '#9A9A9A', ring: '#9A9A9A', arrow: '#FFFFFF', sep: '#000000' }), { scale: 0.86, bg: '#000000' }), 1024)
// Android adaptive: glyph inside the 66% safe zone.
out('android-icon-foreground.png', svg(glyph(), { scale: 0.66 }), 512)
out('android-icon-background.png', svg('', { bg: BLUE }), 512)
out('android-icon-monochrome.png', svg(glyph({ coin: WHITE, rim: WHITE, ring: '#000000', arrow: '#000000', sep: null }).replace('stroke="#000000" stroke-width="30"', 'stroke="#000000" stroke-width="30" opacity="0"'), { scale: 0.6 }), 432)
out('splash-icon.png', svg(glyph(), { scale: 0.86, bg: BLUE, radius: 230 }), 512)
out('favicon.png', svg(glyph(), { scale: 0.92, bg: BLUE, radius: 200 }), 48)
