import { color, COLORS, CSS_COLORS, COLOR_BREWER } from '#utilities'

describe('COLOR_BREWER', () => {
  it('exports frozen copies of named collections', () => {
    expect(Object.isFrozen(COLOR_BREWER)).toBe(true)
    expect(Object.values(COLOR_BREWER).every(Object.isFrozen)).toBe(true)
    expect(COLOR_BREWER.Spectral[0]).toBe('#9e0142')
    expect(() => { COLOR_BREWER.Spectral[0] = '#000000' }).toThrow()
    expect(color.scale({ colors: 'Spectral' })(0).hex()).toBe('#9e0142')
  })
})

describe('CSS_COLORS and COLORS', () => {
  it('exports a frozen table of named colors and a frozen list of its names', () => {
    expect(Object.isFrozen(CSS_COLORS)).toBe(true)
    expect(Object.isFrozen(COLORS)).toBe(true)
    expect(CSS_COLORS.red).toBe('#ff0000')
    expect(COLORS).toEqual(Object.keys(CSS_COLORS))
  })
})

describe('color.hex', () => {
  it('normalizes colors to lowercase hexadecimal values', () => {
    expect(color.hex('#ABC')).toBe('#aabbcc')
    expect(color.hex('#abcF')).toBe('#aabbcc')
    expect(color.hex('rgb(255, 0, 0)')).toBe('#ff0000')
  })
  it('preserves the alpha channel when it is below full opacity', () => {
    expect(color.hex('#abc0')).toBe('#aabbcc00')
    expect(color.hex('#ABC8')).toBe('#aabbcc88')
    expect(color.hex('#12345601')).toBe('#12345601')
    expect(color.hex('rgba(255, 0, 0, 0.5)')).toBe('#ff000080')
  })
  it('throws for an invalid color', () => {
    expect(() => color.hex('notacolor')).toThrow('value must be a color')
  })
})

describe('color.rgba', () => {
  it('returns integer channels in RGBA order', () => {
    expect(color.rgba('red')).toEqual([255, 0, 0, 255])
    expect(color.rgba('#12345680')).toEqual([18, 52, 86, 128])
    expect(color.rgba('#12345601')).toEqual([18, 52, 86, 1])
    expect(color.rgba('transparent')).toEqual([0, 0, 0, 0])
  })
  it('rounds alpha consistently with color.hex', () => {
    expect(color.rgba('rgba(255, 0, 0, 0.999)')).toEqual(color.rgba('#ff0000'))
    expect(color.rgba('rgba(255, 0, 0, 0.5)')).toEqual(color.rgba(color.hex('rgba(255, 0, 0, 0.5)')))
  })
  it('rejects invalid colors', () => {
    expect(() => color.rgba('notacolor')).toThrow('value must be a color')
  })
})

describe('color.is', () => {
  it('returns true for a valid hex color', () => {
    expect(color.is('#ff0000')).toBe(true)
  })
  it('returns true for a valid color name', () => {
    expect(color.is('red')).toBe(true)
  })
  it('returns true for a valid rgb color', () => {
    expect(color.is('rgb(255, 0, 0)')).toBe(true)
  })
  it('returns true for a valid hsl color', () => {
    expect(color.is('hsl(0, 100%, 50%)')).toBe(true)
  })
  it('returns false for an invalid color', () => {
    expect(color.is('notacolor')).toBe(false)
  })
  it('returns false for an empty string', () => {
    expect(color.is('')).toBe(false)
  })
})

