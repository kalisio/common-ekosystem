import { ensure, is } from '@kalisio/common-core/predicates'
import { svg } from '../../../utilities/svg.js'
import { getSVGShapeAttributes, toSVGTitleElement } from '../to-svg.js'
import { computeShapeSize, renderCacheKey, setupStandardShape } from '../helpers.js'

function computeStarSize (params) {
  return computeShapeSize(params, 2.3)
}

export function star (params = {}) {
  const { branches = 5, innerRadiusRatio = 0.4 } = params
  ensure.all([
    { value: branches, validator: value => is.integer(value) && value >= 3, message: 'branches must be an integer greater than or equal to 3' },
    { value: innerRadiusRatio, validator: value => is.inRangeExclusive(value, 0, 1), message: 'innerRadiusRatio must be a number strictly between 0 and 1' }
  ])

  const center = 50
  const outerRadius = 50
  const innerRadius = outerRadius * innerRadiusRatio
  const angleStep = Math.PI / branches
  const vertices = Array.from({ length: 2 * branches }, (_, index) => {
    const radius = index % 2 === 0 ? outerRadius : innerRadius
    const angle = index * angleStep
    const x = Number((center + radius * Math.sin(angle)).toFixed(6))
    const y = Number((center - radius * Math.cos(angle)).toFixed(6))
    return `${x} ${y}`
  })
  const d = `M${vertices.join(' L')} Z`
  const shape = svg.element('path', { d, ...getSVGShapeAttributes(params) }, toSVGTitleElement(params))
  return {
    ...setupStandardShape(params, shape, computeStarSize),
    [renderCacheKey]: is.nonEmptyString(params.key) ? JSON.stringify(['star', params.key, branches, innerRadiusRatio]) : undefined
  }
}

export function star3 (params) {
  return star({ ...params, branches: 3 })
}

export function star4 (params) {
  return star({ ...params, branches: 4 })
}

export function star5 (params) {
  return star({ ...params, branches: 5 })
}

export function star6 (params) {
  return star({ ...params, branches: 6 })
}

export function star8 (params) {
  const { innerRadiusRatio = 0.5 } = params ?? {}
  return star({ ...params, branches: 8, innerRadiusRatio })
}
