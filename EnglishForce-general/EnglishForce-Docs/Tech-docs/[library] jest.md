# Jest

Official docs: https://jestjs.io/docs/getting-started

---

## 1. What is Jest?

**Jest** is a tool that runs your tests. A _test_ is a small piece of code that checks that another piece of code does what you expect.

Instead of opening the app and clicking around to see if something broke, you write the check once and run it in seconds, as often as you like.

```
Your code  ──►  Test calls it  ──►  Test compares result with expectation
                                          │
                                  ✅ pass  or  ❌ fail
```

**Why bother?**

- Catch bugs before users do.
- Change code with confidence ("did I break anything?").
- Tests double as living examples of how the code should behave.

---

## 2. Setup and running tests

### 2.1 Installing Jest

Jest is already listed in `EnglishForce-backend/package.json`, so after cloning the repo you only need:

```bash
cd EnglishForce-backend
npm install        # installs everything, including Jest
```

To add Jest to a **new** project (or to see what was done here), install it as a _dev dependency_ — it is only needed while developing, not in production:

```bash
npm install --save-dev jest @jest/globals
```

| Package         | Why                                                                                                                                                              |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `jest`          | The test runner itself (we use v30).                                                                                                                             |
| `@jest/globals` | Lets us write `import { describe, it, expect, jest } from '@jest/globals'`. Required in ES-module projects, where Jest's magic globals are not always available. |

Check that it works:

```bash
npx jest --version
```

> The frontend (`EnglishForce-frontend`) is a different setup: its `npm install <pkg>` needs `--legacy-peer-deps` because of peer-dependency conflicts. This guide only covers the backend.

Then add scripts to `package.json` (already done in this repo):

```json
"scripts": {
  "test":          "node --experimental-vm-modules node_modules/jest/bin/jest.js",
  "test:watch":    "node --experimental-vm-modules node_modules/jest/bin/jest.js --watch",
  "test:coverage": "node --experimental-vm-modules node_modules/jest/bin/jest.js --coverage"
}
```

### 2.2 What `npm test` really runs

`npm test` looks like one simple word, but it is shorthand for the long command in `package.json`. Here it is piece by piece:

```bash
node --experimental-vm-modules node_modules/jest/bin/jest.js
│    │                         │
│    │                         └─ the Jest program (the file `npx jest` would also launch)
│    └─ Node flag: turn on ES-module support inside Jest's sandbox
└─ run with Node.js
```

**Why not just `jest`?** This backend is written with ES modules (`"type": "module"` in `package.json`, so `import`/`export` instead of `require`). Jest's ESM support is still flagged _experimental_ by Node, so Node must be started with `--experimental-vm-modules`. Without it you get `Cannot use import statement outside a module`. The `npm test` script just hides that flag so you don't have to remember it.

Flags you can add after `--` (the `--` means "pass the rest to Jest, not npm"):

| Flag          | Meaning                                                   |
| ------------- | --------------------------------------------------------- |
| `--watch`     | Re-run on file changes (this is `npm run test:watch`)     |
| `--coverage`  | Print a coverage report (this is `npm run test:coverage`) |
| `-t "text"`   | Only run tests whose name matches `text`                  |
| `--verbose`   | List every single test, not just per file                 |
| `--runInBand` | Run test files one after another (useful when debugging)  |
| `--bail`      | Stop at the first failing test file                       |

Example: `npm test -- --verbose tests/unit/utils` runs every test in that folder and lists each test.

### 2.3 Configuring Jest: `jest.config.js`

Jest reads its settings from `EnglishForce-backend/jest.config.js`. Every line, explained:

```js
export default {
	// export the config object (ESM syntax)
	testEnvironment: 'node', // run tests in Node (not a fake browser)
	transform: {}, // no Babel: our code is already modern JS, run it as-is
	testMatch: ['**/tests/**/*.test.js'], // which files count as tests
	collectCoverageFrom: [
		// which source files coverage should measure
		'src/services/**/*.js',
		'src/controllers/**/*.js',
		'src/utils/**/*.js',
	],
	coverageThreshold: {
		global: { lines: 70 }, // fail `--coverage` if < 70% of lines are covered
	},
};
```

