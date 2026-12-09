import { Throwable } from '../common';

export class CmsInitializationError extends Throwable {
  public readonly _tag = 'CmsInitializationError';

  constructor(message: string, cause?: unknown) {
    super(message, cause);
  }
}

export class AuthorizationError extends Throwable {
  public readonly _tag = 'AuthorizationError';

  constructor(message: string, cause?: unknown) {
    super(message, cause);
  }
}

export abstract class OuterError extends Throwable {
  public abstract _tag: string;

  protected constructor(message: string, cause?: unknown) {
    super(message, cause);
  }

  public wrapIn<T extends OuterError>(errorClass: new (message: string, cause?: unknown) => T): T {
    return new errorClass(this.message, this);
  }
}

export class BootstrapError extends OuterError {
  public readonly _tag = 'BootstrapError';

  constructor(message: string, cause?: unknown) {
    super(message, cause);
  }
}

export class PersistenceError extends OuterError {
  public readonly _tag = 'PersistenceError';

  constructor(message: string, cause?: unknown) {
    super(message, cause);
  }
}

export class MediaError extends OuterError {
  public readonly _tag = 'MediaError';

  constructor(message: string, cause?: unknown) {
    super(message, cause);
  }
}

export class RenderError extends OuterError {
  public readonly _tag = 'RenderError';

  constructor(message: string, cause?: unknown) {
    super(message, cause);
  }
}

export class DeliveryError extends OuterError {
  public readonly _tag = 'DeliveryError';

  constructor(message: string, cause?: unknown) {
    super(message, cause);
  }
}

export class PlatformError extends OuterError {
  public readonly _tag = 'PlatformError';

  constructor(message: string, cause?: unknown) {
    super(message, cause);
  }
}

export class SecurityError extends OuterError {
  public readonly _tag = 'SecurityError';

  constructor(message: string, cause?: unknown) {
    super(message, cause);
  }
}

export class ShaperError extends OuterError {
  public readonly _tag = 'ShaperError';

  constructor(message: string, cause?: unknown) {
    super(message, cause);
  }
}
