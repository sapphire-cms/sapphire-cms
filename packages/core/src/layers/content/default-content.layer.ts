import { ContentLayer } from './content.layer';
import {
  Between,
  Check,
  Group,
  Integer,
  Media,
  Number,
  Positive,
  Reference,
  Required,
  RichText,
  Tag,
  Text,
  Date,
  DateTime,
  Time,
  Url,
  Length,
  Pattern,
} from './default';

export class DefaultContentLayer implements ContentLayer {
  public readonly fieldTypeFactories = [
    Text,
    Number,
    Check,
    Tag,
    RichText,
    Reference,
    Group,
    Media,
    Date,
    DateTime,
    Time,
    Url,
  ];
  public readonly fieldValueValidatorFactories = [
    Required,
    Integer,
    Positive,
    Between,
    Length,
    Pattern,
  ];
}
