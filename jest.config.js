/** @type {import('jest').Config} */
export default {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/tests/jest-setup.ts'],
  moduleNameMapper: {
    '^@raaghu/elements/(.*)$': '<rootDir>/raaghu-elements/$1',
    '^@raaghu/layouts/(.*)$': '<rootDir>/raaghu-layouts/$1',
    '^@raaghu/themes/(.*)$': '<rootDir>/raaghu-react-themes/$1',
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
  },
  testMatch: [
    '<rootDir>/**/__tests__/**/*.{ts,tsx,js}',
    '<rootDir>/**/*.test.{ts,tsx,js}',
    '<rootDir>/**/*.spec.{ts,tsx,js}'
  ],
  testPathIgnorePatterns: [
    '<rootDir>/tests/',
    '<rootDir>/.claude/',
  ],
  modulePathIgnorePatterns: ['<rootDir>/.claude/'],
  collectCoverageFrom: [
    'raaghu-elements/**/*.{ts,tsx}',
    'raaghu-components/**/*.{ts,tsx}',
    'raaghu-layouts/**/*.{ts,tsx}',
    'raaghu-react-themes/**/*.{ts,tsx}',
    '!**/*.stories.{ts,tsx}',
    '!**/*.figma.{ts,tsx}',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!**/index.ts'
  ],
  coverageReporters: ['text', 'lcov', 'html'],
  coverageThreshold: {
    global: {
      branches: 75,
      functions: 62,
      lines: 77,
      statements: 76
    }
  },
  transform: {
    '^.+\\.(ts|tsx)$': ['ts-jest', {
      tsconfig: {
        jsx: 'react-jsx',
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        moduleResolution: 'node',
        resolveJsonModule: true,
        isolatedModules: true,
        noEmit: true,
        target: 'ES2022',
        lib: ['ES2022', 'DOM', 'DOM.Iterable'],
        skipLibCheck: true,
        strict: true,
      },
      useESM: true
    }],
    '^.+[\\\\/](lexical|@lexical[\\\\/][^\\\\/]+|three)[\\\\/].+\\.js$': ['ts-jest', {
      tsconfig: {
        allowJs: true,
        isolatedModules: true,
        noEmit: true,
        target: 'ES2022',
        module: 'commonjs',
        skipLibCheck: true,
      },
    }]
  },
  transformIgnorePatterns: ['[\\\\/]node_modules[\\\\/](?!(lexical|@lexical|three)[\\\\/])'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  extensionsToTreatAsEsm: ['.ts', '.tsx'],
  testEnvironmentOptions: {
    customExportConditions: ['node', 'node-addons'],
  }
};
