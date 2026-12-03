import { svg } from '../../utilities/svg.js'
import { getSVGShapeAttributes, toSVGTitleElement } from '../renderers/to-svg.js'
import { setupStandardShape } from '../helpers.js'

export function polyline (params) {
  const shape = svg.element('path', { d: 'M35 25L65 95L99 17L91 13L65 75L35 5L1 83L9 87Z', ...getSVGShapeAttributes(params) }, toSVGTitleElement(params))

  return setupStandardShape(params, shape)
}
