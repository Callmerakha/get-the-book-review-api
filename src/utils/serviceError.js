class ServiceError extends Error {
  constructor(statusCode, message, details = []) {
    super(message);
    this.name = 'ServiceError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

module.exports = ServiceError;
