/**
 * Custom Error Class for consistent API error responses
 * Usage: throw new AppError('User not found', 404)
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true; // Distinguish from programming errors
    Error.captureStackTrace(this, this.constructor);
  }
}

export default AppError;
