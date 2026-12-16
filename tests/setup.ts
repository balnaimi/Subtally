// Global test setup.
import { configure } from '@testing-library/dom'

// Database-backed UI assertions are asynchronous and CI machines are slower than
// a developer laptop; the 1s default made a few scenarios flaky.
configure({ asyncUtilTimeout: 5000 })
