import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { COLOR_BREWER, ColorScale, color, svg } from '@kalisio/common-graphics'

const UPDATE_FIXTURES = process.env.UPDATE_FIXTURES === 'true'
const SVG_FIXTURES = [
  { name: 'spectral-default-horizontal' },
  { name: 'blues-sequential-vertical-reversed', scale: { colors: 'Blues' }, render: { width: 20, height: 160, orientation: 'vertical', reverse: true, samples: 16 } },
  { name: 'rdbu-diverging-horizontal-reversed', scale: { colors: 'RdBu', mode: 'lab' }, render: { reverse: true, samples: 24 } },
  { name: 'custom-nonuniform-negative-domain-vertical', scale: { colors: ['blue', 'white', 'red'], domain: [-20, 0, 40], mode: 'lab' }, render: { orientation: 'vertical', width: 32, height: 180, samples: 8 } },
  { name: 'black-white-two-samples', scale: { colors: ['black', 'white'] }, render: { samples: 2 } },
  { name: 'single-color-translucent', scale: { colors: ['#ff880080'] }, render: { width: 100, height: 15, samples: 3 } },
  { name: 'custom-transparent-oklab', scale: { colors: ['#0033ff00', '#00998880', '#ff7700'], mode: 'oklab' }, render: { samples: 20 } },
  { name: 'uniform-four-classes-horizontal', scale: { colors: ['green', 'yellow', 'orange', 'red'], domain: [0, 100], classes: 4 } },
  { name: 'spectral-nonuniform-classes-horizontal-reversed', scale: { classes: [0, 10, 25, 50, 75, 100] }, render: { width: 240, height: 24, reverse: true } },
  { name: 'two-classes-vertical', scale: { colors: ['navy', 'gold'], classes: [0, 1, 4] }, render: { orientation: 'vertical', width: 18, height: 100 } },
  { name: 'single-class-vertical-reversed', scale: { colors: ['black', 'white'], classes: 1 }, render: { orientation: 'vertical', reverse: true, width: 22, height: 100 } },
  { name: 'transparent-negative-domain-classes-vertical-reversed', scale: { colors: ['#0000ff00', '#00ff0080', 'red'], classes: [-30, -10, 0, 10] }, render: { orientation: 'vertical', reverse: true, width: 28, height: 160 } },
  { name: 'legend-label-only', render: { label: { text: 'Temperature (°C)', size: 14, color: 'navy', align: 'center' }, samples: 16 } },
  { name: 'legend-continuous-horizontal-reversed-ticks', scale: { colors: ['blue', 'white', 'red'], domain: [-20, 0, 40] }, render: { reverse: true, ticks: {}, samples: 16 } },
  { name: 'legend-discrete-horizontal', scale: { colors: ['green', 'yellow', 'red'], classes: [0, 15, 50, 100] }, render: { width: 300, label: { text: 'PM₂.₅ < 100 µg/m³', align: 'right' }, ticks: {} } },
  { name: 'legend-continuous-vertical', scale: { colors: 'Blues', domain: [0, 100] }, render: { width: 24, height: 150, orientation: 'vertical', label: { text: 'Rainfall (mm)' }, ticks: { values: [0, 25, 50, 75, 100] }, samples: 16 } },
  { name: 'legend-discrete-uniform-horizontal', scale: { colors: ['green', 'yellow', 'red'], classes: [0, 10, 40, 100] }, render: { width: 300, distribution: 'uniform', label: { text: 'Equal-width classes' }, ticks: { values: [0, 5, 10, 25, 40, 70, 100] } } },
  { name: 'legend-discrete-uniform-vertical-reversed', scale: { colors: ['navy', 'teal', 'gold'], classes: [-10, 0, 30, 50] }, render: { width: 25, height: 150, orientation: 'vertical', reverse: true, distribution: 'uniform', ticks: {} } },
  {
    name: 'legend-discrete-vertical-reversed',
    scale: { colors: ['navy', 'teal', 'gold'], classes: [-10, 0, 30, 50] },
    render: {
      width: 25,
      height: 140,
      orientation: 'vertical',
      reverse: true,
      gutter: 6,
      label: { text: 'Load & capacity', color: '#222', align: 'center' },
      ticks: { size: 11, color: '#444', format: value => value === 0 ? '' : `${value.toFixed(1)} MW` }
    }
  }
]

function svgAttributes (markup, name) {
  const tags = markup.matchAll(new RegExp(`<${name}(?:\\s[^>]*)?>`, 'g'))
  return Array.from(tags, ([tag]) => Object.fromEntries(
    Array.from(tag.matchAll(/([\w:-]+)="([^"]*)"/g), ([, key, value]) => [key, value])
  ))
}

