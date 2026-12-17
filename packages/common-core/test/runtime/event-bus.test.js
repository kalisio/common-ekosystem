let createEventBus
let getEventBus
let hasEventBus
let AssertionError
let EventBus

beforeEach(async () => {
  vi.resetModules()
  ;({ createEventBus, getEventBus, hasEventBus } = await import('../../src/runtime/event-bus.js'))
  ;({ AssertionError } = await import('../../src/predicates/index.js'))
  ;({ EventBus } = await import('../../src/primitives/event-bus.js'))
})

describe('event bus of the process', () => {
  it('does not exist before its creation', () => {
    expect(hasEventBus()).toBe(false)
    expect(getEventBus).toThrow(AssertionError)
    expect(getEventBus).toThrow('Event bus has not been created')
  })
  it('is created once and then returned', () => {
    const bus = createEventBus()
    expect(bus).toBeInstanceOf(EventBus)
    expect(hasEventBus()).toBe(true)
    expect(getEventBus()).toBe(bus)
  })
  it('cannot be created twice', () => {
    const bus = createEventBus()
    expect(createEventBus).toThrow(AssertionError)
    expect(createEventBus).toThrow('Event bus already created')
    expect(getEventBus()).toBe(bus)
  })
  it('checks its creation in production too', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.resetModules()
    try {
      const runtime = await import('../../src/runtime/event-bus.js')
      expect(runtime.getEventBus).toThrow('Event bus has not been created')
      runtime.createEventBus()
      expect(runtime.createEventBus).toThrow('Event bus already created')
    } finally {
      vi.unstubAllEnvs()
      vi.resetModules()
    }
  })
  it('is exposed by the runtime, which no longer exports the EventBus class', async () => {
    const runtime = await import('../../src/runtime/index.js')
    expect(runtime.createEventBus).toBe(createEventBus)
    expect(runtime.getEventBus).toBe(getEventBus)
    expect(runtime.hasEventBus).toBe(hasEventBus)
    expect(runtime).not.toHaveProperty('EventBus')
  })
})
