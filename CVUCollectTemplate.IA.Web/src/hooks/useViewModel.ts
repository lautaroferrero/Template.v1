import { useEffect, useRef } from 'react';
import { BaseViewModel } from '@viewmodels/base/BaseViewModel';

type Constructor<T> = new (...args: never[]) => T;

export function useViewModel<T extends BaseViewModel>(
  ViewModelClass: Constructor<T>,
  ...args: ConstructorParameters<Constructor<T>>
): T {
  const vmRef = useRef<T | null>(null);

  if (!vmRef.current) {
    vmRef.current = new ViewModelClass(...args);
  }

  useEffect(() => {
    return () => {
      vmRef.current?.destroy();
    };
  }, []);

  return vmRef.current;
}
