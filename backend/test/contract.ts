import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Ajv, type ValidateFunction } from 'ajv'
import addFormatsModule from 'ajv-formats'
import { expect } from 'vitest'
import { parse } from 'yaml'

type HttpMethod = 'get' | 'post'

interface OpenApiDocument {
  paths: Record<string, Partial<Record<HttpMethod, OpenApiOperation>>>
  components?: { schemas?: Record<string, unknown> }
}

interface OpenApiOperation {
  responses: Record<string, { content?: Record<string, { schema?: unknown }> }>
}

const specPath = fileURLToPath(new URL('../../api/openapi/openapi.yaml', import.meta.url))
const spec = parse(readFileSync(specPath, 'utf8')) as OpenApiDocument

const addFormats = addFormatsModule as unknown as (ajv: Ajv) => void
const ajv = new Ajv({ strict: false, allErrors: true })
addFormats(ajv)
// int32 приходит из TypeSpec и для проверки ответов ничего не добавляет к type: integer.
ajv.addFormat('int32', true)
ajv.addSchema({ $id: 'openapi', components: spec.components ?? {} })

const validators = new Map<string, ValidateFunction>()

function rebase(schema: unknown): unknown {
  return JSON.parse(JSON.stringify(schema).replaceAll('"#/components/', '"openapi#/components/'))
}

/**
 * Сверяет тело ответа со схемой из сгенерированной OpenAPI-спецификации.
 * Падает, если такого маршрута или кода ответа в контракте нет.
 */
export function expectMatchesContract(method: HttpMethod, path: string, status: number, body: unknown): void {
  const key = `${method} ${path} ${status}`
  let validate = validators.get(key)

  if (!validate) {
    const response = spec.paths[path]?.[method]?.responses[String(status)]
    expect(response, `в контракте нет ответа ${key}`).toBeDefined()
    const schema = response?.content?.['application/json']?.schema
    expect(schema, `в контракте нет тела ответа ${key}`).toBeDefined()
    validate = ajv.compile(rebase(schema) as object)
    validators.set(key, validate)
  }

  const valid = validate(body)
  expect(valid, `${key}: ${ajv.errorsText(validate.errors)}`).toBe(true)
}
