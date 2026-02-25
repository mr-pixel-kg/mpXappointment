import type {
  IDynamicOptionsProvider,
  IOAuthStatusProvider,
  IPlugin,
} from '../interfaces/plugin.interface';

export function isDynamicOptionsProvider(
  instance: IPlugin,
): instance is IPlugin & IDynamicOptionsProvider {
  const candidate = instance as unknown as IDynamicOptionsProvider;
  return (
    typeof candidate.getDynamicOptions === 'function' &&
    typeof candidate.getSupportedOptionTypes === 'function'
  );
}

export function isOAuthStatusProvider(
  instance: IPlugin,
): instance is IPlugin & IOAuthStatusProvider {
  return typeof (instance as unknown as IOAuthStatusProvider).getOAuthStatus === 'function';
}
