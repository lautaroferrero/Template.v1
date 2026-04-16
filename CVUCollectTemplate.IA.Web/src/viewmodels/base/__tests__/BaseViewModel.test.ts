import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { BaseViewModel } from '../BaseViewModel';

class TestViewModel extends BaseViewModel {
  triggerLoading(value: boolean): void {
    this.setLoading(value);
  }
  triggerError(message: string | null): void {
    this.setError(message);
  }
}

describe('BaseViewModel', () => {
  let vm: TestViewModel;

  beforeEach(() => {
    vm = new TestViewModel();
  });

  afterEach(() => {
    vm.destroy();
  });

  it('should initialize with loading false', async () => {
    const loading = await firstValueFrom(vm.loading$);
    expect(loading).toBe(false);
  });

  it('should initialize with error null', async () => {
    const error = await firstValueFrom(vm.error$);
    expect(error).toBeNull();
  });

  it('should update loading state', async () => {
    vm.triggerLoading(true);
    const loading = await firstValueFrom(vm.loading$);
    expect(loading).toBe(true);
  });

  it('should update error state', async () => {
    vm.triggerError('Error de prueba');
    const error = await firstValueFrom(vm.error$);
    expect(error).toBe('Error de prueba');
  });

  it('should complete observables on destroy', () => {
    let completed = false;
    vm.loading$.subscribe({ complete: () => { completed = true; } });
    vm.destroy();
    expect(completed).toBe(true);
  });
});
