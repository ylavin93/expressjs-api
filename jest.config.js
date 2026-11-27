/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  // Crea la BD de tests (si no existe) y aplica las migraciones antes de ejecutar los tests.
  globalSetup: '<rootDir>/tests/globalSetup.ts',
};
