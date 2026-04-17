/**
 * Shared base class for all custom exceptions (domain and application).
 */
export abstract class BaseException extends Error {
  public readonly code: string;
  public readonly timestamp: Date;

  constructor(message: string, code?: string) {
    super(message);
    this.name = this.constructor.name;
    this.code = code ?? this.constructor.name;
    this.timestamp = new Date();

    Error.captureStackTrace(this, this.constructor);
  }
}