Glob cheat sheet used above: `*` = any characters within one folder name, `**` = any number of nested folders. So `**/tests/**/*.test.js` means "any `.test.js` file anywhere inside any `tests` folder".

### 2.4 Running tests

All commands run from `EnglishForce-backend/`:

| Command                                        | What it does                                                          |
| ---------------------------------------------- | --------------------------------------------------------------------- |
| `npm test`                                     | Run every test once                                                   |
| `npm run test:watch`                           | Re-run tests automatically when you save a file                       |
| `npm run test:coverage`                        | Run tests and report how much code is tested (must be ≥ 70% of lines) |
| `npm test -- tests/unit/utils/hashing.test.js` | Run a single file                                                     |
| `npm test -- -t "verifyHash"`                  | Run only tests whose name contains `verifyHash`                       |

Example output:

```
 PASS  tests/unit/utils/hashing.test.js
  hashValue
    ✓ returns a string different from the input (5 ms)
  verifyHash
    ✓ correct value → returns true (3 ms)
    ✕ wrong value → returns false

Tests: 1 failed, 2 passed, 3 total
```

`PASS`/`FAIL` is per file, `✓`/`✕` is per test. When a test fails, Jest shows the expected value, the received value, and the line that failed.

---

## 3. Where do tests live?

```
EnglishForce-backend/
├── src/
│   ├── services/feedback/feedback.service.js
│   └── utils/hashing.js
└── tests/
    └── unit/                         ← mirrors the structure of src/
        ├── services/feedback/feedback.service.test.js
        └── utils/hashing.test.js
```

Rules:

- Test files end with **`.test.js`** (this is how Jest finds them — see `jest.config.js`).
- Put them under `tests/unit/` in the **same folder path** as the file they test.
- Name: `<file being tested>.test.js`.

---

## 4. Anatomy of a test

Every test has the same three-part shape, called **Arrange – Act – Assert**:

```js
import { describe, it, expect } from '@jest/globals';
import { hashValue, verifyHash } from '../../../src/utils/hashing.js';

describe('verifyHash', () => {
	// 1. a group of related tests
	it('returns true for the correct value', async () => {
		// 2. one test case
		const hash = await hashValue('mySecret', 1); //    Arrange: prepare data
		const result = await verifyHash('mySecret', hash); //    Act:     call the code
		expect(result).toBe(true); //    Assert:  check the result
	});
});
```

The building blocks:

| Piece                           | Meaning                                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `describe('name', () => {...})` | Groups related tests. Can be nested.                                                                               |
| `it('name', () => {...})`       | One test case. (`test` is an identical alias.) Name it like a sentence: _"it returns true for the correct value"_. |
| `expect(value)`                 | "I expect this value…"                                                                                             |
| `.toBe(x)` etc.                 | "…to be like this." This is called a **matcher**.                                                                  |

> **ESM note:** this project uses ES modules, so import Jest helpers explicitly:
> `import { jest, describe, it, expect, beforeEach } from '@jest/globals';`

A test **passes** if it finishes without a failed `expect` or a thrown error.

---

## 5. Matchers you will use 90% of the time

```js
// Exact equality for primitives (numbers, strings, booleans, null)
expect(1 + 1).toBe(2);
expect(result).toBe(true);
expect(value).toBeNull();
expect(value).toBeUndefined();

// Equality for objects and arrays (compares contents, not identity)
expect(user).toEqual({ id: 1, name: 'An' });

// Partial match: object contains at least these fields
expect(user).toMatchObject({ name: 'An' });

// Strings
expect(hash).toMatch(/^\$2[ab]\$/); // regex
expect(message).toContain('not found');

// Arrays
expect(list).toHaveLength(3);
expect(list).toContain('apple');

// Truthiness
expect(token).toBeTruthy();
expect(error).toBeFalsy();

// Numbers
expect(score).toBeGreaterThan(5);

// Negation — put .not before any matcher
expect(hash).not.toBe('password123');
```

**`toBe` vs `toEqual`** — the most common beginner trap:

