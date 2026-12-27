import { describe, it, expect } from 'bun:test'
import { PrefabApp } from '../src/app'
import { Column } from '../src/components/layout'
import { Heading, Text } from '../src/components/typography'
import { leanResult } from '../src/mcp/result'
import { PREFAB_VIEW_META_KEY } from '../src/core/version'
import { extractPrefabPayload, toolResultData } from '../src/renderer/tools/result'

function bigApp(rows: number): PrefabApp {
  return new PrefabApp({
    view: Column({ children: [Heading('Board'), ...Array.from({ length: rows }, (_, i) => Text(`row ${i}`))] }),
    state: { turn: 'w' },
  })
}

function modelText(result: { content: unknown[] }): string {
  return JSON.stringify(result.content)
}

describe('lean view results', () => {
  it('gives the model only the summary and carries the view in _meta', () => {
    const app = bigApp(64)
    const result = app.toMcpResult({ summary: 'Board shown. White to move.' })
    expect(result.content).toEqual([{ type: 'text', text: 'Board shown. White to move.' }])
    expect(result.structuredContent).toBeUndefined()
    expect(result._meta?.[PREFAB_VIEW_META_KEY]).toEqual(app.toJSON())
  })

  it('sends facts as structuredContent and as the model text when there is no summary', () => {
    const facts = { gameId: 'g1', turn: 'w' }
    const result = bigApp(8).toMcpResult({ facts })
    expect(result.structuredContent).toEqual(facts)
    expect(result.content).toEqual([{ type: 'text', text: JSON.stringify(facts) }])
  })

  it('also serializes the facts into a text block after the summary', () => {
    const facts = { gameId: 'g1', turn: 'w' }
    const result = bigApp(8).toMcpResult({ summary: 'White to move.', facts })
    expect(result.content).toEqual([
      { type: 'text', text: 'White to move.' },
      { type: 'text', text: JSON.stringify(facts) },
    ])
    expect(result.structuredContent).toEqual(facts)
  })

  it('names its _meta key with a reverse-DNS prefix', () => {
    expect(PREFAB_VIEW_META_KEY).toBe('tech.maxhealth.prefab/view')
    expect(PREFAB_VIEW_META_KEY).toMatch(/^[a-zA-Z]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z]([a-zA-Z0-9-]*[a-zA-Z0-9])?)+\/[a-zA-Z0-9]([a-zA-Z0-9._-]*[a-zA-Z0-9])?$/)
  })

  it('keeps what the model reads independent of the view size', () => {
    const small = bigApp(1).toMcpResult({ summary: 'ok', facts: { n: 1 } })
    const large = bigApp(500).toMcpResult({ summary: 'ok', facts: { n: 1 } })
    expect(modelText(large)).toBe(modelText(small))
    expect(JSON.stringify(large.structuredContent)).toBe(JSON.stringify(small.structuredContent))
  })

  it('leaves the default result unchanged', () => {
    const app = bigApp(2)
    const result = app.toMcpResult()
    expect(result.structuredContent).toEqual(app.toJSON())
    expect(result.content[0]?.text).toBe(JSON.stringify(app.toJSON()))
  })

  it('flags errors', () => {
    expect(leanResult({}, { summary: 'failed', isError: true }).isError).toBe(true)
  })

  it('lets the renderer find the view in _meta and hands onSuccess the facts', () => {
    const app = bigApp(3)
    const result = app.toMcpResult({ summary: 'shown', facts: { turn: 'b' } })
    expect(extractPrefabPayload(result)).toEqual(app.toJSON())
    expect(toolResultData(result)).toEqual({ turn: 'b' })
  })
})
