export type ErrorCode =
  | 'validation_error'
  | 'event_type_exists'
  | 'event_type_not_found'
  | 'slot_taken'
  | 'slot_unavailable'

export interface ApiErrorBody {
  code: ErrorCode
  message: string
  fields?: Record<string, string>
}

export class ApiError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: ErrorCode,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message)
  }

  toBody(): ApiErrorBody {
    return {
      code: this.code,
      message: this.message,
      ...(this.fields ? { fields: this.fields } : {}),
    }
  }
}

export function validationError(fields: Record<string, string>): ApiError {
  return new ApiError(400, 'validation_error', 'Проверьте данные запроса.', fields)
}
