"""gRPC interface của AI server, dùng chung logic với các REST endpoint trong server.py."""
import json
import logging
from concurrent import futures

import grpc

# Sinh code từ .proto lúc chạy (cần grpcio-tools), không phải commit file *_pb2.py
pb2, pb2_grpc = grpc.protos_and_services("proto/ai_service.proto")

COURSE_FIELDS = [field.name for field in pb2.Course.DESCRIPTOR.fields]

# Bằng thread pool mặc định của FastAPI (40). Request chatbot giữ 1 worker trong lúc chờ executor,
# pool nhỏ sẽ làm recommendation phải xếp hàng sau chatbot.
GRPC_MAX_WORKERS = 40


def to_course(course: dict):
    # Bỏ qua giá trị None để field optional ở trạng thái "không có"
    return pb2.Course(**{key: course[key] for key in COURSE_FIELDS if course.get(key) is not None})


class AiService(pb2_grpc.AiServiceServicer):
    def __init__(self, chat, recommend, reload_model):
        self._chat = chat
        self._recommend = recommend
        self._reload_model = reload_model

    def Chat(self, request, context):
        try:
            user_id = int(request.user_id) if request.user_id.isdigit() else request.user_id
            return pb2.ChatResponse(response=self._chat(request.msg, user_id))
        except Exception as e:
            logging.error(f"Chatbot error: {str(e)}")
            context.abort(grpc.StatusCode.INTERNAL, "Chatbot processing error")

    def GetRecommendations(self, request, context):
        try:
            k = request.n_recommendations if request.HasField("n_recommendations") else 5
            courses = self._recommend(request.user_id, k)
            return pb2.RecommendationResponse(recommendations=[to_course(c) for c in courses])
        except ValueError as e:
            context.abort(grpc.StatusCode.NOT_FOUND, str(e))
        except Exception as e:
            logging.error(f"Recommendation error: {str(e)}")
            context.abort(grpc.StatusCode.INTERNAL, "Error generating recommendations")

    def ReloadModel(self, request, context):
        try:
            result = self._reload_model()
            return pb2.ReloadModelResponse(detail_json=json.dumps(result, default=str))
        except Exception as e:
            logging.error(f"Model training and reload error: {str(e)}")
            context.abort(grpc.StatusCode.INTERNAL, f"Error training and reloading model: {str(e)}")


def start_grpc_server(address: str, chat, recommend, reload_model) -> grpc.Server:
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=GRPC_MAX_WORKERS))
    pb2_grpc.add_AiServiceServicer_to_server(AiService(chat, recommend, reload_model), server)
    server.add_insecure_port(address)
    server.start()
    return server
