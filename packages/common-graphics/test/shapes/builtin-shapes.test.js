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

describe('built-in shapes', () => {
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
    })
  }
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
