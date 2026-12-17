import { is, assert } from '../predicates/index.js'
import { Requester } from '../primitives/requester.js'

export function request (url, options = {}) {
  assert.that(url, is.fetchableUrl, 'url must be a valid url')
  const client = new Requester(options)
  return {

    get url () {
      return url
    },

    get signal () {
      return client.signal
    },

    get aborted () {
      return client.aborted
    },

    abort (reason) {
      client.abort(reason)
    },

    fetch (options = {}) {
      return client.fetch(url, options)
    }

  }
}
