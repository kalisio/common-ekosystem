import { assert, is, conform, optional } from './predicates/index.js'
import { createEventBus, hasEventBus } from './runtime/event-bus.js'
import { createLocales } from './runtime/locales.js'
import { setLogger } from './runtime/logger.js'

const SETUP_OPTIONS_SCHEMA = {
  logger: optional(is.function),
  locales: optional(is.plainObject)
}

export function setup (options = {}) {
  assert.that(options, value => conform.schema(value, SETUP_OPTIONS_SCHEMA), 'invalid setup options')
  const { logger, locales } = options
  // Created on the first call only, so that setup() can be called again, e.g. to update the logger
  if (!hasEventBus()) createEventBus()
  if (is.defined(locales)) createLocales(locales)
  if (is.defined(logger)) setLogger(logger)
}
