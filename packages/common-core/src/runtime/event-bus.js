import { AssertionError, ensure, is } from '../predicates/index.js'
import { EventBus } from '../primitives/event-bus.js'

// The event bus shared by the packages of an application, one per process
let globalEventBus

export function createEventBus () {
  ensure.that(globalEventBus, is.nil, 'Event bus already created', AssertionError)
  globalEventBus = new EventBus()
  return globalEventBus
}

export function getEventBus () {
  ensure.that(globalEventBus, is.defined, 'Event bus has not been created', AssertionError)
  return globalEventBus
}

// For modules that can work without the bus; use getEventBus() when it is required
export function hasEventBus () {
  return is.defined(globalEventBus)
}
