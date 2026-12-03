export abstract class Throwable extends Error {
  public abstract _tag: string;

  protected constructor(message: string, cause?: unknown) {
    super(message, { cause });
  }

  public toJSON(): object {
    return {
      _tag: this._tag,
      message: this.message,
      details: this.cause,
    };
  }
}

type ErrorMatcher<T> = {
  [K in Throwable['_tag']]?: (err: Extract<Throwable, { _tag: K }>) => T;
} & {
  _: (err: Throwable) => T; // fallback
};

export function matchError<T>(err: Throwable, matcher: ErrorMatcher<T>): T {
  const handler = matcher[err._tag as keyof typeof matcher] as ((e: Throwable) => T) | undefined;
  return handler ? handler(err) : matcher._(err);
}

export function concatErrors<T>(
  errors: (Throwable | unknown | Array<unknown> | undefined)[],
  wrapper: new (message: string, cause?: unknown) => T,
): T {
  const definedErrors = errors.flat(Infinity).filter((error) => !!error) as (Throwable | unknown)[];
  const message = definedErrors
    .filter((error) => error instanceof Throwable)
    .map((error) => error.message)
    .join('\n');
  const causes = definedErrors
    .map((error) => {
      return error instanceof Throwable ? error.cause : error;
    })
    .flat(Infinity)
    .filter((cause) => !!cause);

  return new wrapper(message, causes);
}
