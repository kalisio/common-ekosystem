import { getLocales } from '@kalisio/common-core/runtime'
import { TIME_NAMESPACE, TIME_RESOURCES, prepareTimeLocale } from './runtime/locales.js'

export async function setup () {
  const locales = getLocales()
  locales.registerResources(TIME_NAMESPACE, TIME_RESOURCES)
  await locales.registerHandler(TIME_NAMESPACE, prepareTimeLocale)
}
