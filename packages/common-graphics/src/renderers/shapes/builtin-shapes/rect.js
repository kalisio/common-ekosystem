import { svg } from '../../../utilities/svg.js'
import { getSVGShapeAttributes, toSVGTitleElement } from '../to-svg.js'
import { computeShapeSize, setupStandardShape } from '../helpers.js'

function computeRectSize (params) {
  return computeShapeSize(params, 1.8)
}

export function rect (params) {
  const shape = svg.element('rect', { x: 0, y: 0, width: 100, height: 100, ...getSVGShapeAttributes(params) }, toSVGTitleElement(params))
  return setupStandardShape(params, shape, computeRectSize)
}

export function roundedRect (params) {
  const shape = svg.element('rect', { x: 0, y: 0, width: 100, height: 100, rx: 20, ry: 20, ...getSVGShapeAttributes(params) }, toSVGTitleElement(params))
  return setupStandardShape(params, shape, computeRectSize)
}