```js
expect({ a: 1 }).toBe({ a: 1 }); // ❌ fails: two different objects in memory
expect({ a: 1 }).toEqual({ a: 1 }); // ✅ passes: same contents
```

Rule of thumb: primitives → `toBe`; objects/arrays → `toEqual`.

---

## 6. Testing errors

To check that code **throws**, wrap the call in a function:

```js
// synchronous
expect(() => parseToken('bad')).toThrow('Invalid token');
```

For **async** code that rejects, use `.rejects`:

```js
await expect(getFeedbackById('missing')).rejects.toThrow('Feedback not found');
```

> Don't forget `await` in front of `expect(...).rejects`, otherwise the test ends before the check runs and passes by accident.

---

## 7. Testing async code

Most backend code is `async`. Make the test function `async` and `await` the call:

```js
it('returns the feedback list', async () => {
	const result = await getAllFeedbacks();
	expect(result).toEqual([]);
});
```

If you forget `await`, you are asserting on a Promise instead of the real value.

---

## 8. Setup and cleanup: `beforeEach`

Run code before every test in a `describe` block so tests do not affect each other:

```js
describe('feedback.service', () => {
	beforeEach(() => {
		jest.clearAllMocks(); // reset call counts between tests
	});

	it('...', () => {});
	it('...', () => {});
});
```

Also available: `afterEach`, `beforeAll`, `afterAll` (run once per block instead of once per test).

---

## 9. Mocking — faking the things you don't want to run for real

A **unit test** should test _one_ piece of code in isolation. If `createFeedback` talks to PostgreSQL, you don't want your test to need a real database (slow, flaky, changes data). So we replace the database with a **mock**: a fake function we control.

### 9.1 A mock function

```js
const mockFindAll = jest.fn(); // a fake function that records how it was called

mockFindAll.mockResolvedValue([{ id: 1 }]); // when awaited, returns this
mockFindAll.mockRejectedValue(new Error('DB down')); // when awaited, throws this
mockFindAll.mockReturnValue(42); // plain (non-async) return value

expect(mockFindAll).toHaveBeenCalledTimes(1);
expect(mockFindAll).toHaveBeenCalledWith({ where: { id: 1 } });
```

| Method                       | Use it to…                     |
| ---------------------------- | ------------------------------ |
| `mockResolvedValue(x)`       | Fake a successful async result |
| `mockRejectedValue(err)`     | Fake an async failure          |
| `mockReturnValue(x)`         | Fake a sync result             |
| `toHaveBeenCalledTimes(n)`   | Check how many times it ran    |
| `toHaveBeenCalledWith(args)` | Check what it was called with  |

### 9.2 Mocking a whole module (ESM — read carefully!)

Because this backend uses ES modules, the usual `jest.mock()` **does not work** for our Sequelize models. Use `jest.unstable_mockModule` and follow this **exact order**:

```js
import { jest, describe, it, expect, beforeEach } from '@jest/globals';

// STEP 1 — create the fake functions
const mockFindAll = jest.fn();

// STEP 2 — register the fake module (path is relative to the test file)
jest.unstable_mockModule('../../../../src/sequelize/models/index.js', () => ({
	default: {
		Feedback: { findAll: mockFindAll },
	},
}));

// STEP 3 — import the code under test AFTER the mock is registered
const { getAllFeedbacks } = await import('../../../../src/services/feedback/feedback.service.js');
```

Why the strange order? A normal `import ... from` at the top of the file runs **before** any other line, so it would load the _real_ database module. Using `await import(...)` after step 2 makes the service pick up the fake one.

> ⚠️ **Most common mistake:** putting a normal `import { getAllFeedbacks } from '...service.js'` at the top. The mock is silently ignored and your test hits the real code.

---

## 10. A complete real example

From `tests/unit/services/feedback/feedback.service.test.js` (simplified):

