import { Outcome } from 'defectless';
import { z } from 'zod/mini';
import {
  UnknownParamType,
  ParamDef,
  ParamTypes,
  UnknownParamDefs,
  UnknownParams,
  buildParamsSchema,
} from '../../common';
import { asId, CapabilityReference, ModuleReference, ShaperError } from '../../kernel';
import {
  FieldShaperMetadata,
  ITransformer,
  SapphireFieldShaperClass,
  UnknownSapphireFieldShaperClass,
} from './field-shaping.types';

const FieldShaperRegistry = new WeakMap<
  UnknownSapphireFieldShaperClass,
  FieldShaperMetadata<(keyof ParamTypes)[], UnknownParamDefs>
>();

export function SapphireFieldShaper<
  TForTypes extends (keyof ParamTypes)[],
  TParamDefs extends readonly ParamDef[],
  Output extends UnknownParamType,
>(config: {
  name: string;
  forTypes: TForTypes;
  params: TParamDefs;
}): (target: SapphireFieldShaperClass<TForTypes, TParamDefs, Output>) => void {
  return (target) => {
    FieldShaperRegistry.set(target, config);
  };
}

function getFieldShaperMetadataFromClass(
  target: UnknownSapphireFieldShaperClass,
): FieldShaperMetadata<(keyof ParamTypes)[], UnknownParamDefs> | undefined {
  return FieldShaperRegistry.get(target);
}

export class FieldShaper implements ITransformer<UnknownParamType, UnknownParamType> {
  constructor(
    private readonly moduleRef: ModuleReference,
    private readonly metadata: FieldShaperMetadata<(keyof ParamTypes)[], UnknownParamDefs>,
    public readonly params: UnknownParams,
    private readonly instance: ITransformer<UnknownParamType, UnknownParamType>,
  ) {}

  public get ref(): CapabilityReference {
    return this.moduleRef.withCapability(asId(this.metadata.name));
  }

  public get forTypes(): ('string' | 'number' | 'boolean')[] {
    return this.metadata.forTypes as ('string' | 'number' | 'boolean')[];
  }

  public transform(input: UnknownParamType): Outcome<UnknownParamType, ShaperError> {
    return this.instance.transform(input);
  }
}

export class FieldShaperFactory {
  private readonly metadata: FieldShaperMetadata<(keyof ParamTypes)[], UnknownParamDefs>;

  constructor(
    private readonly moduleRef: ModuleReference,
    private readonly fieldShaperClass: UnknownSapphireFieldShaperClass,
  ) {
    this.metadata = getFieldShaperMetadataFromClass(fieldShaperClass)!;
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

  public instance(params: UnknownParams): FieldShaper {
    return new FieldShaper(
      this.moduleRef,
      this.metadata,
      params,
      new this.fieldShaperClass(params as never),
    );
  }
}
