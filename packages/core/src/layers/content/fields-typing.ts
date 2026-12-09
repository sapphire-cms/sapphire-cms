import { z } from 'zod/mini';
import {
  buildParamsSchema,
  IValidator,
  ParamDef,
  ParamTypes,
  UnknownParamDefs,
  UnknownParams,
  UnknownParamType,
  ValidationResult,
} from '../../common';
import { asId, CapabilityReference, ModuleReference } from '../../kernel';
import { IFieldType } from '../../model';
import {
  FieldTypeMetadata,
  SapphireFieldTypeClass,
  UnknownSapphireFieldTypeClass,
} from './fields-typing.types';

const FieldTypeRegistry = new WeakMap<
  UnknownSapphireFieldTypeClass,
  FieldTypeMetadata<keyof ParamTypes, UnknownParamDefs>
>();

export function SapphireFieldType<
  TCastTo extends keyof ParamTypes,
  TParamDefs extends readonly ParamDef[],
>(config: {
  name: string;
  castTo: TCastTo;
  indexable: boolean;
  params: TParamDefs;
  example?: string;
}): (target: SapphireFieldTypeClass<TCastTo, TParamDefs>) => void {
  return (target) => {
    FieldTypeRegistry.set(target, config);
  };
}

function getFieldTypeMetadataFromClass(
  target: UnknownSapphireFieldTypeClass,
): FieldTypeMetadata<keyof ParamTypes, UnknownParamDefs> | undefined {
  return FieldTypeRegistry.get(target);
}

export class FieldType implements IFieldType {
  constructor(
    private readonly moduleRef: ModuleReference,
    private readonly metadata: FieldTypeMetadata<keyof ParamTypes, UnknownParamDefs>,
    public readonly params: UnknownParams,
    private readonly instance: IValidator<UnknownParamType>,
  ) {}

  public get ref(): CapabilityReference {
    return this.moduleRef.withCapability(asId(this.metadata.name));
  }

  public get castTo(): 'string' | 'number' | 'boolean' {
    return this.metadata.castTo as 'string' | 'number' | 'boolean';
  }

  public get example(): string | undefined {
    return this.metadata.example;
  }

  public get indexable(): boolean {
    return this.metadata.indexable;
  }

  public validate(value: UnknownParamType): ValidationResult {
    return this.instance.validate(value);
  }
}

export class FieldTypeFactory {
  private readonly metadata: FieldTypeMetadata<keyof ParamTypes, UnknownParamDefs>;

  constructor(
    private readonly moduleRef: ModuleReference,
    private readonly fieldTypeClass: UnknownSapphireFieldTypeClass,
  ) {
    this.metadata = getFieldTypeMetadataFromClass(fieldTypeClass)!;
  }

  public get ref(): CapabilityReference {
    return this.moduleRef.withCapability(asId(this.metadata.name));
  }

  public get castTo(): 'string' | 'number' | 'boolean' {
    return this.metadata.castTo as 'string' | 'number' | 'boolean';
  }

  public get params(): UnknownParamDefs {
    return this.metadata.params;
  }

  public get example(): string | undefined {
    return this.metadata.example;
  }

  public get paramsZodSchema(): z.ZodMiniType<UnknownParams> {
    return buildParamsSchema(this.metadata.params) as z.ZodMiniType<UnknownParams>;
  }

  public instance(params: UnknownParams): FieldType {
    return new FieldType(
      this.moduleRef,
      this.metadata,
      params,
      new this.fieldTypeClass(params as never) as IValidator<UnknownParamType>,
    );
  }
}