describe('ColorScale', () => {
  describe('toSVG', () => {
    it('renders the default SVG and references a unique gradient on every call', () => {
      const scale = new ColorScale()
      const markup = scale.toSVG()
      expect(markup).toMatch(/^<svg [^>]+><defs><linearGradient [^>]+>.*<\/linearGradient><\/defs><rect [^>]+\/><\/svg>$/)
      expect(svgAttributes(markup, 'svg')).toEqual([{ width: '200', height: '20', viewBox: '0 0 200 20', xmlns: 'http://www.w3.org/2000/svg' }])
      const [gradient] = svgAttributes(markup, 'linearGradient')
      expect(gradient).toMatchObject({ x1: '0', y1: '0', x2: '1', y2: '0' })
      expect(svgAttributes(markup, 'rect')).toEqual([{ width: '200', height: '20', fill: `url(#${gradient.id})` }])
      const stops = svgAttributes(markup, 'stop')
      expect(stops).toHaveLength(256)
      expect(stops[0]).toEqual({ offset: '0', 'stop-color': scale.get(0) })
      expect(stops.at(-1)).toEqual({ offset: '1', 'stop-color': scale.get(1) })
      const ids = [markup, scale.toSVG(), new ColorScale().toSVG()].map(value => svgAttributes(value, 'linearGradient')[0].id)
      expect(ids.every(id => /^color-scale-[a-f\d]{32}$/.test(id))).toBe(true)
      expect(new Set(ids).size).toBe(3)
    })
    it('uses explicit IDs and matches the selected interpolation and sampling resolution', () => {
      const scale = new ColorScale({ colors: ['blue', 'red'], domain: [-20, 40], mode: 'lab' })
      const options = { id: 'my.gradient-1', width: 73.5, height: 14, samples: 4 }
      const markup = scale.toSVG(options)
      expect(scale.toSVG(options)).toBe(markup)
      expect(new ColorScale({ colors: ['blue', 'red'], domain: [-20, 40], mode: 'lab' }).toSVG(options)).toBe(markup)
      expect(svgAttributes(markup, 'linearGradient')[0].id).toBe(options.id)
      expect(svgAttributes(markup, 'rect')[0].fill).toBe('url(#my.gradient-1)')
      expect(svgAttributes(markup, 'svg')[0].viewBox).toBe('0 0 73.5 14')
      expect(svgAttributes(markup, 'stop')).toEqual([-20, 0, 20, 40].map((value, index) => ({
        offset: String(index / 3),
        'stop-color': scale.get(value)
      })))
    })
    it('retains explicit non-uniform stops between uniform samples', () => {
      const scale = new ColorScale({ colors: ['blue', 'white', 'red'], domain: [-20, 0, 40] })
      const markup = scale.toSVG({ width: 120, samples: 3, id: 'nonuniform', ticks: { values: [-20, 0, 10, 40] } })
      const stops = svgAttributes(markup, 'stop')
      expect(stops).toEqual([
        { offset: '0', 'stop-color': '#0000ff' },
        { offset: String(1 / 3), 'stop-color': '#ffffff' },
        { offset: '0.5', 'stop-color': scale.get(10) },
        { offset: '1', 'stop-color': '#ff0000' }
      ])
      expect(svgAttributes(markup, 'line').map(mark => Number(mark.x1) / 120)).toEqual(stops.map(stop => Number(stop.offset)))
    })
    it.each([
      ['horizontal', false, { x1: '0', y1: '0', x2: '1', y2: '0' }],
      ['horizontal', true, { x1: '1', y1: '0', x2: '0', y2: '0' }],
      ['vertical', false, { x1: '0', y1: '1', x2: '0', y2: '0' }],
      ['vertical', true, { x1: '0', y1: '0', x2: '0', y2: '1' }]
    ])('points a %s gradient in the expected direction with reverse=%s', (orientation, reverse, vector) => {
      const scale = new ColorScale({ colors: ['black', 'white'] })
      const markup = scale.toSVG({ width: 15, height: 50, orientation, reverse, samples: 2, id: 'direction' })
      expect(svgAttributes(markup, 'linearGradient')[0]).toEqual({ id: 'direction', ...vector })
      expect(svgAttributes(markup, 'rect')[0]).toMatchObject({ width: '15', height: '50' })
      expect(svgAttributes(markup, 'stop').map(stop => stop['stop-color'])).toEqual(scale.getColors())
    })
    it('preserves exact alpha bytes in gradient stops and handles a constant scale', () => {
      const scale = new ColorScale({ colors: ['#aabbcc00', '#11223380', '#ff0000'], domain: [0, 1, 2] })
      expect(svgAttributes(scale.toSVG({ samples: 3 }), 'stop')).toEqual([
        { offset: '0', 'stop-color': '#aabbcc', 'stop-opacity': '0' },
        { offset: '0.5', 'stop-color': '#112233', 'stop-opacity': String(128 / 255) },
        { offset: '1', 'stop-color': '#ff0000' }
      ])
      const constant = new ColorScale({ colors: ['#abcdef01'] })
      expect(svgAttributes(constant.toSVG({ samples: 2 }), 'stop')).toEqual(['0', '1'].map(offset => ({
        offset, 'stop-color': '#abcdef', 'stop-opacity': String(1 / 255)
      })))
    })
    it.each([
      ['horizontal', false, [0, 25]],
      ['horizontal', true, [75, 0]],
      ['vertical', false, [75, 0]],
      ['vertical', true, [0, 25]]
    ])('draws proportional %s intervals with reverse=%s', (orientation, reverse, starts) => {
      const scale = new ColorScale({ colors: ['#ff000080', 'blue'], classes: [-20, 0, 60] })
      const vertical = orientation === 'vertical'
      const markup = scale.toSVG({ orientation, reverse, width: vertical ? 20 : 100, height: vertical ? 100 : 20 })
      const rects = svgAttributes(markup, 'rect')
      expect(markup).not.toContain('linearGradient')
      expect(svgAttributes(markup, 'svg')[0]['shape-rendering']).toBe('crispEdges')
      expect(rects).toEqual(scale.getIntervals().map(({ min }, index) => ({
        x: String(vertical ? 0 : starts[index]),
        y: String(vertical ? starts[index] : 0),
        width: String(vertical ? 20 : [25, 75][index]),
        height: String(vertical ? [25, 75][index] : 20),
        fill: scale.get(min).slice(0, 7),
        ...(index === 0 ? { 'fill-opacity': String(128 / 255) } : {})
      })))
    })
    it('covers the whole domain with adjacent class edges at fractional dimensions', () => {
      const scale = new ColorScale({ colors: ['black', 'white'], classes: [0, 17, 61, 100] })
      const width = 87.6
      const rects = svgAttributes(scale.toSVG({ width }), 'rect')
      expect(rects).toHaveLength(3)
      expect(Number(rects[0].x)).toBe(0)
      for (let index = 0; index < rects.length; index++) {
        expect(Number(rects[index].x) + Number(rects[index].width))
          .toBeCloseTo(index === rects.length - 1 ? width : Number(rects[index + 1].x), 12)
      }
    })
    it.each([
      ['horizontal', false, false],
      ['horizontal', true, true],
      ['vertical', false, true],
      ['vertical', true, false]
    ])('shares class positions with explicit ticks in %s orientation with reverse=%s', (orientation, reverse, flipped) => {
      const scale = new ColorScale({ colors: ['red', 'blue'], classes: [-20, 0, 60] })
      const vertical = orientation === 'vertical'
      const render = { orientation, reverse, width: vertical ? 20 : 100, height: vertical ? 100 : 20 }
      const values = [-20, -10, 0, 30, 60]
      for (const [distribution, positions] of [
        ['proportional', [0, 12.5, 25, 62.5, 100]],
        ['uniform', [0, 25, 50, 75, 100]]
      ]) {
        const markup = scale.toSVG({ ...render, distribution, ticks: { values } })
        const expected = positions.map(position => flipped ? 100 - position : position)
        const marks = svgAttributes(markup, 'line')
        expect(marks.map(mark => Number(vertical ? mark.y1 : mark.x1))).toEqual(expected)
        const rects = svgAttributes(markup, 'rect')
        const boundaries = [expected[0], expected[2], expected[4]]
        expect(rects.map(rect => Number(vertical ? rect.y : rect.x))).toEqual([
          Math.min(boundaries[0], boundaries[1]), Math.min(boundaries[1], boundaries[2])
        ])
        expect(rects.map(rect => Number(vertical ? rect.height : rect.width))).toEqual([
          Math.abs(boundaries[1] - boundaries[0]), Math.abs(boundaries[2] - boundaries[1])
        ])
        expect(rects.map(rect => rect.fill)).toEqual(['#ff0000', '#0000ff'])
      }
      expect(scale.getClasses()).toEqual([-20, 0, 60])
      expect(scale.get(-10)).toBe('#ff0000')
      expect(scale.get(30)).toBe('#0000ff')
    })
    it('defaults to proportional for classes and leaves continuous output unchanged', () => {
      const discrete = new ColorScale({ classes: [0, 1, 10] })
      expect(discrete.toSVG()).toBe(discrete.toSVG({ distribution: 'proportional' }))
      const continuous = new ColorScale({ colors: ['blue', 'white', 'red'], domain: [-20, 0, 40] })
      const options = { id: 'plain-bar', samples: 3, ticks: {} }
      expect(continuous.toSVG({ ...options, distribution: 'uniform' })).toBe(continuous.toSVG(options))
    })
    it('draws a single class across the full output using the class color', () => {
      const scale = new ColorScale({ colors: ['black', 'white'], classes: 1 })
      expect(svgAttributes(scale.toSVG({ orientation: 'vertical', width: 12, height: 32, reverse: true }), 'rect'))
        .toEqual([{ x: '0', y: '0', width: '12', height: '32', fill: '#808080' }])
    })
    it('keeps scale and options intact and works with svg.toDataURL()', () => {
      const scale = new ColorScale({ colors: ['blue', 'white', 'red'], domain: [-20, 0, 40], clamp: false })
      const options = Object.freeze({ reverse: true, orientation: 'vertical', id: 'reversed', samples: 7 })
      const originalColors = scale.getColors()
      const originalDomain = scale.getDomain()
      const markup = scale.toSVG(options)
      expect(scale.getColors()).toEqual(originalColors)
      expect(scale.getDomain()).toEqual(originalDomain)
      expect(scale.get(-20)).toBe('#0000ff')
      expect(svgAttributes(markup, 'linearGradient')[0]).toMatchObject({ id: 'reversed', y1: '0', y2: '1' })
      expect(decodeURIComponent(svg.toDataURL(markup).slice('data:image/svg+xml,'.length))).toBe(markup)
    })
    it.each([
      ['left', '0', 'start'],
      ['center', '50', 'middle'],
      ['right', '100', 'end']
    ])('aligns a label to the %s of the bar', (align, x, anchor) => {
      const scale = new ColorScale()
      const markup = scale.toSVG({
        width: 100,
        height: 20,
        gutter: 6,
        samples: 2,
        label: { text: 'A & B < "C"', size: 14, color: 'navy', align }
      })
      expect(svgAttributes(markup, 'rect')[0]).toMatchObject({ width: '100', height: '20' })
      expect(svgAttributes(markup, 'line')).toEqual([])
      expect(svgAttributes(markup, 'text')).toEqual([{
        x, y: '-9.5', fill: 'navy', 'font-size': '14', 'font-family': 'sans-serif', 'text-anchor': anchor
      }])
      expect(markup).toContain('>A &amp; B &lt; &quot;C&quot;</text>')
      expect(Number(svgAttributes(markup, 'svg')[0].height)).toBeGreaterThan(20)
    })
    it.each([[false, [0, 40, 120]], [true, [120, 80, 0]]])('positions automatic continuous ticks with reverse=%s', (reverse, positions) => {
      const scale = new ColorScale({ colors: ['blue', 'white', 'red'], domain: [-20, 0, 40] })
      const markup = scale.toSVG({ width: 120, reverse, ticks: {}, samples: 3 })
      const marks = svgAttributes(markup, 'line')
      expect(marks).toHaveLength(positions.length)
      marks.forEach((mark, index) => expect(Number(mark.x1)).toBeCloseTo(positions[index], 12))
      expect(marks.every(mark => mark.x1 === mark.x2 && mark.y1 === '20' && mark.y2 === '24' && mark.stroke === 'currentColor')).toBe(true)
      expect([...markup.matchAll(/<text[^>]+>(.*?)<\/text>/g)].map(([, text]) => text)).toEqual(['-20', '0', '40'])
      const labels = svgAttributes(markup, 'text')
      expect(labels.every(text => text['font-size'] === '10' && text.fill === 'currentColor')).toBe(true)
      expect(labels.map(text => text['text-anchor'])).toEqual(reverse ? ['end', 'middle', 'start'] : ['start', 'middle', 'end'])
      const [x, y, width, height] = svgAttributes(markup, 'svg')[0].viewBox.split(' ').map(Number)
      expect(x).toBe(-0.5)
      expect(width).toBe(121)
      expect(y).toBe(0)
      expect(height).toBeGreaterThan(24)
    })
    it('keeps endpoint anchors when unusually long labels expand the viewport', () => {
      const scale = new ColorScale({ colors: ['black', 'white'] })
      const markup = scale.toSVG({ width: 40, samples: 2, ticks: { format: value => `Long <label> ${value}` } })
      expect(svgAttributes(markup, 'text').map(text => text['text-anchor'])).toEqual(['start', 'end'])
      expect(markup).toContain('Long &lt;label&gt; 0')
      expect(Number(svgAttributes(markup, 'svg')[0].width)).toBeGreaterThan(41)
      expect(svgAttributes(markup, 'rect')[0].width).toBe('40')
    })
    it.each([[false, [120, 90, 0]], [true, [0, 30, 120]]])('aligns vertical class ticks with reverse=%s', (reverse, positions) => {
      const scale = new ColorScale({ colors: ['black', 'white'], classes: [-10, 0, 30] })
      const markup = scale.toSVG({
        orientation: 'vertical',
        width: 20,
        height: 120,
        reverse,
        label: { text: 'Load' },
        ticks: { size: 8, color: '#444', format: value => value === 0 ? '' : `${value.toFixed(1)} < MW` }
      })
      const marks = svgAttributes(markup, 'line')
      expect(marks.map(mark => Number(mark.y1))).toEqual(positions)
      expect(marks.every(mark => mark.y1 === mark.y2 && mark.x1 === '20' && mark.x2 === '24' && mark.stroke === '#444')).toBe(true)
      expect(svgAttributes(markup, 'rect').map(rect => Number(rect.height))).toEqual([30, 90])
      expect([...markup.matchAll(/<text[^>]+>(.*?)<\/text>/g)].map(([, text]) => text)).toEqual(['-10.0 &lt; MW', '30.0 &lt; MW', 'Load'])
      const [firstTick, lastTick, label] = svgAttributes(markup, 'text')
      expect(firstTick).toMatchObject({ x: '28', 'font-size': '8', fill: '#444', 'text-anchor': 'start' })
      expect(lastTick.fill).toBe('#444')
      expect(label).toMatchObject({ x: '0', 'font-size': '12', fill: 'currentColor', 'text-anchor': 'start' })
      const [x, y, width, height] = svgAttributes(markup, 'svg')[0].viewBox.split(' ').map(Number)
      expect(x).toBe(0)
      expect(y).toBeLessThan(0)
      expect(y + height).toBeGreaterThan(120)
      expect(width).toBeGreaterThan(28)
    })
    it('supports explicit ticks and keeps marks when their labels are hidden', () => {
      const values = Object.freeze([1, 3])
      const options = Object.freeze({ width: 100, samples: 2, ticks: Object.freeze({ values, format: () => '' }) })
      const scale = new ColorScale({ domain: [0, 4], classes: 2 })
      const markup = scale.toSVG(options)
      expect(svgAttributes(markup, 'line').map(mark => mark.x1)).toEqual(['25', '75'])
      expect(svgAttributes(markup, 'text')).toEqual([])
      expect(svgAttributes(markup, 'svg')[0].viewBox).toBe('0 0 100 24')
      expect(scale.getClasses()).toEqual([0, 2, 4])
    })
    it('leaves the bar unchanged for a gutter alone or empty annotations', () => {
      const scale = new ColorScale()
      const options = { samples: 2, id: 'plain-bar' }
      const plain = scale.toSVG(options)
      expect(scale.toSVG({ ...options, gutter: 99 })).toBe(plain)
      expect(scale.toSVG({ ...options, label: { text: '' }, ticks: { values: [] } })).toBe(plain)
    })
    it('rejects ticks outside the rendered domain and non-string formatter results', () => {
      const scale = new ColorScale({ domain: [0, 10] })
      expect(() => scale.toSVG({ ticks: { values: [-1, 5] } })).toThrow('tick values must be within the domain')
      expect(() => scale.toSVG({ ticks: { format: () => null } })).toThrow('tick formatter must return a string')
    })
    it.each([
      null,
      { width: 0 },
      { width: '20' },
      { height: -1 },
      { height: Infinity },
      { orientation: 'diagonal' },
      { distribution: 'equal' },
      { reverse: 1 },
      { samples: 1 },
      { samples: 2.5 },
      { id: 'two words' },
      { id: 'id)' },
      { id: '9scale' },
      { id: null },
      { gutter: -1 },
      { gutter: Infinity },
      { label: null },
      { label: {} },
      { label: { text: 10 } },
      { label: { text: 'Title', size: 0 } },
      { label: { text: 'Title', color: '' } },
      { label: { text: 'Title', align: 'middle' } },
      { ticks: [] },
      { ticks: { values: '0,1' } },
      { ticks: { values: [0, '1'] } },
      { ticks: { values: [0, NaN] } },
      { ticks: { values: Array(1) } },
      { ticks: { size: -1 } },
      { ticks: { color: null } },
      { ticks: { format: 'fixed' } }
    ])('rejects invalid rendering options %j', options => {
      expect(() => new ColorScale().toSVG(options)).toThrow('invalid SVG rendering options')
    })
    it.each(SVG_FIXTURES)('matches the $name fixture', async ({ name, scale, render }) => {
      const markup = new ColorScale(scale).toSVG({ ...render, id: name })
      const directory = new URL('./fixtures/color-scales/', import.meta.url)
      const file = new URL(`${name}.svg`, directory)
      if (UPDATE_FIXTURES) {
        await mkdir(directory, { recursive: true })
        await writeFile(file, `${markup}\n`)
        return
      }
      expect(`${markup}\n`).toBe(await readFile(file, 'utf8'))
    })
  })
  it('defaults to Spectral without options or with an empty options object', () => {
    const explicit = new ColorScale({ colors: 'Spectral' })
    expect(explicit.getColors()).toEqual(COLOR_BREWER.Spectral)
    for (const scale of [new ColorScale(), new ColorScale({})]) {
      expect(scale.getColors()).toEqual(explicit.getColors())
      expect(scale.sample(3)).toEqual(explicit.sample(3))
    }
  })
  it('uses the default colors with a custom domain, classes and mode', () => {
    expect(new ColorScale({ domain: [0, 100] }).get(100)).toBe(COLOR_BREWER.Spectral.at(-1))
    const options = { domain: [0, 100], classes: 4, mode: 'lab' }
    const scale = new ColorScale(options)
    const explicit = new ColorScale({ ...options, colors: 'Spectral' })
    expect(scale.getDomain()).toEqual(options.domain)
    expect(scale.getClasses()).toEqual([0, 25, 50, 75, 100])
    expect(scale.getIntervals()).toEqual(explicit.getIntervals())
  })
  it('uses the unit domain and RGB interpolation by default', () => {
    const scale = new ColorScale({ colors: ['black', 'white'] })
    expect(scale.getDomain()).toEqual([0, 1])
    expect(scale.getColors()).toEqual(['#000000', '#ffffff'])
    expect(scale.sample(3)).toEqual(['#000000', '#808080', '#ffffff'])
    expect(scale.getClasses()).toBeUndefined()
    expect(scale.getIntervals()).toBeUndefined()
  })
  it('distributes reference colors uniformly across two bounds', () => {
    const scale = new ColorScale({ colors: ['blue', 'white', 'red'], domain: [-20, 20] })
    expect(scale.getStops()).toEqual([
      { value: -20, color: '#0000ff' },
      { value: 0, color: '#ffffff' },
      { value: 20, color: '#ff0000' }
    ])
    expect(scale.sample(5)).toEqual(['#0000ff', '#8080ff', '#ffffff', '#ff8080', '#ff0000'])
  })
  it('matches explicit non-uniform stops exactly and interpolates each segment', () => {
    const scale = new ColorScale({ colors: ['blue', 'white', 'red'], domain: [-20, 0, 40] })
    expect(scale.getDomain()).toEqual([-20, 0, 40])
    expect(scale.getStops()).toEqual([
      { value: -20, color: '#0000ff' },
      { value: 0, color: '#ffffff' },
      { value: 40, color: '#ff0000' }
    ])
    expect([-20, -10, 0, 20, 40].map(value => scale.get(value))).toEqual([
      '#0000ff', '#8080ff', '#ffffff', '#ff8080', '#ff0000'
    ])
    expect(scale.sample(1)).toEqual([scale.get(10)])
  })
  it.each(['rgb', 'lrgb', 'lab', 'lch', 'hcl', 'num', 'hcg', 'hsi', 'hsl', 'hsv', 'oklab', 'oklch'])('uses Chroma interpolation in %s mode', mode => {
    const colors = ['#0082ff', '#ff8800']
    const scale = new ColorScale({ colors, mode })
    expect(scale.get(0.5)).toBe(color.hex(color.scale({ colors, mode })(0.5)))
  })
  it('does not reuse cached colors for nearby values', () => {
    const scale = new ColorScale({ colors: ['black', 'white'] })
    expect(scale.get(0.00195)).toBe('#000000')
    expect(scale.get(0.00197)).toBe('#010101')
  })
  it('supports a constant scale with one reference color', () => {
    const scale = new ColorScale({ colors: ['#ABC8'], domain: [0, 10] })
    expect(scale.sample(3)).toEqual(['#aabbcc88', '#aabbcc88', '#aabbcc88'])
    expect(scale.getStops()).toEqual([{ value: 5, color: '#aabbcc88' }])
    expect(new ColorScale({ colors: ['red'], classes: 3 }).sample(3)).toEqual(['#ff0000', '#ff0000', '#ff0000'])
  })
  it('resolves ColorBrewer collections case-insensitively', () => {
    const scale = new ColorScale({ colors: 'sPeCtRaL', domain: [0, 100], mode: 'lab' })
    expect(scale.getColors()).toEqual(COLOR_BREWER.Spectral)
    expect(scale.get(0)).toBe(COLOR_BREWER.Spectral[0])
    expect(scale.get(100)).toBe(COLOR_BREWER.Spectral.at(-1))
  })
  it('generates regular class boundaries and uses exact reference colors when counts match', () => {
    const scale = new ColorScale({ colors: ['green', 'yellow', 'orange', 'red'], domain: [0, 100], classes: 4, mode: 'lab' })
    expect(scale.getClasses()).toEqual([0, 25, 50, 75, 100])
    expect(scale.getStops()).toBeUndefined()
    expect(scale.sample(5)).toEqual(['#008000', '#ffff00', '#ffa500', '#ff0000', '#ff0000'])
    expect(scale.sample(1)).toEqual(['#ffa500'])
  })
  it('derives the domain and exact interval colors from custom class boundaries', () => {
    const scale = new ColorScale({ colors: ['green', 'yellow', 'red'], classes: [0, 20, 50, 100] })
    expect(scale.getDomain()).toEqual([0, 100])
    expect(scale.getClasses()).toEqual([0, 20, 50, 100])
    expect(scale.getIntervals()).toEqual([
      { min: 0, max: 20, color: '#008000' },
      { min: 20, max: 50, color: '#ffff00' },
      { min: 50, max: 100, color: '#ff0000' }
    ])
    for (const { min, max, color } of scale.getIntervals()) {
      expect(scale.get(min)).toBe(color)
      expect(scale.get(min + (max - min) / 2)).toBe(color)
      expect(scale.get(max - 1e-8)).toBe(color)
      expect(scale.get(min + 1e-8)).toBe(color)
    }
    expect(scale.get(100)).toBe('#ff0000')
    expect(scale.get(-1)).toBe('#008000')
    expect(scale.get(101)).toBe('#ff0000')
  })
  it('samples class colors independently of class widths', () => {
    const colors = ['black', 'white']
    const regular = new ColorScale({ colors, domain: [0, 100], classes: 3 })
    const custom = new ColorScale({ colors, domain: [0, 100], classes: [0, 10, 90, 100] })
    const expected = ['#000000', '#808080', '#ffffff']
    expect(regular.getIntervals().map(({ color }) => color)).toEqual(expected)
    expect(custom.getIntervals().map(({ color }) => color)).toEqual(expected)
    expect(custom.getColors()).toEqual(colors.map(value => color.hex(value)))
    expect(custom.sample(3)).toEqual(expected)
  })
  it('samples the underlying continuous scale with explicit stops for class colors', () => {
    const options = { colors: ['blue', 'white', 'red'], domain: [-20, 0, 40], mode: 'lab' }
    const discrete = new ColorScale({ ...options, classes: [-20, -10, 0, 30, 40] })
    expect(discrete.getDomain()).toEqual(options.domain)
    expect(discrete.getIntervals().map(({ color }) => color)).toEqual(new ColorScale(options).sample(4))
  })
  it('uses the domain midpoint color for a single class', () => {
    const scale = new ColorScale({ colors: ['black', 'white'], domain: [10, 20], classes: 1 })
    expect(scale.getClasses()).toEqual([10, 20])
    expect(scale.getIntervals()).toEqual([{ min: 10, max: 20, color: '#808080' }])
    expect(scale.sample(3)).toEqual(['#808080', '#808080', '#808080'])
  })
  it('uses no-data for missing and non-finite values without coercion', () => {
    const scale = new ColorScale({ colors: ['black', 'white'], noDataColor: '#ABC0' })
    for (const value of [undefined, null, NaN, Infinity, -Infinity, '0', false, {}, [], 0n]) {
      expect(scale.get(value)).toBe('#aabbcc00')
    }
    expect(scale.get(0)).toBe('#000000')
    expect(new ColorScale({ colors: ['red'] }).get()).toBeUndefined()
  })
  it('clamps finite values by default and supports no-data outside the domain', () => {
    const colors = ['black', 'white']
    const clamped = new ColorScale({ colors })
    expect(clamped.get(-1)).toBe('#000000')
    expect(clamped.get(2)).toBe('#ffffff')
    const unclamped = new ColorScale({ colors, clamp: false })
    expect(unclamped.get(-1)).toBeUndefined()
    const discrete = new ColorScale({ colors, classes: [0, 1, 2], clamp: false, noDataColor: 'transparent' })
    expect(discrete.get(-1)).toBe('#00000000')
    expect(discrete.get(3)).toBe('#00000000')
    expect(discrete.get(2)).toBe('#ffffff')
  })
  it('packs samples in RGBA order and returns a fresh buffer each time', () => {
    const scale = new ColorScale({ colors: ['#ff000000', '#0000ff'] })
    expect(scale.sample(3)).toEqual(['#ff000000', '#80008080', '#0000ff'])
    const bytes = scale.toRGBA(3)
    expect(bytes).toBeInstanceOf(Uint8Array)
    expect([...bytes]).toEqual([255, 0, 0, 0, 128, 0, 128, 128, 0, 0, 255, 255])
    bytes.fill(0)
    expect([...scale.toRGBA(1)]).toEqual([128, 0, 128, 128])
    expect(scale.toRGBA(256)).toHaveLength(1024)
  })
  it('preserves hexadecimal alpha bytes through interpolation and packing', () => {
    const scale = new ColorScale({ colors: ['#ff000001', '#ff000003'] })
    expect(scale.sample(3)).toEqual(['#ff000001', '#ff000002', '#ff000003'])
    expect([...scale.toRGBA(3)]).toEqual([255, 0, 0, 1, 255, 0, 0, 2, 255, 0, 0, 3])
  })
  it('reverses reference colors while retaining stops and configuration', () => {
    const scale = new ColorScale({ colors: ['blue', 'white', 'red'], domain: [-20, 0, 40], mode: 'lab', clamp: false, noDataColor: 'transparent' })
    const reversed = scale.reverse()
    expect(reversed).not.toBe(scale)
    expect(reversed.getDomain()).toEqual([-20, 0, 40])
    expect(reversed.getColors()).toEqual(['#ff0000', '#ffffff', '#0000ff'])
    expect(reversed.get(-10)).toBe(color.hex(color.scale({ colors: ['red', 'white'], mode: 'lab' })(0.5)))
    expect(reversed.get(50)).toBe('#00000000')
    expect(scale.get(-20)).toBe('#0000ff')
  })
  it('reverses exact discrete colors and keeps interval boundaries', () => {
    const scale = new ColorScale({ colors: ['blue', 'red'], classes: [0, 20, 100] })
    const reversed = scale.reverse()
    expect(reversed.getClasses()).toEqual([0, 20, 100])
    expect(reversed.sample(3)).toEqual(['#ff0000', '#0000ff', '#0000ff'])
    expect(scale.sample(3)).toEqual(['#0000ff', '#ff0000', '#ff0000'])
  })
  it('keeps instances independent of supplied and returned collections', () => {
    const colors = [[0, 0, 0], 'white']
    const domain = [0, 100]
    const classes = [0, 20, 100]
    const scale = new ColorScale({ colors, domain, classes })
    const continuous = new ColorScale({ colors, domain })
    expect(Reflect.ownKeys(colors[0])).toEqual(['0', '1', '2', 'length'])
    colors[0][0] = 255
    domain[0] = -1
    classes[1] = 80
    scale.getColors().reverse()
    scale.getDomain().reverse()
    scale.getClasses().reverse()
    scale.getIntervals()[0].color = '#ff0000'
    continuous.getStops()[0].value = -1
    expect(Object.isFrozen(scale)).toBe(true)
    expect(scale.getIntervals()[0]).toEqual({ min: 0, max: 20, color: '#000000' })
    expect(continuous.getStops()[0]).toEqual({ value: 0, color: '#000000' })
  })
  it('handles finite domains with spans beyond the maximum finite number', () => {
    const limit = Number.MAX_VALUE
    const scale = new ColorScale({ colors: ['black', 'white'], domain: [-limit, limit] })
    expect(scale.sample(3)).toEqual(['#000000', '#808080', '#ffffff'])
    expect(scale.get(0)).toBe('#808080')
  })
  it.each([
    [null, 'options must be a plain object'],
    [{ colors: null }, 'colors must be a non-empty array or a ColorBrewer name'],
    [{ colors: [] }, 'colors must be a non-empty array'],
    [{ colors: ['unknown'] }, 'value must be a color'],
    [{ colors: Array(1) }, 'value must be a color'],
    [{ colors: 'toString' }, 'unknown ColorBrewer collection'],
    [{ colors: 'Spectral', mode: 'unknown' }, 'unsupported interpolation mode'],
    [{ colors: ['red'], domain: null }, 'domain must be an array'],
    [{ colors: ['red'], domain: [0] }, 'finite, strictly increasing values'],
    [{ colors: ['red'], domain: [0, Infinity] }, 'finite, strictly increasing values'],
    [{ colors: ['red'], domain: [0, 0] }, 'finite, strictly increasing values'],
    [{ colors: ['red'], domain: [1, 0] }, 'finite, strictly increasing values'],
    [{ colors: ['red'], domain: [0, 1, 2] }, 'one stop per color'],
    [{ colors: ['red'], classes: [0, '1'] }, 'finite, strictly increasing values'],
    [{ colors: ['red'], classes: [0, 2, 1] }, 'finite, strictly increasing values'],
    [{ colors: ['red'], classes: [0, NaN] }, 'finite, strictly increasing values'],
    [{ colors: ['red'], classes: 0 }, 'classes must be a positive integer'],
    [{ colors: ['red'], classes: 1.5 }, 'classes must be a positive integer'],
    [{ colors: ['red'], classes: null }, 'classes must be a positive integer'],
    [{ colors: ['red'], domain: [0, Number.MIN_VALUE], classes: 2 }, 'domain is too narrow'],
    [{ colors: ['red'], domain: [0, 100], classes: [1, 50, 100] }, 'domain bounds must match'],
    [{ colors: ['red'], domain: [0, 100], classes: [0, 50, 101] }, 'domain bounds must match'],
    [{ colors: ['red'], clamp: 'true' }, 'clamp must be a boolean'],
    [{ colors: ['red'], noDataColor: 'unknown' }, 'value must be a color']
  ])('rejects invalid options %#', (options, message) => {
    expect(() => new ColorScale(options)).toThrow(message)
  })
  it.each([undefined, 0, -1, 0.5, '2', NaN, Infinity])('rejects invalid sample counts (%s)', count => {
    const scale = new ColorScale({ colors: ['red'] })
    expect(() => scale.sample(count)).toThrow('count must be a positive integer')
    expect(() => scale.toRGBA(count)).toThrow('count must be a positive integer')
  })
})
