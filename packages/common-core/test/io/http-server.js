import { createServer } from 'node:http'
import { once } from 'node:events'

export function useHttpServer () {
  let server
  let url

  beforeEach(async () => {
    server = createServer()
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    url = new URL(`http://127.0.0.1:${server.address().port}/`)
  })

  afterEach(async () => {
    await new Promise(resolve => server.close(resolve))
  })

  function respond (body, type) {
    server.once('request', (req, res) => {
      if (type) res.setHeader('Content-Type', type)
      res.end(body)
    })
  }

  return { respond, get url () { return url } }
}