```js
describe('getFeedbackById', () => {
	it('returns the feedback when found', async () => {
		// Arrange: make the fake DB return a feedback
		const feedback = { id: 1, public_id: 'abc-123', title: 'Test' };
		mockFindOne.mockResolvedValue(feedback);

		// Act
		const result = await getFeedbackById('abc-123');

		// Assert: right result, and the DB was asked the right question
		expect(result).toEqual(feedback);
		expect(mockFindOne).toHaveBeenCalledWith(expect.objectContaining({ where: { public_id: 'abc-123' } }));
	});

	it('throws "Feedback not found" when nothing matches', async () => {
		mockFindOne.mockResolvedValue(null);
		await expect(getFeedbackById('nope')).rejects.toThrow('Feedback not found');
	});
});
```

Note the pattern: **one happy-path test + one or more failure/edge-case tests** per function.

`expect.objectContaining({...})` means "an object that has at least these fields" — handy when you only care about part of a large argument.

---

## 11. Writing good tests — a checklist

- ✅ **One idea per test.** If the name needs "and", split it.
- ✅ **Name tests as sentences** that describe behavior: `'throws when the user does not exist'`.
- ✅ **Cover the unhappy paths**: empty input, `null`, not found, DB error.
- ✅ **Tests must be independent.** Never rely on another test running first. Use `beforeEach` to reset.
- ✅ **Keep tests fast.** Mock slow things (DB, network, email, Redis). Example: `hashing.test.js` uses `rounds = 1` instead of 10 so bcrypt is quick.
- ❌ **Don't test the library.** We don't need to prove `bcrypt` works — only that _our_ function uses it correctly.
- ❌ **Don't copy the implementation into the test.** Assert on the expected _result_, not on how it's computed.

---

## 12. Coverage

```bash
npm run test:coverage
```

Prints a table showing the percentage of lines in `src/services`, `src/controllers` and `src/utils` that tests executed. The project **fails if total line coverage drops below 70%** (configured in `jest.config.js`).

Coverage tells you what is _not tested_, not whether your tests are _good_. Don't chase 100% — chase meaningful checks.

---

## 13. Troubleshooting

| Symptom                                        | Likely cause / fix                                                                                                       |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `Cannot use import statement outside a module` | Run tests via `npm test` (it adds `--experimental-vm-modules`), not bare `jest`.                                         |
| Mock isn't used; real DB/code runs             | You used a top-level `import` instead of `await import(...)` after `jest.unstable_mockModule`.                           |
| Mock path "not found"                          | The path in `unstable_mockModule` is relative to the **test file**, and must point to the same file the service imports. |
| Test passes but should fail                    | Missing `await` before an async call or before `expect(...).rejects`.                                                    |
| Test passes alone, fails with others           | Shared state leaking — add `beforeEach(() => jest.clearAllMocks())`.                                                     |
| `toBe` fails on objects that look identical    | Use `toEqual`.                                                                                                           |
| "Cannot log after tests are done"              | An async call wasn't awaited.                                                                                            |

---

## 14. Cheat sheet

```js
import { jest, describe, it, expect, beforeEach } from '@jest/globals';

const mockFn = jest.fn();
jest.unstable_mockModule('<path to module>', () => ({
	default: {
		/* fakes */
	},
}));
const { thing } = await import('<path to code under test>');

describe('thing', () => {
	beforeEach(() => jest.clearAllMocks());

	it('does X when Y', async () => {
		mockFn.mockResolvedValue(data); // Arrange
		const result = await thing(input); // Act
		expect(result).toEqual(expected); // Assert
		expect(mockFn).toHaveBeenCalledWith(args);
	});

	it('throws when Z', async () => {
		mockFn.mockRejectedValue(new Error('boom'));
		await expect(thing(input)).rejects.toThrow('boom');
	});
});
```

## 15. Where to go next

- Read the existing tests in `EnglishForce-backend/tests/unit/` — start with `utils/hashing.test.js` (no mocks), then `services/feedback/feedback.service.test.js` (with mocks).
- Official docs: [Getting Started](https://jestjs.io/docs/getting-started) · [Expect (matchers)](https://jestjs.io/docs/expect) · [Mock functions](https://jestjs.io/docs/mock-functions) · [ES Modules](https://jestjs.io/docs/ecmascript-modules)
