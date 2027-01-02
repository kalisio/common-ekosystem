import { execute } from '../../src/operators/execute.js'
import { AssertionError } from '../../src/predicates/index.js'
import { setLogger } from '../../src/runtime/logger.js'

describe('execute', () => {
  afterEach(() => setLogger())

  it('validates options and tasks', () => {
    expect(() => execute(null)).toThrow('options must be a plain object')
    for (const concurrency of [0, -1, 1.5, '2', null, NaN, -Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => execute({ concurrency })).toThrow(new AssertionError('concurrency must be a positive safe integer or Infinity'))
    }
    expect(execute({ concurrency: Number.MAX_SAFE_INTEGER }).idle).toBe(true)
    expect(() => execute({ onChange: null })).toThrow('onChange must be a function')
    expect(() => execute().run(Promise.resolve())).toThrow('task must be a function')
  })
  it('starts all submitted tasks with unlimited concurrency', async () => {
    const runner = execute({ concurrency: Infinity })
    const gate = Promise.withResolvers()
    const task = vi.fn(() => gate.promise)
    const results = [runner.run(task), runner.run(task), runner.run(task)]
    expect([runner.pending, runner.running]).toEqual([0, 3])
    expect(task).not.toHaveBeenCalled()
    await Promise.resolve()
    expect(task).toHaveBeenCalledTimes(3)
    gate.resolve()
    await Promise.all(results)
  })
  it('runs tasks sequentially by default and exposes read-only state', async () => {
    const runner = execute()
    const gate = Promise.withResolvers()
    expect(runner.idle).toBe(true)
    await expect(runner.settle()).resolves.toBeUndefined()
    const first = runner.run(() => gate.promise)
    const secondTask = vi.fn(() => 'second')
    const second = runner.run(secondTask)
    expect([runner.pending, runner.running, runner.size, runner.idle]).toEqual([1, 1, 2, false])
    for (const key of ['pending', 'running', 'size', 'idle']) {
      expect(Reflect.set(runner, key, null)).toBe(false)
    }
    await Promise.resolve()
    expect(secondTask).not.toHaveBeenCalled()
    gate.resolve('first')
    await expect(first).resolves.toBe('first')
    await expect(second).resolves.toBe('second')
    expect(runner.idle).toBe(true)
  })
  it('starts tasks in FIFO order and fills available slots', async () => {
    const runner = execute({ concurrency: 2 })
    const gates = Array.from({ length: 4 }, () => Promise.withResolvers())
    const starts = []
    const results = gates.map(({ promise }, index) => runner.run(() => {
      starts.push(index)
      return promise
    }))
    await Promise.resolve()
    expect(starts).toEqual([0, 1])
    expect([runner.pending, runner.running]).toEqual([2, 2])
    gates[1].resolve(1)
    await results[1]
    expect([runner.pending, runner.running]).toEqual([1, 2])
    await Promise.resolve()
    expect(starts).toEqual([0, 1, 2])
    gates[2].resolve(2)
    await results[2]
    expect([runner.pending, runner.running]).toEqual([0, 2])
    await Promise.resolve()
    expect(starts).toEqual([0, 1, 2, 3])
    gates[0].resolve(0)
    gates[3].resolve(3)
    await expect(Promise.all(results)).resolves.toEqual([0, 1, 2, 3])
  })
  it('propagates individual failures and settles successfully', async () => {
    const runner = execute()
    const thrown = new Error('sync failure')
    const rejected = new Error('async failure')
    const results = Promise.allSettled([
      runner.run(() => { throw thrown }),
      runner.run(async () => { throw rejected }),
      runner.run(() => 42)
    ])
    await expect(runner.settle()).resolves.toBeUndefined()
    expect(await results).toEqual([
      { status: 'rejected', reason: thrown },
      { status: 'rejected', reason: rejected },
      { status: 'fulfilled', value: 42 }
    ])
  })
  it('includes tasks submitted while multiple callers are waiting to settle', async () => {
    const runner = execute()
    const gate = Promise.withResolvers()
    const first = runner.run(() => gate.promise)
    const settled = vi.fn()
    const waiters = [runner.settle().then(settled), runner.settle().then(settled)]
    const nextGate = Promise.withResolvers()
    const next = runner.run(() => nextGate.promise)
    gate.resolve()
    await first
    expect(settled).not.toHaveBeenCalled()
    nextGate.resolve()
    await Promise.all([...waiters, next])
    expect(settled).toHaveBeenCalledTimes(2)
    await expect(runner.run(() => 'reused')).resolves.toBe('reused')
  })
  it('reuses settle across two distinct execution cycles', async () => {
    const runner = execute()
    const firstGate = Promise.withResolvers()
    const first = runner.run(() => firstGate.promise)
    const firstSettled = vi.fn()
    const firstWait = runner.settle().then(firstSettled)
    await Promise.resolve()
    expect(firstSettled).not.toHaveBeenCalled()
    firstGate.resolve()
    await Promise.all([first, firstWait])
    expect(firstSettled).toHaveBeenCalledTimes(1)
    expect(runner.idle).toBe(true)
    const secondGate = Promise.withResolvers()
    const second = runner.run(() => secondGate.promise)
    const secondSettled = vi.fn()
    const secondWait = runner.settle().then(secondSettled)
    await Promise.resolve()
    expect(secondSettled).not.toHaveBeenCalled()
    secondGate.resolve()
    await Promise.all([second, secondWait])
    expect(secondSettled).toHaveBeenCalledTimes(1)
    expect(runner.idle).toBe(true)
  })
  it('notifies with consistent snapshots under a concurrency limit of 2', async () => {
    const states = []
    const runner = execute({
      concurrency: 2,
      onChange (state) {
        const { pending, running, size, idle } = runner
        states.push({ state, live: { pending, running, size, idle } })
      }
    })
    const gates = Array.from({ length: 4 }, () => Promise.withResolvers())
    const results = gates.map(({ promise }) => runner.run(() => promise))
    expect(states.map(({ state }) => [state.pending, state.running])).toEqual([
      [0, 1], [0, 2], [1, 2], [2, 2]
    ])
    await Promise.resolve()
    expect(states).toHaveLength(4)
    gates[1].resolve(1)
    await results[1]
    expect(states.map(({ state }) => [state.pending, state.running])).toEqual([
      [0, 1], [0, 2], [1, 2], [2, 2], [1, 2]
    ])
    gates[2].resolve(2)
    await results[2]
    expect(states.map(({ state }) => [state.pending, state.running])).toEqual([
      [0, 1], [0, 2], [1, 2], [2, 2], [1, 2], [0, 2]
    ])
    gates[0].resolve(0)
    gates[3].resolve(3)
    await Promise.all(results)
    expect(states.map(({ state }) => [state.pending, state.running])).toEqual([
      [0, 1], [0, 2], [1, 2], [2, 2], [1, 2], [0, 2], [0, 1], [0, 0]
    ])
    for (const { state, live } of states) {
      expect(state).toEqual(live)
      expect(state.size).toBe(state.pending + state.running)
      expect(state.idle).toBe(state.size === 0)
      expect(state.running).toBeLessThanOrEqual(2)
    }
    expect(states.filter(({ state }) => state.idle)).toHaveLength(1)
    expect(runner.idle).toBe(true)
  })
  it('notifies with consistent snapshots and handles reentrant submission and observer failures', async () => {
    const error = vi.fn()
    const loggerFactory = vi.fn(() => ({ error }))
    setLogger(loggerFactory)
    const thrown = new Error('observer failure')
    const rejected = new Error('async observer failure')
    const states = []
    let nested
    const runner = execute({
      onChange (state) {
        const { pending, running, size, idle } = runner
        states.push({ state, live: { pending, running, size, idle } })
        if (state.running && !nested) {
          nested = runner.run(() => 'nested')
          throw thrown
        }
        return Promise.reject(rejected)
      }
    })
    await expect(runner.run(() => 'first')).resolves.toBe('first')
    await expect(nested).resolves.toBe('nested')
    expect(states.map(({ state }) => [state.pending, state.running])).toEqual([
      [0, 1], [1, 1], [0, 1], [0, 0]
    ])
    for (const { state, live } of states) {
      expect(state).toEqual(live)
      expect(state.size).toBe(state.pending + state.running)
      expect(state.idle).toBe(state.size === 0)
      expect(state.running).toBeLessThanOrEqual(1)
    }
    expect(states.filter(({ state }) => state.idle)).toHaveLength(1)
    expect(loggerFactory).toHaveBeenCalledWith(['common-core', 'execute'])
    expect(error.mock.calls).toEqual([
      [thrown, 'onChange'], [rejected, 'onChange'], [rejected, 'onChange'], [rejected, 'onChange']
    ])
  })
  it('keeps waiting when the idle observer submits another task', async () => {
    const gate = Promise.withResolvers()
    let next
    const runner = execute({
      onChange ({ idle }) {
        if (idle && !next) next = runner.run(() => gate.promise)
      }
    })
    const first = runner.run(() => 'first')
    const settled = vi.fn()
    const waiting = runner.settle().then(settled)
    await first
    expect(settled).not.toHaveBeenCalled()
    gate.resolve()
    await waiting
    expect(runner.idle).toBe(true)
  })
})
