import type { Config } from 'jest';

const config: Config = {
  projects: ['<rootDir>/jest-unit.config.ts', '<rootDir>/jest-e2e.config.ts'],
  collectCoverage: true,
  collectCoverageFrom: [
    '<rootDir>/src/**/*.ts',
    '!**/*.d.ts',
    '!<rootDir>/src/main.ts',
    // optional exclude files:
    // '!<rootDir>/src/**/*.module.ts',
  ],
  coverageDirectory: '<rootDir>/coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  coverageProvider: 'v8',
};

export default config;
