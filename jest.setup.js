import '@testing-library/jest-dom'

global.fetch = require('jest-fetch-mock')

process.env.DATABASE_URL = 'mysql://test:test@localhost:3306/test_db'
process.env.JWT_SECRET = 'test-jwt-secret-key-for-testing'
process.env.NODE_ENV = 'test'

global.console = {
  ...console,
  error: jest.fn(),
  warn: jest.fn(),
  log: jest.fn()
}