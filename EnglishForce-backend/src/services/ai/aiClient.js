// Gọi AI server qua REST hoặc gRPC, chọn bằng AI_TRANSFER_METHOD.
// Cả hai cách trả về cùng cấu trúc dữ liệu và cùng dạng lỗi (error.response.status / error.response.data.detail).
import { fileURLToPath, URL } from 'url';
import axios from 'axios';
import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';

const PROTO_PATH = fileURLToPath(new URL('../../proto/ai_service.proto', import.meta.url));

export const resolveTransferMethod = (value = 'rest') => {
	const method = value.trim().toLowerCase() || 'rest';
	if (method === 'grpc') return 'grpc';
	if (method === 'rest' || method === 'restfulapi') return 'rest';
	throw new Error(`Invalid AI_TRANSFER_METHOD "${value}" (expected "rest" or "grpc")`);
};

// Đọc 1 lần lúc khởi động: cấu hình sai thì báo lỗi ngay
const transferMethod = resolveTransferMethod(process.env.AI_TRANSFER_METHOD);
console.log(`🤖 AI transfer method: ${transferMethod}`);

let grpcClient;
const getGrpcClient = () => {
	if (!grpcClient) {
		const definition = protoLoader.loadSync(PROTO_PATH, { keepCase: true, defaults: true });
		const { AiService } = grpc.loadPackageDefinition(definition).englishforce.ai.v1;
		const address = process.env.AI_GRPC_ADDRESS || '127.0.0.1:50051';
		grpcClient = new AiService(address, grpc.credentials.createInsecure());
	}
	return grpcClient;
};

const callGrpc = (rpc, request) =>
	new Promise((resolve, reject) => {
		getGrpcClient()[rpc](request, (error, response) => {
			if (!error) return resolve(response);
			const status = error.code === grpc.status.NOT_FOUND ? 404 : 500;
			error.response = { status, data: { detail: error.details } };
			reject(error);
		});
	});

const postRest = async (path, body) => {
	const response = await axios.post(`${process.env.FASTAPI_CHATBOT_URL}${path}`, body);
	return response.data;
};

export const chat = ({ msg, userId }) =>
	transferMethod === 'grpc'
		? callGrpc('Chat', { msg, user_id: String(userId ?? '') })
		: postRest('/chat', { msg, userId });

export const getRecommendations = ({ user_id, n_recommendations }) =>
	transferMethod === 'grpc'
		? callGrpc('GetRecommendations', { user_id, n_recommendations })
		: postRest('/recommendations', { user_id, n_recommendations });

export const reloadModel = async () => {
	if (transferMethod !== 'grpc') return postRest('/reload-model');
	const { detail_json } = await callGrpc('ReloadModel', {});
	return JSON.parse(detail_json);
};
