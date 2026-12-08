import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'
import { string } from '@kalisio/common-core/utilities'
import { image } from '#utilities'
import * as BUILTIN_SHAPES from '../../src/renderers/shapes/builtin-shapes/index.js'
import { ShapeFactory } from '../../src/models/shape-factory.js'

const factory = new ShapeFactory()
const UPDATE_FIXTURES = process.env.UPDATE_FIXTURES === 'true'

const PARAMS = {
  donut: {
    slices: [
      { value: 30, color: 'red' },
      { value: 70, color: 'blue' }
    ]
  },
  pie: {
    slices: [
      { value: 30, color: 'red' },
      { value: 70, color: 'blue' }
    ]
  },
  windBarb: {
    speed: 25
  }
}

async function compareWithFixture (shape, name) {
  const actualBuffer = await image.resolve(await shape.toPNG())
  const fixtureUrl = new URL(`./fixtures/${name}.png`, import.meta.url)
  if (UPDATE_FIXTURES) {
    await mkdir(dirname(fixtureUrl.pathname), { recursive: true })
    await writeFile(fixtureUrl, actualBuffer)
    return
  }
  const expectedBuffer = await readFile(fixtureUrl)
  const actual = PNG.sync.read(actualBuffer)
  const expected = PNG.sync.read(expectedBuffer)
  expect(actual.width).toBe(expected.width)
  expect(actual.height).toBe(expected.height)
  const diff = pixelmatch(
    actual.data,
    expected.data,
    null,
    actual.width,
    actual.height,
    {
      threshold: 0.1
    }
  )
  expect(diff).toBe(0)
}

async function compareWithSVGFixture (shape, name) {
  const actual = shape.toSVG() + '\n'
  const fixtureUrl = new URL(`./fixtures/${name}.svg`, import.meta.url)
  if (UPDATE_FIXTURES) {
    await writeFile(fixtureUrl, actual)
    return
  }
  expect(actual).toBe(await readFile(fixtureUrl, 'utf8'))
}

