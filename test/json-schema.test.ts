import { describe, it, expect } from 'bun:test'
import Ajv2020 from 'ajv/dist/2020'
import { validateJsonSchema } from '../src/renderer/tools/json-schema'

const ajv = new Ajv2020({ strict: false, validateFormats: false })

const COUNTER = {
  type: 'object',
  properties: {
    amount: { type: 'integer', minimum: 1, maximum: 10 },
    label: { type: 'string', minLength: 2, pattern: '^[a-z]+$' },
    options: { $ref: '#/$defs/Options' },
  },
  required: ['amount'],
  additionalProperties: false,
  $defs: {
    Options: { type: 'object', properties: { step: { type: 'number', multipleOf: 0.5 } }, required: ['step'] },
  },
}

const CASES: [string, Record<string, unknown> | boolean, unknown[]][] = [
  ['nested refs and numeric bounds', COUNTER, [
    { amount: 1 }, { amount: 10, label: 'ab' }, { amount: 0 }, { amount: 11 }, { amount: 1.5 }, { amount: '1' },
    {}, { amount: 1, extra: true }, { amount: 1, label: 'A1' }, { amount: 1, label: 'a' },
    { amount: 1, options: { step: 1.5 } }, { amount: 1, options: { step: 1.2 } }, { amount: 1, options: {} }, null, [],
  ]],
  ['combinators', {
    anyOf: [{ type: 'string' }, { type: 'number', exclusiveMinimum: 0 }],
    not: { const: 'forbidden' },
  }, ['x', 1, 0, -1, 'forbidden', null, true]],
  ['oneOf and if/then/else', {
    type: 'object',
    oneOf: [{ required: ['a'] }, { required: ['b'] }],
    if: { properties: { kind: { const: 'big' } }, required: ['kind'] },
    then: { properties: { size: { minimum: 100 } } },
    else: { properties: { size: { maximum: 10 } } },
  }, [{ a: 1 }, { b: 1 }, { a: 1, b: 2 }, {}, { a: 1, kind: 'big', size: 50 }, { a: 1, kind: 'big', size: 200 }, { b: 1, size: 20 }]],
  ['arrays', {
    type: 'array',
    prefixItems: [{ type: 'string' }],
    items: { type: 'integer' },
    minItems: 1,
    maxItems: 3,
    uniqueItems: true,
    contains: { const: 7 },
  }, [['a', 7], ['a', 7, 7], [1, 7], ['a'], ['a', 7, 8, 9], [], ['a', 7.5, 7]]],
  ['object keywords', {
    type: 'object',
    patternProperties: { '^x-': { type: 'string' } },
    propertyNames: { maxLength: 5 },
    additionalProperties: { type: 'number' },
    dependentRequired: { a: ['b'] },
    minProperties: 1,
    maxProperties: 3,
  }, [{ 'x-a': 's' }, { 'x-a': 1 }, { n: 1 }, { n: 's' }, { toolong: 1 }, { a: 1 }, { a: 1, b: 2 }, {}, { a: 1, b: 2, c: 3, d: 4 }]],
  ['enums, nulls and type lists', {
    type: ['string', 'null'],
    enum: ['red', 'green', null],
  }, ['red', null, 'blue', 1]],
  ['unicode length counts code points', { type: 'string', maxLength: 2 }, ['ab', '😀😀', 'abc', '😀😀😀']],
  ['boolean schemas', false, [1, null]],
  ['empty schema accepts anything', {}, [1, 'x', null, { a: 1 }]],
]

describe('validateJsonSchema agrees with Ajv on JSON Schema 2020-12', () => {
  for (const [title, schema, values] of CASES) {
    it(title, () => {
      const check = ajv.compile(schema)
      for (const value of values) {
        const expected = check(value)
        expect({ value, valid: validateJsonSchema(schema, value).length === 0 }).toEqual({ value, valid: expected })
      }
    })
  }
})

describe('validateJsonSchema messages', () => {
  it('names the instance location and the reason', () => {
    expect(validateJsonSchema(COUNTER, { amount: 0, extra: 1 })).toEqual([
      '/amount: must be >= 1',
      '/: unexpected property extra',
    ])
  })

  it('never coerces strings into numbers', () => {
    expect(validateJsonSchema({ type: 'integer' }, '1')).toEqual(['/: must be integer, got string'])
  })

  it('reports an unresolvable reference instead of passing it', () => {
    expect(validateJsonSchema({ $ref: '#/$defs/Missing' }, 1)).toEqual(['/: unresolvable reference #/$defs/Missing'])
  })

  it('stops a self-referencing schema instead of recursing forever', () => {
    expect(validateJsonSchema({ $defs: { Loop: { $ref: '#/$defs/Loop' } }, $ref: '#/$defs/Loop' }, 1)[0]).toContain('reference depth exceeded')
  })
})
