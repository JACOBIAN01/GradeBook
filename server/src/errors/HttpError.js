export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }

  static badRequest(message) { return new HttpError(400, message); }
  static unauthorized(message = 'Please log in again.') { return new HttpError(401, message); }
  static notFound(message) { return new HttpError(404, message); }
}
