import { svg } from '../../utilities/svg.js'
import { getSVGShapeAttributes, toSVGTitleElement } from '../renderers/to-svg.js'
import { setupStandardShape } from '../helpers.js'

function computeDiamondSize (params) {
  if (params.size) return { width: params.size[0], height: params.size[1] }
  if (params.radius) return { width: params.radius * 2.2, height: params.radius * 2.2 }
  return { width: 50, height: 50 }
}

export function diamond (params) {
  const shape = svg.element('polygon', { points: '50 0, 100 50, 50 100, 0 50', ...getSVGShapeAttributes(params) }, toSVGTitleElement(params))
  return setupStandardShape(params, shape, computeDiamondSize)
}
