import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Sin `globals: true` en Vitest, Testing Library no limpia solo entre pruebas.
afterEach(() => cleanup())
