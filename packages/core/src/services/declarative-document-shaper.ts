import { failure, Outcome, Program, program, success, SyncOutcome, SyncProgram } from 'defectless';
import { deepClone, UnknownParams } from '../common';
import {
  CapabilityReferenceKey,
  CmsInitializationError,
  DEFAULT_MODULE_NAME,
  ShaperError,
} from '../kernel';
import { DocumentShaper, FieldShaper, FieldShaperFactory } from '../layers';
import {
  DocumentContentInlined,
  DocumentShapingError,
  HydratedContentSchema,
  HydratedFieldSchema,
  RecursiveValue,
  ScalarValue,
  ShaperSchema,
  UnknownFieldShaperError,
} from '../model';

export class DeclarativeDocumentShaper implements DocumentShaper {
  public static create(
    shaperSchema: ShaperSchema,
    contentSchema: HydratedContentSchema,
    fieldShaperFactories: Map<CapabilityReferenceKey, FieldShaperFactory>,
  ): SyncOutcome<DeclarativeDocumentShaper, UnknownFieldShaperError | CmsInitializationError> {
    return program(function* (): SyncProgram<
      DeclarativeDocumentShaper,
      UnknownFieldShaperError | CmsInitializationError
    > {
      const fieldPipelines = new Map<string, FieldShaper[]>();

      for (const fieldPipelineSchema of shaperSchema.fields) {
        const fieldShapers: FieldShaper[] = [];

        for (const fieldShaperSchema of fieldPipelineSchema.shapers) {
          const fieldShaperFactory = fieldShaperFactories.get(fieldShaperSchema.fieldShaper);

          if (!fieldShaperFactory) {
            return failure(new UnknownFieldShaperError(fieldShaperSchema.fieldShaper));
          }

          const parsedParams: UnknownParams = yield Outcome.fromSupplier(
            () => fieldShaperFactory.paramsZodSchema.parse(fieldShaperSchema.params),
            (parsingError) =>
              new CmsInitializationError(
                `Invalid parameters for field shaper ${fieldShaperFactory.ref.key}`,
                parsingError,
              ),
          );

          const shaper = yield Outcome.fromSupplier(
            () => fieldShaperFactory.instance(parsedParams),
            (err) =>
              new CmsInitializationError(
                `Failed to instantiate shaper ${fieldShaperSchema.fieldShaper}`,
                err,
              ),
          );

          fieldShapers.push(shaper);
        }

        fieldPipelines.set(fieldPipelineSchema.source, fieldShapers);
      }

      return success(new DeclarativeDocumentShaper(contentSchema, fieldPipelines));
    });
  }

  private constructor(
    private readonly contentSchema: HydratedContentSchema,
    private readonly fieldPipelines: Map<string, FieldShaper[]>,
  ) {}

  public shapeDocument(
    documentContent: DocumentContentInlined,
  ): Outcome<DocumentContentInlined, DocumentShapingError | ShaperError> {
    return program(function* (): Program<
      DocumentContentInlined,
      DocumentShapingError | ShaperError
    > {
      const shaped: DocumentContentInlined = deepClone(documentContent);

      for (const fieldSchema of this.contentSchema.fields) {
        const fieldValue = shaped[fieldSchema.name];
        shaped[fieldSchema.name] = yield this.shapeField(fieldSchema, fieldValue);
      }

      return shaped;
    }, this);
  }

  private shapeField(
    fieldShema: HydratedFieldSchema,
    fieldValue: RecursiveValue,
  ): Outcome<RecursiveValue, DocumentShapingError | ShaperError> {
    const shapers: FieldShaper[] = this.fieldPipelines.get(fieldShema.name) || [];

    if (!shapers.length) {
      return success(fieldValue);
    }

    if (fieldShema.type.ref.is(DEFAULT_MODULE_NAME, 'group')) {
      return failure(new DocumentShapingError(`Cannot shape group field ${fieldShema.name}`));
    }

    return program(function* (): Program<RecursiveValue, DocumentShapingError | ShaperError> {
      if (Array.isArray(fieldValue) && fieldValue.length) {
        const result: ScalarValue[] = [];

        for (const item of fieldValue) {
          const processedItem: ScalarValue = yield DeclarativeDocumentShaper.processValue(
            item as ScalarValue,
            shapers,
          );
          result.push(processedItem);
        }

        return result;
      } else {
        return DeclarativeDocumentShaper.processValue(fieldValue as ScalarValue, shapers);
      }
    });
  }

  private static processValue(
    value: ScalarValue,
    shapers: FieldShaper[],
  ): Outcome<ScalarValue, DocumentShapingError | ShaperError> {
    return program(function* (): Program<ScalarValue, DocumentShapingError | ShaperError> {
      let processed: ScalarValue = value;
      let processedType: 'string' | 'number' | 'boolean' = typeof value as
        | 'string'
        | 'number'
        | 'boolean';

      for (const shaper of shapers) {
        if (!shaper.forTypes.includes(processedType)) {
          return failure(
            new DocumentShapingError(
              `Shaper ${shaper.ref.key} cannot process value of type ${processedType}`,
            ),
          );
        }

        processed = yield shaper.transform(processed);
        processedType = typeof processed as 'string' | 'number' | 'boolean';
      }

      return processed;
    }, this);
  }
}