describe('color.contrast', () => {
  it('returns dark for a light color', () => {
    expect(color.contrast('#ffffff')).toBe('black')
  })
  it('returns light for a dark color', () => {
    expect(color.contrast('#000000')).toBe('white')
  })
  it('accepts custom light and dark values', () => {
    expect(color.contrast('#000000', '#f5f5f5', '#333333')).toBe('#f5f5f5')
    expect(color.contrast('#ffffff', '#f5f5f5', '#333333')).toBe('#333333')
  })
  it('uses luminance contrast, not perceptual distance', () => {
    expect(color.contrast('red', 'white', 'blue')).toBe('white')
  })
  it('uses WCAG by default and supports explicit WCAG and APCA selection', () => {
    expect(color.contrast('#0082ff')).toBe('black')
    expect(color.contrast('#0082ff', 'white', 'black', 'wcag')).toBe('black')
    expect(color.contrast('#0082ff', 'white', 'black', 'apca')).toBe('white')
  })
  it('accepts custom light and dark values with APCA', () => {
    expect(color.contrast('#000000', '#f5f5f5', '#333333', 'apca')).toBe('#f5f5f5')
    expect(color.contrast('#ffffff', '#f5f5f5', '#333333', 'apca')).toBe('#333333')
  })
  it('uses the candidates as foreground colors with APCA', () => {
    expect(color.contrast('#a2a2a2', 'white', 'black', 'apca')).toBe('white')
  })
  it('throws for an invalid color', () => {
    expect(() => color.contrast('notacolor')).toThrow()
  })
  it('throws for an invalid light or dark color', () => {
    expect(() => color.contrast('red', 'notacolor', 'black')).toThrow()
    expect(() => color.contrast('red', 'white', 'notacolor')).toThrow()
  })
  it('throws for an invalid contrast method', () => {
    expect(() => color.contrast('red', 'white', 'black', 'unknown')).toThrow('method must be wcag or apca')
    expect(() => color.contrast('red', 'white', 'black', null)).toThrow('method must be wcag or apca')
  })
})

describe('color.scale', () => {
  it('returns a chroma scale from a list of colors', () => {
    const scale = color.scale({ colors: ['white', 'red'] })
    expect(typeof scale).toBe('function')
  })
  it('returns a color at position 0', () => {
    const scale = color.scale({ colors: ['white', 'red'] })
    expect(scale(0).hex()).toBe('#ffffff')
  })
  it('returns a color at position 1', () => {
    const scale = color.scale({ colors: ['white', 'red'] })
    expect(scale(1).hex()).toBe('#ff0000')
  })
  it('defaults to Spectral without options or with an empty options object', () => {
    const explicit = color.scale({ colors: 'Spectral' })
    expect(explicit.colors()).toEqual(COLOR_BREWER.Spectral)
    for (const scale of [color.scale(), color.scale({})]) {
      expect(scale.colors()).toEqual(explicit.colors())
      expect(scale(0.5).hex()).toBe(explicit(0.5).hex())
    }
  })
  it('uses the default colors with a custom domain, classes and mode', () => {
    expect(color.scale({ domain: [0, 100] })(100).hex()).toBe(COLOR_BREWER.Spectral.at(-1))
    const options = { domain: [0, 100], classes: 4, mode: 'lab' }
    const scale = color.scale(options)
    const explicit = color.scale({ ...options, colors: 'Spectral' })
    expect(scale.domain()).toEqual(options.domain)
    expect(scale.classes()).toEqual([0, 25, 50, 75, 100])
    expect(scale.mode()).toBe('lab')
    expect(scale.colors(5)).toEqual(explicit.colors(5))
  })
  it.each([null, [], 'Spectral'])('rejects invalid options (%s)', options => {
    expect(() => color.scale(options)).toThrow('options must be a plain object')
  })
  it('applies a domain', () => {
    const scale = color.scale({ colors: ['white', 'red'], domain: [0, 100] })
    expect(scale(0).hex()).toBe('#ffffff')
    expect(scale(100).hex()).toBe('#ff0000')
  })
  it('applies the requested interpolation mode and keeps the Chroma scale API', () => {
    const scale = color.scale({ colors: ['black', 'white'], mode: 'lrgb' })
    expect(scale.mode()).toBe('lrgb')
    expect(scale(0.5).hex()).toBe('#b4b4b4')
    expect(scale.colors(2)).toEqual(['#000000', '#ffffff'])
    expect(scale.mode('rgb')(0.5).hex()).toBe('#808080')
  })
  it('rejects unsupported interpolation modes', () => {
    expect(() => color.scale({ colors: ['white', 'red'], mode: 'unknown' })).toThrow('unsupported interpolation mode')
  })
  it('applies a numeric number of classes', () => {
    const scale = color.scale({ colors: ['white', 'red'], classes: 5 })
    expect(scale(0.1).hex()).toBe(scale(0.19).hex())
    expect(scale(0.19).hex()).not.toBe(scale(0.21).hex())
  })
  it('applies domain and numeric classes together', () => {
    const scale = color.scale({ colors: ['white', 'red'], domain: [0, 100], classes: 5 })
    expect(scale(10).hex()).toBe(scale(19).hex())
    expect(scale(19).hex()).not.toBe(scale(21).hex())
  })
  it('applies an array of classes', () => {
    const scale = color.scale({ colors: ['white', 'red'], classes: [0, 25, 50, 75, 100] })
    expect(scale(30).hex()).toBe(scale(45).hex())
    expect(scale(45).hex()).not.toBe(scale(55).hex())
  })
  it('ignores domain when classes is an array', () => {
    const colors = ['white', 'orange', 'red']
    const classes = [0, 25, 50, 75, 100]
    const withDomain = color.scale({ colors, domain: [0, 90, 100], classes })
    const withoutDomain = color.scale({ colors, classes })
    expect(withDomain(30).hex()).toBe(withoutDomain(30).hex())
    expect(withDomain(60).hex()).toBe(withoutDomain(60).hex())
  })
  it('treats 0 classes as a continuous scale', () => {
    const continuous = color.scale({ colors: ['white', 'red'], domain: [0, 100] })
    const scale = color.scale({ colors: ['white', 'red'], domain: [0, 100], classes: 0 })
    expect(scale(25).hex()).toBe(continuous(25).hex())
  })
  it('ignores null classes', () => {
    const scale = color.scale({ colors: ['white', 'red'], classes: null })
    expect(typeof scale).toBe('function')
    expect(scale(0.5).hex()).toBe(color.scale({ colors: ['white', 'red'] })(0.5).hex())
  })
})

