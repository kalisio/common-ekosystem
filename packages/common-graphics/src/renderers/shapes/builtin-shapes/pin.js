import { svg } from '../../../utilities/svg.js'
import { getSVGShapeAttributes, toSVGTitleElement } from '../to-svg.js'
import { setDefaultOverlayTransform, setupStandardShape } from '../helpers.js'

// Overlays are moved by default into the head of the pin
export function markerPin (params) {
  const shape = svg.element('path', {
    d: 'M50 98C50 98 2 70 2 36C2 18 23 2 50 2C77 2 98 18 98 36C98 70 50 98 50 98Z',
    ...getSVGShapeAttributes(params)
  }, toSVGTitleElement(params))
  return {
    ...setDefaultOverlayTransform(setupStandardShape(params, shape), { translate: [0, -14] }),
    anchor: 'bottom-center'
  }
}

export function squarePin (params) {
  const shape = svg.element('path', {
    d: 'M4 16 Q 4 4 16 4 L 84 4 Q 96 4 96 16 L 96 64 Q 96 76 84 76 L 64 76 L 50 96 L 36 76 L 16 76 Q 4 76 4 64Z',
    ...getSVGShapeAttributes(params)
  }, toSVGTitleElement(params))
  return {
    ...setDefaultOverlayTransform(setupStandardShape(params, shape), { translate: [0, -10] }),
    anchor: 'bottom-center'
  }
}
