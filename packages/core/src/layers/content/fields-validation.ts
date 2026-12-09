import { z } from 'zod/mini';
import {
  UnknownParamType,
  IValidator,
  ParamDef,
  ParamTypes,
  UnknownParamDefs,
  UnknownParams,
  ValidationResult,
  buildParamsSchema,
} from '../../common';
import { asId, CapabilityReference, ModuleReference } from '../../kernel';
import { IFieldValidator } from '../../model';
import {
  FieldValidatorMetadata,
  SapphireFieldValidatorClass,
  UnknownSapphireFieldValidatorClass,
} from './fields-validation.types';

const FieldValidatorRegistry = new WeakMap<
  UnknownSapphireFieldValidatorClass,
  FieldValidatorMetadata<(keyof ParamTypes)[], UnknownParamDefs>
>();

export function SapphireFieldValidator<
  TForTypes extends (keyof ParamTypes)[],
  TParamDefs extends readonly ParamDef[],
>(config: {
  name: string;
  forTypes: TForTypes;
  params: TParamDefs;
}): (target: SapphireFieldValidatorClass<TForTypes, TParamDefs>) => void {
  return (target) => {
    FieldValidatorRegistry.set(target, config);
  };
}

function getFieldValidatorMetadataFromClass(
  target: UnknownSapphireFieldValidatorClass,
): FieldValidatorMetadata<(keyof ParamTypes)[], UnknownParamDefs> | undefined {
  return FieldValidatorRegistry.get(target);
}

export class FieldValidator implements IFieldValidator {
  constructor(
    private readonly moduleRef: ModuleReference,
    private readonly metadata: FieldValidatorMetadata<(keyof ParamTypes)[], UnknownParamDefs>,
    public readonly params: UnknownParams,
    private readonly instance: IValidator<UnknownParamType | undefined>,
  ) {}

  public get ref(): CapabilityReference {
    return this.moduleRef.withCapability(asId(this.metadata.name));
  }

  public get forTypes(): ('string' | 'number' | 'boolean')[] {
    return this.metadata.forTypes as ('string' | 'number' | 'boolean')[];
  }

  public validate(value: UnknownParamType | undefined): ValidationResult {
    return this.instance.validate(value);
  }
}

export class FieldValidatorFactory {
  private readonly metadata: FieldValidatorMetadata<(keyof ParamTypes)[], UnknownParamDefs>;

  constructor(
    private readonly moduleRef: ModuleReference,
    private readonly fieldValidatorClass: UnknownSapphireFieldValidatorClass,
  ) {
    this.metadata = getFieldValidatorMetadataFromClass(fieldValidatorClass)!;
  }

  public get ref(): CapabilityReference {
    return this.moduleRef.withCapability(asId(this.metadata.name));
  }

  public get forTypes(): ('string' | 'number' | 'boolean')[] {
    return this.metadata.forTypes as ('string' | 'number' | 'boolean')[];
  }

  public get params(): UnknownParamDefs {
    return this.metadata.params;
  }

  public get paramsZodSchema(): z.ZodMiniType<UnknownParams> {
    return buildParamsSchema(this.metadata.params) as z.ZodMiniType<UnknownParams>;
  }

  public instance(params: UnknownParams): FieldValidator {
    return new FieldValidator(
      this.moduleRef,
      this.metadata,
      params,
      new this.fieldValidatorClass(params as never) as IFieldValidator,
    );
  }
}
