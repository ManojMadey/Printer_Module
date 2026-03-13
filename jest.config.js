/** @type {import('jest').Config} */
const config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  testMatch: [
    '<rootDir>/test/**/*.test.ts',
  ],
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: {
          strict: true,
          esModuleInterop: true,
          allowSyntheticDefaultImports: true,
          moduleResolution: 'node',
          baseUrl: './src',
          paths: {
            '@domain/*': ['domain/*'],
            '@usecase/*': ['usecase/*'],
            '@infrastructure/*': ['infrastructure/*'],
            '@service/*': ['service/*'],
            '@mapper/*': ['mapper/*'],
            '@bridge/*': ['bridge/*'],
          },
        },
      },
    ],
  },
  moduleNameMapper: {
    '^@domain/(.*)$': '<rootDir>/src/domain/$1',
    '^@usecase/(.*)$': '<rootDir>/src/usecase/$1',
    '^@infrastructure/(.*)$': '<rootDir>/src/infrastructure/$1',
    '^@service/(.*)$': '<rootDir>/src/service/$1',
    '^@mapper/(.*)$': '<rootDir>/src/mapper/$1',
    '^@bridge/(.*)$': '<rootDir>/src/bridge/$1',
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/**/index.ts',
    '!src/infrastructure/adapter/android/**',
    '!src/infrastructure/adapter/windows/**',
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
  coverageReporters: ['text', 'lcov', 'html'],
  testTimeout: 15000,
  verbose: true,
  clearMocks: true,
};

module.exports = config;
