import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

export async function buildKnowledge (siteConfig) {
  const documents = await Promise.all(
    siteConfig.pages.map(async page => ({
      id: page,
      content: await readFile(
        path.join(siteConfig.srcDir, page),
        'utf8'
      )
    }))
  )
  const knowledge = {
    version: 1,
    name: 'common-ekosystem',
    documents
  }
  await writeFile(
    path.join(siteConfig.outDir, 'knowledge.json'),
    JSON.stringify(knowledge)
  )
}