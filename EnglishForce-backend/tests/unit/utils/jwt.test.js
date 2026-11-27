import { describe, it, expect } from '@jest/globals';

// jwt.js reads the secret at import time, so set it before a dynamic import
process.env.JWT_ACCESS_TOKEN_SECRET = 'test-secret';
const { generateAccessToken, generateResetToken, verifyToken, decodeToken } = await import('../../../src/utils/jwt.js');

const mockUser = { id: 42, username: 'testuser', role: 'user' };

describe('generateAccessToken', () => {
	it('returns a JWT string', () => {
		const token = generateAccessToken(mockUser);
		expect(typeof token).toBe('string');
		expect(token.split('.')).toHaveLength(3);
	});

	it('throws when user has no id', () => {
		expect(() => generateAccessToken({ username: 'noId' })).toThrow('User object with id is required');
	});

	it('throws when user is null', () => {
		expect(() => generateAccessToken(null)).toThrow('User object with id is required');
	});
});

describe('generateResetToken', () => {
	it('returns a JWT string', () => {
		expect(generateResetToken(mockUser).split('.')).toHaveLength(3);
	});

	it('throws when user has no id', () => {
		expect(() => generateResetToken({})).toThrow('User object with id is required');
	});
});

describe('verifyToken', () => {
	it('verifies an access token and returns the payload', () => {
		const decoded = verifyToken(generateAccessToken(mockUser), 'access');
		expect(decoded.id).toBe(mockUser.id);
		expect(decoded.username).toBe(mockUser.username);
		expect(decoded.role).toBe(mockUser.role);
	});

	it('defaults to the access type', () => {
		expect(verifyToken(generateAccessToken(mockUser)).id).toBe(mockUser.id);
	});

	it('verifies a reset token', () => {
		expect(verifyToken(generateResetToken(mockUser), 'reset').id).toBe(mockUser.id);
	});

	it('rejects a reset token verified as access (audience mismatch)', () => {
		expect(() => verifyToken(generateResetToken(mockUser), 'access')).toThrow('Invalid access token');
	});

	it('rejects an access token verified as reset', () => {
		expect(() => verifyToken(generateAccessToken(mockUser), 'reset')).toThrow('Invalid reset token');
	});

	it('forged token → throws "Invalid access token"', () => {
		expect(() => verifyToken('fake.token.string', 'access')).toThrow('Invalid access token');
	});

	it('unknown type → throws', () => {
		expect(() => verifyToken(generateAccessToken(mockUser), 'refresh')).toThrow('Unknown token type: refresh');
	});

	it('no token provided → throws "Token is required"', () => {
		expect(() => verifyToken(null)).toThrow('Token is required');
		expect(() => verifyToken('')).toThrow('Token is required');
	});
});

describe('decodeToken', () => {
	it('decodes without verifying → returns the payload', () => {
		const decoded = decodeToken(generateAccessToken(mockUser));
		expect(decoded.id).toBe(mockUser.id);
		expect(decoded.username).toBe(mockUser.username);
	});

	it('invalid token → returns null', () => {
		expect(decodeToken('not-a-jwt')).toBeNull();
	});
});
