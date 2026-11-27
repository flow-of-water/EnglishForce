export default {
	testEnvironment: 'node',
	transform: {},
	testMatch: ['**/tests/**/*.test.js'],
	collectCoverageFrom: ['src/services/**/*.js', 'src/controllers/**/*.js', 'src/utils/**/*.js'],
};
