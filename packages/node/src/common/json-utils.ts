import { Outcome } from 'defectless';
import { FsError, JsonParsingError } from './errors';
import { readTextFile } from './fs-utils';

export function parseJson<T>(raw: string): Outcome<T, JsonParsingError> {
  return Outcome.fromFunction(
    JSON.parse,
    (parsingError) => new JsonParsingError(`Failed to parse JSON`, parsingError),
  )(raw);
}

export function loadJson<T>(file: string): Outcome<T, FsError | JsonParsingError> {
  return readTextFile(file).flatMap(parseJson<T>);
}
