import { svg } from '../../../utilities/svg.js'
import { getSVGShapeAttributes, toSVGTitleElement } from '../to-svg.js'
import { computeShapeSize, setupStandardShape } from '../helpers.js'

function computeDiamondSize (params) {
  return computeShapeSize(params, 2.2)
}

export function diamond (params) {
  const shape = svg.element('polygon', { points: '50 0, 100 50, 50 100, 0 50', ...getSVGShapeAttributes(params) }, toSVGTitleElement(params))
  return setupStandardShape(params, shape, computeDiamondSize)
}
