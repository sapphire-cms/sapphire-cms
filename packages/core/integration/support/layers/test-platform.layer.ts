import {
  Env,
  Framework,
  HttpLayer,
  PlatformError,
  PlatformLayer,
  TaskFn,
  TaskState,
  Throwable,
  WebModule,
} from '../../../src';
import { failure, Outcome, success } from 'defectless';

export class TestPlatformLayer implements PlatformLayer {
  public readonly acceptedAdapters = [];
  public readonly supportedFrameworks: Framework[] = [Framework.NONE];

  public getEnv(): Outcome<Env, PlatformError> {
    return success({});
  }

  public addRestController(controller: HttpLayer): void {
    // DO NOTHING
  }

  public addWebModule(webModule: WebModule): void {
    // DO NOTHING
  }

  public listTasks(): Outcome<TaskState<unknown>[], PlatformError> {
    return failure(new PlatformError('Asynchronous tasks are not supported by test platform.'));
  }

  public startTask<M, E extends Throwable>(
    _task: TaskFn<M, E>,
  ): Outcome<TaskState<M>, PlatformError> {
    return failure(new PlatformError('Asynchronous tasks are not supported by test platform.'));
  }

  public taskStatus<M>(_taskId: string): Outcome<TaskState<M>, PlatformError> {
    return failure(new PlatformError('Asynchronous tasks are not supported by test platform.'));
  }

  public abortTask<M>(_taskId: string): Outcome<TaskState<M>, PlatformError> {
    return failure(new PlatformError('Asynchronous tasks are not supported by test platform.'));
  }

  public start(): Outcome<void, PlatformError> {
    // DO NOTHING
    return success();
  }

  public halt(): Outcome<void, PlatformError> {
    // DO NOTHING
    return success();
  }
}
