import { BehaviorSubject, Subject } from 'rxjs';

export abstract class BaseViewModel {
  protected readonly destroyed$ = new Subject<void>();

  readonly loading$ = new BehaviorSubject<boolean>(false);
  readonly error$ = new BehaviorSubject<string | null>(null);

  protected setLoading(value: boolean): void {
    this.loading$.next(value);
  }

  protected setError(message: string | null): void {
    this.error$.next(message);
  }

  destroy(): void {
    this.destroyed$.next();
    this.destroyed$.complete();
    this.loading$.complete();
    this.error$.complete();
  }
}
