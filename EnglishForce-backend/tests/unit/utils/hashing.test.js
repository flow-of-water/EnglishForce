import { describe, it, expect } from '@jest/globals';
import { hashValue, verifyHash } from '../../../src/utils/hashing.js';

// Use rounds=1 so tests run fast instead of the default 10
const FAST_ROUNDS = 1;

describe('hashValue', () => {
	it('returns a string different from the original input', async () => {
		const hash = await hashValue('password123', FAST_ROUNDS);
		expect(hash).not.toBe('password123');
		expect(typeof hash).toBe('string');
	});

	it('hashing the same input twice → two different results (random salt)', async () => {
		const hash1 = await hashValue('password123', FAST_ROUNDS);
		const hash2 = await hashValue('password123', FAST_ROUNDS);
		expect(hash1).not.toBe(hash2);
	});

	it('hash starts with $2a$ or $2b$ (bcrypt format)', async () => {
		const hash = await hashValue('anyValue', FAST_ROUNDS);
		expect(hash).toMatch(/^\$2[ab]\$/);
	});
});

describe('verifyHash', () => {
	it('correct value → returns true', async () => {
		const hash = await hashValue('mySecret', FAST_ROUNDS);
		const result = await verifyHash('mySecret', hash);
		expect(result).toBe(true);
	});

	it('wrong value → returns false', async () => {
		const hash = await hashValue('mySecret', FAST_ROUNDS);
		const result = await verifyHash('wrongSecret', hash);
		expect(result).toBe(false);
	});

	it('empty string does not match the hash of another string', async () => {
		const hash = await hashValue('password', FAST_ROUNDS);
		const result = await verifyHash('', hash);
		expect(result).toBe(false);
	});
});