describe('color.nearest', () => {
  it('returns the nearest color from a list', () => {
    expect(color.nearest('#ff0000', ['red', 'green', 'blue'])).toBe('red')
  })
  it('returns the nearest color from a list of hex colors', () => {
    expect(color.nearest('#ff0000', ['#ff0001', '#00ff00', '#0000ff'])).toBe('#ff0001')
  })
  it('defaults to the HTML color palette', () => {
    expect(color.nearest('#fe0101')).toBe('red')
  })
  it('throws for an invalid color', () => {
    expect(() => color.nearest('notacolor', ['red', 'blue'])).toThrow()
  })
  it('throws for an empty array', () => {
    expect(() => color.nearest('#ff0000', [])).toThrow()
  })
})

describe('color.farthest', () => {
  it('returns the most distant color from a list', () => {
    expect(color.farthest('#ffffff', ['white', 'black', 'gray'])).toBe('black')
    expect(color.farthest('#000000', ['white', 'black', 'gray'])).toBe('white')
  })
  it('returns the most distant color from a list of hex colors', () => {
    expect(color.farthest('#ffffff', ['#ffffff', '#000000', '#888888'])).toBe('#000000')
  })
  it('uses perceptual distance, not luminance contrast', () => {
    expect(color.farthest('red', ['white', 'black', 'cyan'])).toBe('cyan')
  })
  it('defaults to the HTML color palette', () => {
    const result = color.farthest('#ff0000')
    expect(color.is(result)).toBe(true)
  })
  it('throws for an invalid color', () => {
    expect(() => color.farthest('notacolor', ['red', 'blue'])).toThrow()
  })
  it('throws for an empty array', () => {
    expect(() => color.farthest('#ff0000', [])).toThrow()
  })
})
