import { svg } from '../../../utilities/svg.js'
import { getSVGShapeAttributes, toSVGTitleElement } from '../to-svg.js'
import { computeShapeSize, setupStandardShape } from '../helpers.js'

function computeTriangleSize (params) {
  return computeShapeSize(params, 1.8)
}

export function triangle (params) {
  const shape = svg.element('polygon', { points: '50 0, 100 100, 0 100', ...getSVGShapeAttributes(params) }, toSVGTitleElement(params))

  return {
    ...setupStandardShape(params, shape, computeTriangleSize),
    icon: {
      classes: params.icon?.classes,
      transform: {
        translate: [50, 50]
      }
    }
  }
}

export function triangleDown (params) {
  return triangle({
    ...params,
    transform: {
      rotate: [180, 50, 50]
    }
  })
}

export function triangleRight (params) {
  return triangle({
    ...params,
    transform: {
      rotate: [90, 50, 50]
    }
  })
}

export function triangleLeft (params) {
  return triangle({
    ...params,
    transform: {
      rotate: [270, 50, 50]
    }
  })
}
