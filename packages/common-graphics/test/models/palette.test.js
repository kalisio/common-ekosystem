import { COLORS, CSS_COLORS, Palette, color } from '@kalisio/common-graphics'

describe('Palette', () => {
  it('starts empty by default', () => {
    const palette = new Palette()
    expect(palette.names()).toEqual([])
    expect(palette.values()).toEqual([])
    expect(palette.entries()).toEqual([])
  })

  it('initializes a palette from the CSS color table', () => {
    const palette = new Palette(CSS_COLORS)
    expect(palette.names()).toEqual(COLORS)
    expect(palette.get('red')).toBe('#ff0000')
  })

  it('keeps palettes and their input object independent', () => {
    const colors = { primary: '#ABC' }
    const palette = new Palette(colors)
    const other = new Palette(colors)
    palette.add({ primary: 'black' })
    expect(other.get('primary')).toBe('#aabbcc')
    expect(colors).toEqual({ primary: '#ABC' })
    colors.primary = 'white'
    expect(palette.get('primary')).toBe('#000000')
    expect(other.get('primary')).toBe('#aabbcc')
  })

  it('adds and replaces colors without reordering existing names', () => {
    const palette = new Palette({ primary: 'red', secondary: 'blue' })
    expect(palette.add({ primary: 'lime', accent: 'white' })).toBe(palette)
    expect(palette.entries()).toEqual([
      ['primary', '#00ff00'],
      ['secondary', '#0000ff'],
      ['accent', '#ffffff']
    ])
  })

  it('removes and clears colors with chainable methods', () => {
    const palette = new Palette({ first: 'red', second: 'blue' })
    expect(palette.remove('missing').remove('first').add({ first: 'red' })).toBe(palette)
    expect(palette.names()).toEqual(['second', 'first'])
    expect(palette.clear()).toBe(palette)
    expect(palette.names()).toEqual([])
  })

  it('rejects invalid collections, names and stored colors', () => {
    const palette = new Palette()
    expect(() => new Palette(null)).toThrow('colors must be a plain object')
    expect(() => palette.add(['red'])).toThrow('colors must be a plain object')
    expect(() => palette.add({ ' ': 'red' })).toThrow('name must be a non-empty string')
    expect(() => palette.add({ red: 'unknown' })).toThrow("invalid color for palette entry 'red'")
    expect(() => palette.remove(1)).toThrow('name must be a non-empty string')
    expect(() => palette.has(null)).toThrow('name must be a non-empty string')
    expect(() => palette.get('')).toThrow('name must be a non-empty string')
  })

  it('leaves existing colors intact when an addition fails', () => {
    const palette = new Palette({ primary: 'red' })
    expect(() => palette.add({ primary: 'blue', invalid: null })).toThrow("invalid color for palette entry 'invalid'")
    expect(palette.entries()).toEqual([['primary', '#ff0000']])
  })

  it('stores normalized colors with their alpha channels', () => {
    const palette = new Palette({ shorthand: '#ABC', translucent: 'rgba(255, 0, 0, 0.5)', transparent: 'transparent' })
    expect(palette.values()).toEqual(['#aabbcc', '#ff000080', '#00000000'])
    expect(palette.find('#f008')).toBeUndefined()
    expect(palette.find('#FF000080')).toBe('translucent')
  })

  it('finds opaque colors when the alpha rounds to full opacity', () => {
    const palette = new Palette({ primary: 'rgba(255, 0, 0, 0.999)' })
    expect(palette.get('primary')).toBe('#ff0000')
    expect(palette.find('red')).toBe('primary')
  })

  it('restricts has and get to exact registered names', () => {
    const palette = new Palette({ Red: '#0082ff' })
    expect(palette.has('Red')).toBe(true)
    expect(palette.has('red')).toBe(false)
    expect(palette.get('Red')).toBe('#0082ff')
    expect(palette.get('red')).toBeUndefined()
  })

  it('resolves registered names before CSS colors', () => {
    const palette = new Palette(CSS_COLORS).add({ red: '#f44336' })
    expect(palette.resolve('red')).toBe('#f44336')
    expect(palette.resolve('rgb(0,0,0)')).toBe('#000000')
    expect(palette.resolve([0, 130, 255])).toBe('#0082ff')
    expect(palette.resolve(0x0082ff)).toBe('#0082ff')
    expect(palette.resolve('unknown')).toBeUndefined()
    expect(palette.resolve(null)).toBeUndefined()
  })

  it('finds the first name for equivalent colors, including CSS aliases', () => {
    const palette = new Palette({ first: '#0FF', second: 'cyan' })
    expect(palette.find('rgb(0, 255, 255)')).toBe('first')
    expect(palette.find('second')).toBe('first')
    expect(palette.find('red')).toBeUndefined()
    expect(palette.find('unknown')).toBeUndefined()
  })

  it('finds the nearest and farthest named colors', () => {
    const palette = new Palette({ light: 'white', dark: 'black', primary: '#0082ff' })
    expect(palette.nearest('#0083ff')).toBe('primary')
    expect(palette.farthest('dark')).toBe('light')
    expect(palette.nearest('unknown')).toBeUndefined()
    expect(palette.farthest('unknown')).toBeUndefined()
  })

  it('shares comparison options with the color utilities', () => {
    const palette = new Palette({ dark: 'black', light: 'white' })
    const options = { mode: 'rgb' }
    expect(palette.nearest('#777777')).toBe('light')
    expect(palette.farthest('#777777')).toBe('dark')
    expect(palette.nearest('#777777', options)).toBe('dark')
    expect(palette.farthest('#777777', options)).toBe('light')
    expect(palette.get('dark')).toBe(color.nearest('#777777', palette.values(), options))
    expect(() => palette.nearest('red', { mode: 'invalid' })).toThrow('mode must be')
    expect(() => palette.farthest('red', null)).toThrow('options must be an object')
  })

  it('breaks distance ties in insertion order even when alpha differs', () => {
    const palette = new Palette({ first: '#ff000080', second: 'red', third: '#ff000080' })
    expect(palette.nearest('red')).toBe('first')
    expect(palette.farthest('blue')).toBe('first')
    expect(palette.find('red')).toBe('second')
  })

  it('returns the matched name even when a different entry is named with the matching hex value', () => {
    const palette = new Palette({ '#ff0000': 'blue', accent: 'red' })
    expect(palette.resolve('#ff0000')).toBe('#0000ff')
    expect(palette.nearest('rgb(255,0,0)')).toBe('accent')
    expect(palette.farthest('blue')).toBe('accent')
  })

  it('returns undefined for searches on an empty palette', () => {
    const palette = new Palette()
    expect(palette.find('red')).toBeUndefined()
    expect(palette.nearest('red')).toBeUndefined()
    expect(palette.farthest('red')).toBeUndefined()
  })

  it('returns snapshots from collection accessors', () => {
    const palette = new Palette({ primary: 'red' })
    const names = palette.names()
    const values = palette.values()
    const entries = palette.entries()
    names[0] = 'other'
    values[0] = '#000000'
    entries[0][1] = '#ffffff'
    entries.push(['other', '#ffffff'])
    expect(palette.entries()).toEqual([['primary', '#ff0000']])
  })
})