describe('built-in shapes', () => {
  it.each([
    ['rect', 12, 21.6],
    ['triangle', 12, 21.6],
    ['star', 12, 12 * 2.1],
    ['diamond', 12, 12 * 2.2],
    ['circle', 12.125, 24.25]
  ])('renders %s with fractional dimensions from radius %s', async (type, radius, dimension) => {
    const shape = factory.build({ shape: type, radius })
    expect(shape.width).toBe(dimension)
    expect(shape.height).toBe(dimension)
    expect(shape.toSVG()).toContain(`width="${dimension}" height="${dimension}"`)
    const png = await shape.toPNG()
    expect(png).toMatch(/^data:image\/png;base64,/)
    const buffer = await image.resolve(png)
    expect(() => PNG.sync.read(buffer)).not.toThrow()
  })
  it('preserves subpixel dimensions computed from a fractional radius in SVG', () => {
    const shape = factory.build({ shape: 'circle', radius: 0.125 })
    expect(shape.width).toBe(0.25)
    expect(shape.height).toBe(0.25)
    expect(shape.toSVG()).toContain('width="0.25" height="0.25"')
  })
  it('preserves explicit fractional dimensions in SVG and renders a PNG', async () => {
    const shape = factory.build({ shape: 'rect', size: [10.25, 5.25], key: 'fractional-rect' })
    const svg = shape.toSVG()
    expect(svg).toContain('width="10.25" height="5.25"')
    const png = await shape.toPNG()
    expect(png).toMatch(/^data:image\/png;base64,/)
    const buffer = await image.resolve(png)
    expect(() => PNG.sync.read(buffer)).not.toThrow()
    expect(shape.toSVG()).toBe(svg)
  })
  it.each([0, -1, NaN, Infinity, '12'])('rejects invalid built-in sizes and radii (%s)', (value) => {
    expect(() => factory.build({ shape: 'rect', size: [value, 12] })).toThrow('width must be a positive number')
    expect(() => factory.build({ shape: 'rect', size: [12, value] })).toThrow('height must be a positive number')
    expect(() => factory.build({ shape: 'rect', radius: value })).toThrow('radius must be a positive number')
    expect(() => factory.build({ shape: 'circle', radius: value })).toThrow('radius must be a positive number')
  })
  it('rejects a radius that would overflow the computed dimensions', () => {
    expect(() => factory.build({ shape: 'circle', radius: Number.MAX_VALUE })).toThrow('radius must produce a positive finite dimension')
  })
  it('escapes donut slice labels and rasterizes the center fill', async () => {
    const shape = factory.build({
      shape: 'donut',
      slices: [{ value: 1, color: 'red', opacity: 0, label: 'A & B < C' }],
      center: { color: 'blue' }
    })
    const markup = shape.toSVG()
    expect(markup).toContain('fill-opacity="0"')
    expect(markup).toContain('<title>A &amp; B &lt; C</title>')
    expect(markup).toContain('</path></g><circle cx="50" cy="50" r="20" fill="blue"/>')
    const png = PNG.sync.read(await image.resolve(await shape.toPNG()))
    const offset = (Math.floor(png.height / 2) * png.width + Math.floor(png.width / 2)) * 4
    expect([...png.data.subarray(offset, offset + 4)]).toEqual([0, 0, 255, 255])
  })

  for (const name of Object.keys(BUILTIN_SHAPES)) {
    it(`renders ${name}`, async () => {
      const shape = factory.build({
        shape: string.kebabCase(name),
        color: 'red',
        stroke: {
          color: 'green',
          width: 2
        },
        ...PARAMS[name]
      })
      expect(shape).toBeDefined()
      await compareWithFixture(shape, name)
      if (name.startsWith('star')) await compareWithSVGFixture(shape, name)
    })
  }
  describe('documentation previews', () => {
    const slices = [{ value: 30, color: 'red' }, { value: 70, color: 'blue' }]

    describe.each(['donut', 'pie'])('%s', (shape) => {
      it.each([
        ['default-radius', { slices }],
        ['equal-slices', { slices: slices.map((slice) => ({ ...slice, value: 50 })) }],
        ['custom-radius', { slices, innerRadius: 35 }],
        ['styled-slices', {
          slices: [
            { value: 30, color: 'red', opacity: 0.4, label: 'First slice' },
            { value: 70, color: 'blue', label: 'Second slice' }
          ],
          innerRadius: 35,
          center: { color: 'gold' }
        }]
      ])('renders the %s preview', async (name, params) => {
        await compareWithSVGFixture(factory.build({ shape, ...params }), `${shape}-${name}`)
      })
    })

    it('renders the default star preview', async () => {
      await compareWithSVGFixture(factory.build({ shape: 'star', color: 'red' }), 'star-branches-5-ratio-0.4')
    })

    it.each([
      ['calm', {}],
      ['half-barb', { speed: 5 }],
      ['full-barb', { speed: 10 }],
      ['pennant', { speed: 50 }],
      ['combined', { speed: 65 }],
      ['rotated', { speed: 65, direction: 225 }],
      ['no-anchor', { speed: 65, anchorRadius: 0 }],
      ['large-anchor', { speed: 65, anchorRadius: 14 }]
    ])('renders the %s wind barb preview', async (name, params) => {
      const shape = factory.build({ shape: 'wind-barb', color: 'red', stroke: { color: 'red', width: 2 }, ...params })
      await compareWithSVGFixture(shape, `wind-barb-${name}`)
    })
  })
  describe('star', () => {
    it('defaults to five branches and an inner radius ratio of 0.4', () => {
      const defaults = factory.build({ shape: 'star' })
      const explicit = factory.build({ shape: 'star', branches: 5, innerRadiusRatio: 0.4 })
      expect(defaults.toSVG()).toBe(explicit.toSVG())
    })
    it('preserves star styling, transforms and title escaping', () => {
      const shape = factory.build({ shape: 'star', color: 'red', transform: { rotate: 45 }, label: 'A & B' })
      expect(shape.toSVG()).toContain('fill="red" transform="rotate(45)"')
      expect(shape.toSVG()).toContain('<title>A &amp; B</title></path>')
    })
    it.each([
      [3, 0.2],
      [4, 0.4],
      [5, 0.6],
      [6, 0.8],
      [8, 0.2],
      [10, 0.6]
    ])('renders a star with %s branches and an inner radius ratio of %s', async (branches, innerRadiusRatio) => {
      const shape = factory.build({ shape: 'star', branches, innerRadiusRatio, color: 'red' })
      const path = shape.shape.match(/ d="([^"]+)"/)[1]
      const vertices = [...path.matchAll(/[ML]([\d.]+) ([\d.]+)/g)]
      expect(path).toMatch(/^M50 0 .* Z$/)
      expect(vertices).toHaveLength(branches * 2)
      for (const [index, [, x, y]] of vertices.entries()) {
        expect(Math.hypot(Number(x) - 50, Number(y) - 50)).toBeCloseTo(index % 2 === 0 ? 50 : 50 * innerRadiusRatio, 5)
      }
      const name = `star-branches-${branches}-ratio-${innerRadiusRatio}`
      await compareWithSVGFixture(shape, name)
      await compareWithFixture(shape, name)
    })
    it.each([-1, 0, 2, 3.5, '5', null, NaN, Infinity])('rejects invalid branches (%s)', (branches) => {
      expect(() => factory.build({ shape: 'star', branches })).toThrow('branches must be an integer greater than or equal to 3')
    })
    it.each([-0.1, 0, 1, 1.1, '0.4', null, NaN, Infinity])('rejects an invalid inner radius ratio (%s)', (innerRadiusRatio) => {
      expect(() => factory.build({ shape: 'star', innerRadiusRatio })).toThrow('innerRadiusRatio must be a number strictly between 0 and 1')
    })
    it.each([[3, 0.4], [4, 0.4], [5, 0.4], [6, 0.4], [8, 0.5]])('enforces %s branches and uses its default ratio of %s', (branches, innerRadiusRatio) => {
      const variant = factory.build({ shape: `star${branches}`, branches: 10 })
      expect(variant.toSVG()).toBe(factory.build({ shape: 'star', branches, innerRadiusRatio }).toSVG())
    })
    it.each([3, 4, 5, 6, 8])('allows overriding the inner radius ratio for star%s', (branches) => {
      const innerRadiusRatio = 0.75
      const variant = factory.build({ shape: `star${branches}`, innerRadiusRatio })
      expect(variant.toSVG()).toBe(factory.build({ shape: 'star', branches, innerRadiusRatio }).toSVG())
    })
  })
  describe('windBarb', () => {
    describe('windBarb', () => {
      for (let speed = 0; speed <= 150; speed += 5) {
        it(`renders ${speed} knots`, async () => {
          const shape = factory.build({
            shape: 'wind-barb',
            speed,
            color: 'red',
            stroke: {
              color: 'red'
            }
          })
          expect(shape).toBeDefined()
          await compareWithFixture(shape, `wind-barb-${speed}`)
        })
      }
    })
  })
})
