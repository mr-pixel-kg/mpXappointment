import type { Config } from 'jest';
import { pathsToModuleNameMapper } from 'ts-jest';
import fs from 'node:fs';

// todo: maybe there is a better way to handle moduleNameMapping
const tsconfigPath = 'tsconfig.json';
const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf-8'));

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  transform: { '^.+\\.(t|j)s$': 'ts-jest' },
  moduleNameMapper: pathsToModuleNameMapper(tsconfig.compilerOptions.paths, {
    prefix: '<rootDir>/',
  }),
  coverageDirectory: 'coverage-e2e',
  testMatch: ['**/test/e2e/**/*.spec.ts'],
  rootDir: '..',
  //globalSetup: '<rootDir>/test/setup/e2e-global-setup.ts',
  //globalTeardown: '<rootDir>/test/setup/e2e-global-teardown.ts',
  //setupFilesAfterEnv: ['<rootDir>/test/setup/e2e-per-test-hooks.ts'],
  maxWorkers: 1, // wichtig für Transaktionsstrategie
  detectOpenHandles: true,
  forceExit: true,
};
export default config;
