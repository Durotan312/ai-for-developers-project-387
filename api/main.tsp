import "@typespec/http";
import "@typespec/openapi";
import "@typespec/openapi3";

using TypeSpec.Http;
using TypeSpec.OpenAPI;

@service(#{ title: "Запись на звонок" })
@info(#{ version: "1.0.0" })
namespace CallCalendar;

@doc("Тип встречи: вид звонка, который предлагает владелец.")
model EventType {
  @doc("Идентификатор, который задаёт владелец.")
  @pattern("^[a-z0-9-]{3,40}$")
  id: string;

  @minLength(1)
  @maxLength(100)
  title: string;

  @maxLength(500)
  description: string;

  @doc("Длительность в минутах: от 15 до 240, кратна 15.")
  @minValue(15)
  @maxValue(240)
  durationMinutes: int32;
}

@doc("Слот: интервал времени, на который гость может записаться. Время в UTC.")
model Slot {
  startAt: utcDateTime;
  endAt: utcDateTime;
}

@doc("Запись: занятый гостем слот конкретного типа встречи.")
model Booking {
  @format("uuid")
  id: string;

  eventTypeId: string;

  @doc("Название типа встречи на момент записи.")
  eventTypeTitle: string;

  startAt: utcDateTime;
  endAt: utcDateTime;

  @minLength(1)
  @maxLength(100)
  guestName: string;

  @format("email")
  guestEmail: string;

  @doc("Тема разговора: что гость хочет обсудить. Отсутствует, если гость её не указал.")
  topic?: string;

  createdAt: utcDateTime;
}

@doc("Данные гостя для создания записи. Конец записи сервер считает по длительности типа встречи.")
model CreateBookingRequest {
  eventTypeId: string;

  @doc("Начало слота.")
  startAt: utcDateTime;

  @minLength(1)
  @maxLength(100)
  guestName: string;

  @format("email")
  guestEmail: string;

  @doc("Тема разговора, необязательная. Пробелы по краям обрезаются, пустой текст означает отсутствие темы. Лимит 500 символов (кодовых точек) относится к тексту после обрезки пробелов.")
  @maxLength(500)
  topic?: string;
}

@doc("Машинный код ошибки.")
enum ErrorCode {
  validation_error,
  event_type_exists,
  event_type_not_found,
  slot_taken,
  slot_unavailable,
}

@doc("Единый формат ошибки API.")
model ApiError {
  code: ErrorCode;

  @doc("Текст для человека на русском.")
  message: string;

  @doc("Ошибки по полям запроса: имя поля и текст ошибки.")
  fields?: Record<string>;
}

@error
@doc("Данные запроса не прошли проверку.")
model ValidationFailed {
  @statusCode statusCode: 400;
  @body body: ApiError;
}

@error
@doc("Тип встречи с таким идентификатором уже есть.")
model EventTypeExists {
  @statusCode statusCode: 409;
  @body body: ApiError;
}

@error
@doc("Типа встречи с таким идентификатором нет.")
model EventTypeNotFound {
  @statusCode statusCode: 404;
  @body body: ApiError;
}

@error
@doc("Время пересекается с существующей записью.")
model SlotTaken {
  @statusCode statusCode: 409;
  @body body: ApiError;
}

@error
@doc("Время не является слотом: вне окна записи, вне рабочих часов, не на сетке стартов или уже прошло.")
model SlotUnavailable {
  @statusCode statusCode: 422;
  @body body: ApiError;
}

@route("/api/event-types")
@tag("Типы встреч")
interface EventTypes {
  @doc("Список типов встреч.")
  @operationId("listEventTypes")
  @get
  list(): EventType[];

  @doc("Владелец создаёт тип встречи.")
  @operationId("createEventType")
  @post
  create(@body body: EventType): {
    @statusCode statusCode: 201;
    @body body: EventType;
  } | ValidationFailed | EventTypeExists;

  @doc("Один тип встречи.")
  @operationId("getEventType")
  @get
  @route("{id}")
  read(@path id: string): EventType | EventTypeNotFound;

  @doc("Свободные слоты типа встречи в окне записи, по возрастанию времени начала.")
  @operationId("listSlots")
  @get
  @route("{id}/slots")
  slots(@path id: string): Slot[] | EventTypeNotFound;
}

@route("/api/bookings")
@tag("Записи")
interface Bookings {
  @doc("Предстоящие записи всех типов встреч для владельца, по возрастанию времени начала.")
  @operationId("listBookings")
  @get
  list(): Booking[];

  @doc("Гость создаёт запись на свободный слот.")
  @operationId("createBooking")
  @post
  create(@body body: CreateBookingRequest): {
    @statusCode statusCode: 201;
    @body body: Booking;
  } | ValidationFailed | EventTypeNotFound | SlotTaken | SlotUnavailable;
}
