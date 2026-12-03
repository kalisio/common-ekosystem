import { svg } from '../../utilities/svg.js'
import { getSVGShapeAttributes, toSVGTitleElement } from '../renderers/to-svg.js'
import { setupStandardShape } from '../helpers.js'

export function heart (params) {
  const shape = svg.element('path', {
    d: 'M50 100 C50 100 0 65 0 35 C0 15 10 0 25 0 C37 0 50 10 50 10 C50 10 63 0 75 0 C90 0 100 15 100 35 C100 65 50 100 50 100 Z',
    ...getSVGShapeAttributes(params)
  }, toSVGTitleElement(params))
  return setupStandardShape(params, shape)
}
