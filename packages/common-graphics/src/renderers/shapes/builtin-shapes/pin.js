import { svg } from '../../../utilities/svg.js'
import { getSVGShapeAttributes, toSVGTitleElement } from '../to-svg.js'
import { computeShapeSize, setDefaultOverlayTransform, setupStandardShape } from '../helpers.js'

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

// The head of a round pin is a circle when the width of the pin is 4/7 of its height,
// which is thus the default aspect ratio when the size is computed from the radius
function computeRoundPinSize (params) {
  return computeShapeSize({ aspectRatio: 4 / 7, ...params }, 2)
}

// Pin with a round head and a thin tail, overlays are moved by default into its head
export function roundPin (params) {
  const shape = svg.element('path', {
    d: 'M50 100C50 100 32 58.88 14.29 48.58C5.47 43.42 0 36.38 0 28.58C0 12.79 22.45 0 50 0C77.55 0 100 12.79 100 28.58C100 36.38 94.53 43.42 85.71 48.58C68 58.88 50 100 50 100Z',
    ...getSVGShapeAttributes(params)
  }, toSVGTitleElement(params))
  return {
    ...setDefaultOverlayTransform(setupStandardShape(params, shape, computeRoundPinSize), { translate: [0, -21.42] }),
    anchor: 'bottom-center'
  }
}
