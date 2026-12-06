import { assert, is } from '../predicates/index.js'
import { object } from '../utilities/index.js'

function diffValues (oldValue, newValue, path, diffs) {
  if (object.isEqual(oldValue, newValue)) return true
  if (is.array(oldValue) && is.array(newValue) && Object.getPrototypeOf(oldValue) === Object.getPrototypeOf(newValue)) {
    diffArrays(oldValue, newValue, path, diffs)
  } else if (is.plainObject(oldValue) && is.plainObject(newValue) && Object.getPrototypeOf(oldValue) === Object.getPrototypeOf(newValue)) {
    diffObjects(oldValue, newValue, path, diffs)
  } else {
    diffs.updated.push({ path, oldValue, newValue })
  }
  return false
}

function diffArrays (arr1, arr2, path, diffs) {
  const maxLen = Math.max(arr1.length, arr2.length)
  for (let i = 0; i < maxLen; i++) {
    const newPath = `${path}[${i}]`
    const own1 = Object.hasOwn(arr1, i)
    const own2 = Object.hasOwn(arr2, i)
    if (i >= arr1.length || (!own1 && own2)) {
      diffs.extra.push(newPath)
    } else if (i >= arr2.length || (own1 && !own2)) {
      diffs.missing.push(newPath)
    } else if (own1) {
      diffValues(arr1[i], arr2[i], newPath, diffs)
    }
  }
}

function diffObjects (obj1, obj2, path, diffs) {
  for (const [key, value] of Object.entries(obj1)) {
    const newPath = path ? `${path}.${key}` : key
    if (!Object.hasOwn(obj2, key)) {
      diffs.missing.push(newPath)
    } else {
      diffValues(value, obj2[key], newPath, diffs)
    }
  }
  for (const key of Object.keys(obj2)) {
    const newPath = path ? `${path}.${key}` : key
    if (!Object.hasOwn(obj1, key)) {
      diffs.extra.push(newPath)
    }
  }
}

export function compare (obj1, obj2, options = {}) {
  assert.all([
    { value: obj1, validator: v => is.plainObject(v) || is.array(v), message: 'obj1 should be an object or an array' },
    { value: obj2, validator: v => is.plainObject(v) || is.array(v), message: 'obj2 should be an object or an array' }
  ])
  const nObj1 = object.normalize(obj1, options)
  const nObj2 = object.normalize(obj2, options)
  const differences = { missing: [], extra: [], updated: [] }
  const isEqual = diffValues(nObj1, nObj2, '', differences)
  return { isEqual, differences }
}
