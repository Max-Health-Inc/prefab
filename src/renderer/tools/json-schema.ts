/**
 * JSON Schema (2020-12 core keywords) validation for app tool arguments.
 *
 * Interpreted, so it runs under a CSP without `unsafe-eval`, and it never
 * coerces: a string "1" does not satisfy `{ "type": "integer" }`. References
 * resolve against the root schema's `$defs` and `definitions`. Keywords it does
 * not know, including `format`, are annotations and always pass.
 */

import { isRecord } from '../../core/guards.js'
import { stringifyValue } from '../../core/stringify.js'

type Schema = Record<string, unknown> | boolean

interface Walk {
  root: Record<string, unknown>
  errors: string[]
  refs: number
}

const MAX_REF_DEPTH = 64

/** Every violation of `schema` by `value`, each as `<instance location>: <reason>`. Empty when valid. */
export function validateJsonSchema(schema: unknown, value: unknown): string[] {
  const root = isRecord(schema) ? schema : {}
  const walk: Walk = { root, errors: [], refs: 0 }
  check(isRecord(schema) || typeof schema === 'boolean' ? schema : {}, value, '', walk)
  return walk.errors
}

function check(schema: Schema, value: unknown, at: string, walk: Walk): void {
  if (schema === true) return
  if (schema === false) {
    walk.errors.push(`${at || '/'}: no value is allowed here`)
    return
  }
  const fail = (reason: string): void => { walk.errors.push(`${at || '/'}: ${reason}`) }
  if (typeof schema.$ref === 'string') checkRef(schema.$ref, value, at, walk)
  checkType(schema, value, fail)
  if (Array.isArray(schema.enum) && !schema.enum.some(option => deepEqual(option, value))) {
    fail(`must be one of ${JSON.stringify(schema.enum)}`)
  }
  if ('const' in schema && !deepEqual(schema.const, value)) fail(`must equal ${JSON.stringify(schema.const)}`)
  if (typeof value === 'number') checkNumber(schema, value, fail)
  if (typeof value === 'string') checkString(schema, value, fail)
  if (Array.isArray(value)) checkArray(schema, value, at, walk, fail)
  else if (isRecord(value)) checkObject(schema, value, at, walk, fail)
  checkCombinators(schema, value, at, walk, fail)
}

function checkRef(ref: string, value: unknown, at: string, walk: Walk): void {
  const target = resolveRef(walk.root, ref)
  if (target === undefined) {
    walk.errors.push(`${at || '/'}: unresolvable reference ${ref}`)
    return
  }
  if (++walk.refs > MAX_REF_DEPTH) {
    walk.errors.push(`${at || '/'}: reference depth exceeded at ${ref}`)
    return
  }
  check(target, value, at, walk)
  walk.refs--
}

function resolveRef(root: Record<string, unknown>, ref: string): Schema | undefined {
  if (ref === '#') return root
  if (!ref.startsWith('#/')) return undefined
  let node: unknown = root
  for (const raw of ref.slice(2).split('/')) {
    const key = decodeURIComponent(raw).replace(/~1/g, '/').replace(/~0/g, '~')
    if (!isRecord(node) || !Object.hasOwn(node, key)) return undefined
    node = node[key]
  }
  return isRecord(node) || typeof node === 'boolean' ? node : undefined
}

function typeOf(value: unknown): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  if (typeof value === 'number') return Number.isInteger(value) ? 'integer' : 'number'
  return typeof value
}

function checkType(schema: Record<string, unknown>, value: unknown, fail: (reason: string) => void): void {
  const declared = schema.type
  if (declared === undefined) return
  const types = Array.isArray(declared) ? declared : [declared]
  const actual = typeOf(value)
  const matches = types.some(t => t === actual || (t === 'number' && actual === 'integer'))
  if (!matches) fail(`must be ${types.map(t => stringifyValue(t)).join(' or ')}, got ${actual}`)
}

function checkNumber(schema: Record<string, unknown>, value: number, fail: (reason: string) => void): void {
  const { minimum, maximum, exclusiveMinimum, exclusiveMaximum, multipleOf } = schema
  if (typeof minimum === 'number' && value < minimum) fail(`must be >= ${String(minimum)}`)
  if (typeof maximum === 'number' && value > maximum) fail(`must be <= ${String(maximum)}`)
  if (typeof exclusiveMinimum === 'number' && value <= exclusiveMinimum) fail(`must be > ${String(exclusiveMinimum)}`)
  if (typeof exclusiveMaximum === 'number' && value >= exclusiveMaximum) fail(`must be < ${String(exclusiveMaximum)}`)
  if (typeof multipleOf === 'number' && multipleOf > 0) {
    const quotient = value / multipleOf
    if (Math.abs(quotient - Math.round(quotient)) > 1e-9) fail(`must be a multiple of ${String(multipleOf)}`)
  }
}

function checkString(schema: Record<string, unknown>, value: string, fail: (reason: string) => void): void {
  const length = Array.from(value).length
  if (typeof schema.minLength === 'number' && length < schema.minLength) fail(`must have at least ${String(schema.minLength)} characters`)
  if (typeof schema.maxLength === 'number' && length > schema.maxLength) fail(`must have at most ${String(schema.maxLength)} characters`)
  if (typeof schema.pattern === 'string' && !new RegExp(schema.pattern, 'u').test(value)) fail(`must match ${schema.pattern}`)
}

