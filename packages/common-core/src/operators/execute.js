import { assert, is, optional } from '../predicates/index.js'
import { getLogger } from '../runtime/logger.js'
import { Queue } from '../primitives/queue.js'

const logger = getLogger(['common-core', 'execute'])

export function execute (options = {}) {
  assert.that(options, is.plainObject, 'options must be a plain object')
  const { concurrency = 1, onChange } = options
  assert.all([
    {
      value: concurrency,
      validator: v => is.positiveInteger(v) || is.positiveInfinity(v),
      message: 'concurrency must be a positive safe integer or Infinity'
    },
    {
      value: onChange,
      validator: optional(is.function),
      message: 'onChange must be a function'
    }
  ])

  const queue = new Queue()
  let running = 0
  let lastPending = 0
  let lastRunning = 0
  let updating = false
  let settlement

  function update () {
    // Let the active loop publish state changes from reentrant submissions.
    if (updating) return
    updating = true
    while (true) {
      while (!queue.isEmpty() && running < concurrency) {
        const { task, resolve, reject } = queue.dequeue()
        running++
        Promise.resolve().then(() => task()).then(
          value => {
            resolve(value)
            complete()
          },
          error => {
            reject(error)
            complete()
          }
        )
      }

      const pending = queue.size
      if (pending === lastPending && running === lastRunning) break
      lastPending = pending
      lastRunning = running
      if (onChange) {
        const size = pending + running
        try {
          const result = onChange({ pending, running, size, idle: size === 0 })
          if (result !== undefined) Promise.resolve(result).catch(error => logger.error(error, 'onChange'))
        } catch (error) {
          logger.error(error, 'onChange')
        }
      }
    }
    updating = false
    if (queue.isEmpty() && running === 0 && settlement) {
      const { resolve } = settlement
      settlement = undefined
      resolve()
    }
  }

  function complete () {
    running--
    update()
  }

  return {
    run (task) {
      assert.that(task, is.function, 'task must be a function')
      const { promise, resolve, reject } = Promise.withResolvers()
      queue.enqueue({ task, resolve, reject })
      update()
      return promise
    },
    settle () {
      if (queue.isEmpty() && running === 0) return Promise.resolve()
      settlement ??= Promise.withResolvers()
      return settlement.promise
    },
    get pending () {
      return queue.size
    },
    get running () {
      return running
    },
    get size () {
      return queue.size + running
    },
    get idle () {
      return queue.isEmpty() && running === 0
    }
  }
}
