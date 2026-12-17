/** Ответы в форме, которую возвращает сгенерированный клиент. */
const request = new Request('http://localhost')

export function ok<T>(data: T) {
  return { data, error: undefined, request, response: new Response() }
}

export function fail<E>(error: E, status: number) {
  return { data: undefined, error, request, response: new Response(null, { status }) }
}