function checkArray(schema: Record<string, unknown>, value: unknown[], at: string, walk: Walk, fail: (reason: string) => void): void {
  if (typeof schema.minItems === 'number' && value.length < schema.minItems) fail(`must have at least ${String(schema.minItems)} items`)
  if (typeof schema.maxItems === 'number' && value.length > schema.maxItems) fail(`must have at most ${String(schema.maxItems)} items`)
  if (schema.uniqueItems === true && value.some((item, i) => value.findIndex(other => deepEqual(other, item)) !== i)) fail('must not contain duplicate items')
  const prefix = Array.isArray(schema.prefixItems) ? schema.prefixItems.filter(isSchema) : []
  prefix.forEach((itemSchema, i) => { if (i < value.length) check(itemSchema, value[i], `${at}/${String(i)}`, walk) })
  const rest = isSchema(schema.items) ? schema.items : undefined
  if (rest !== undefined) {
    for (let i = prefix.length; i < value.length; i++) check(rest, value[i], `${at}/${String(i)}`, walk)
  }
  if (isSchema(schema.contains)) {
    const contains = schema.contains
    const count = value.filter(item => validateBranch(contains, item, walk)).length
    const min = typeof schema.minContains === 'number' ? schema.minContains : 1
    if (count < min) fail(`must contain at least ${String(min)} matching item(s)`)
    if (typeof schema.maxContains === 'number' && count > schema.maxContains) fail(`must contain at most ${String(schema.maxContains)} matching item(s)`)
  }
}

function checkObject(schema: Record<string, unknown>, value: Record<string, unknown>, at: string, walk: Walk, fail: (reason: string) => void): void {
  const keys = Object.keys(value)
  if (typeof schema.minProperties === 'number' && keys.length < schema.minProperties) fail(`must have at least ${String(schema.minProperties)} properties`)
  if (typeof schema.maxProperties === 'number' && keys.length > schema.maxProperties) fail(`must have at most ${String(schema.maxProperties)} properties`)
  if (Array.isArray(schema.required)) {
    for (const key of schema.required) {
      if (typeof key === 'string' && !Object.hasOwn(value, key)) fail(`missing required property ${key}`)
    }
  }
  const properties = isRecord(schema.properties) ? schema.properties : {}
  const patterns = isRecord(schema.patternProperties) ? Object.entries(schema.patternProperties) : []
  for (const key of keys) {
    const path = `${at}/${key.replace(/~/g, '~0').replace(/\//g, '~1')}`
    let matched = false
    const own = properties[key]
    if (Object.hasOwn(properties, key) && isSchema(own)) {
      matched = true
      check(own, value[key], path, walk)
    }
    for (const [pattern, patternSchema] of patterns) {
      if (isSchema(patternSchema) && new RegExp(pattern, 'u').test(key)) {
        matched = true
        check(patternSchema, value[key], path, walk)
      }
    }
    if (!matched && schema.additionalProperties !== undefined) {
      if (schema.additionalProperties === false) fail(`unexpected property ${key}`)
      else if (isSchema(schema.additionalProperties)) check(schema.additionalProperties, value[key], path, walk)
    }
    if (isSchema(schema.propertyNames)) check(schema.propertyNames, key, path, walk)
  }
  checkDependencies(schema, value, keys, at, walk, fail)
}

function checkDependencies(schema: Record<string, unknown>, value: Record<string, unknown>, keys: string[], at: string, walk: Walk, fail: (reason: string) => void): void {
  const required = isRecord(schema.dependentRequired) ? schema.dependentRequired : {}
  for (const [key, needs] of Object.entries(required)) {
    if (!keys.includes(key) || !Array.isArray(needs)) continue
    for (const need of needs) {
      if (typeof need === 'string' && !Object.hasOwn(value, need)) fail(`property ${key} requires ${need}`)
    }
  }
  const schemas = isRecord(schema.dependentSchemas) ? schema.dependentSchemas : {}
  for (const [key, dependent] of Object.entries(schemas)) {
    if (keys.includes(key) && isSchema(dependent)) check(dependent, value, at, walk)
  }
}

function checkCombinators(schema: Record<string, unknown>, value: unknown, at: string, walk: Walk, fail: (reason: string) => void): void {
  const branches = (key: string): Schema[] => Array.isArray(schema[key]) ? schema[key].filter(isSchema) : []
  for (const branch of branches('allOf')) check(branch, value, at, walk)
  const anyOf = branches('anyOf')
  if (anyOf.length > 0 && !anyOf.some(branch => validateBranch(branch, value, walk))) fail('must match at least one schema in anyOf')
  const oneOf = branches('oneOf')
  if (oneOf.length > 0) {
    const matches = oneOf.filter(branch => validateBranch(branch, value, walk)).length
    if (matches !== 1) fail(`must match exactly one schema in oneOf, matched ${String(matches)}`)
  }
  if (isSchema(schema.not) && validateBranch(schema.not, value, walk)) fail('must not match the schema in not')
  if (isSchema(schema.if)) {
    const next = validateBranch(schema.if, value, walk) ? schema.then : schema.else
    if (isSchema(next)) check(next, value, at, walk)
  }
}

function validateBranch(schema: Schema, value: unknown, walk: Walk): boolean {
  const branch: Walk = { root: walk.root, errors: [], refs: walk.refs }
  check(schema, value, '', branch)
  return branch.errors.length === 0
}

function isSchema(value: unknown): value is Schema {
  return isRecord(value) || typeof value === 'boolean'
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((item, i) => deepEqual(item, b[i]))
  if (isRecord(a) && isRecord(b)) {
    const keys = Object.keys(a)
    return keys.length === Object.keys(b).length && keys.every(key => Object.hasOwn(b, key) && deepEqual(a[key], b[key]))
  }
  return false
}
