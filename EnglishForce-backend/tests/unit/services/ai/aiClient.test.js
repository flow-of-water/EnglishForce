import { jest, describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import { existsSync, readFileSync } from 'fs';
import { fileURLToPath, URL } from 'url';
import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';

const post = jest.fn();
jest.unstable_mockModule('axios', () => ({ default: { post } }));

const fromHere = path => fileURLToPath(new URL(path, import.meta.url));
const PROTO = fromHere('../../../../src/proto/ai_service.proto');
const AI_PROTO = fromHere('../../../../../EnglishForce-AI/AIServer/proto/ai_service.proto');

const loadClient = async method => {
	jest.resetModules();
	process.env.AI_TRANSFER_METHOD = method;
	return import('../../../../src/services/ai/aiClient.js');
};

let server;
let received;

beforeAll(async () => {
	const definition = protoLoader.loadSync(PROTO, { keepCase: true, defaults: true });
	const { AiService } = grpc.loadPackageDefinition(definition).englishforce.ai.v1;
	server = new grpc.Server();
	server.addService(AiService.service, {
		Chat: (call, callback) => {
			received = call.request;
			callback(null, { response: 'xin chào' });
		},
		GetRecommendations: (call, callback) => {
			if (call.request.user_id === 404) return callback({ code: grpc.status.NOT_FOUND, details: 'no user' });
			callback(null, { recommendations: [{ course_id: 7, name: 'A' }] });
		},
		ReloadModel: (call, callback) => callback(null, { detail_json: '{"success":true}' }),
	});
	const port = await new Promise((resolve, reject) => {
		server.bindAsync('127.0.0.1:0', grpc.ServerCredentials.createInsecure(), (error, bound) =>
			error ? reject(error) : resolve(bound)
		);
	});
	process.env.AI_GRPC_ADDRESS = `127.0.0.1:${port}`;
});

afterAll(() => server.forceShutdown());

describe('aiClient', () => {
	test('rejects an unknown transfer method', async () => {
		await expect(loadClient('soap')).rejects.toThrow('Invalid AI_TRANSFER_METHOD');
	});

	test('rest: posts to the FastAPI endpoint', async () => {
		const client = await loadClient('rest');
		process.env.FASTAPI_CHATBOT_URL = 'http://ai';
		post.mockResolvedValue({ data: { response: 'hi' } });

		await expect(client.chat({ msg: 'hello', userId: 3 })).resolves.toEqual({ response: 'hi' });
		expect(post).toHaveBeenCalledWith('http://ai/chat', { msg: 'hello', userId: 3 });
	});

	test('grpc: calls the gRPC service without touching REST', async () => {
		const client = await loadClient('grpc');
		post.mockClear();

		await expect(client.chat({ msg: 'hello', userId: 3 })).resolves.toMatchObject({ response: 'xin chào' });
		expect(received).toMatchObject({ msg: 'hello', user_id: '3' });
		const data = await client.getRecommendations({ user_id: 1, n_recommendations: 2 });
		expect(data.recommendations[0]).toMatchObject({ course_id: 7, name: 'A' });
		await expect(client.reloadModel()).resolves.toEqual({ success: true });
		expect(post).not.toHaveBeenCalled();
	});

	test('grpc: errors have the same shape as axios errors', async () => {
		const client = await loadClient('grpc');

		await expect(client.getRecommendations({ user_id: 404 })).rejects.toMatchObject({
			response: { status: 404, data: { detail: 'no user' } },
		});
	});

	// AI server không nằm trong container của backend nên chỉ so sánh khi có đủ cả repo
	(existsSync(AI_PROTO) ? test : test.skip)('proto file matches the AI server copy', () => {
		const normalize = path => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
		expect(normalize(AI_PROTO)).toBe(normalize(PROTO));
	});
});
