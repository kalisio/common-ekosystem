export { createEventBus, getEventBus, hasEventBus } from './event-bus.js'
export { createLocales, getLocales, hasLocales } from './locales.js'
export * from './logger.js'
// Deprecated: EventBus is now a primitive, re-exported here during the transition
export { EventBus } from '../primitives/event-bus.js'
