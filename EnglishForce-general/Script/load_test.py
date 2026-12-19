"""
📌 Mục đích:
Script này dùng để kiểm thử tải (Load Test) hệ thống EnglishForce bằng thư viện Locust.
Nó mô phỏng hành vi người dùng gọi các API:
1. GET trang bắt đầu bài kiểm tra (Exam Start Page)
2. POST yêu cầu đến Chatbot AI
3. POST yêu cầu hệ thống gợi ý khóa học (Recommendation), có đăng nhập
4. PUT cập nhật bài thi rồi GET kiểm tra lại
5. POST tạo bài thi, DELETE, rồi kiểm tra bài thi đã bị xóa

⚖️ Tần suất truy cập:
- Task load_exam_page có trọng số gấp đôi (2x) mỗi task còn lại.
- Giả lập thời gian chờ giữa các task từ 1–2 giây để mô phỏng hành vi người dùng thật.

🎯 Mục tiêu:
- Đo hiệu năng từng API trong hệ thống.
- Phát hiện điểm nghẽn (bottleneck) khi có nhiều người dùng truy cập đồng thời.

⚠️ Script ghi và xóa dữ liệu thật bằng tài khoản admin, chỉ chạy trên DB test.
⚠️ Backend giới hạn số request mỗi phút theo IP (src/middleware/rateLimit.js),
   mọi user Locust trên cùng một máy dùng chung giới hạn này.

Command: locust -f load_test.py --host http://localhost:5000
"""

from locust import HttpUser, task, between
from locust.exception import StopUser
import random
import string
import time

# Access token của backend sống 10 phút, đăng nhập lại trước khi hết hạn
TOKEN_LIFETIME_SECONDS = 8 * 60
# Tiền tố đánh dấu các bài thi do load test tạo ra
TEST_EXAM_PREFIX = "[LoadTest]"
# Gồm cả tên do phiên bản cũ của script để lại
TEST_EXAM_PREFIXES = (TEST_EXAM_PREFIX, "New Exam ", "Updated Exam ")


class WebsiteUser(HttpUser):
    wait_time = between(1, 2)

    # Các bài thi có sẵn trong DB, dùng chung cho mọi user
    existing_exam_ids = []

    def on_start(self):
        """Đăng nhập, lấy danh sách bài thi và tạo bài thi riêng cho user này."""
        self.login()
        self.load_existing_exam_ids()

        # Mỗi user sửa bài thi của riêng mình để không ghi đè lẫn nhau
        self.own_exam_id = self.create_exam()
        if not self.own_exam_id:
            raise StopUser()

    def on_stop(self):
        """Dọn bài thi riêng đã tạo."""
        if getattr(self, "own_exam_id", None):
            self.refresh_token_if_needed()
            self.delete_exam(self.own_exam_id)

    # ___ Helpers ___

    def random_string(self, length=10):
        """Generate a random string of letters."""
        return ''.join(random.choices(string.ascii_letters + string.digits, k=length))

    def random_int(self, min_value=60, max_value=180):
        """Generate a random integer for duration."""
        return random.randint(min_value, max_value)

    def exam_payload(self):
        return {
            "name": f"{TEST_EXAM_PREFIX} {self.random_string()}",
            "description": f"This is a test exam {self.random_string(5)}",
            "duration": self.random_int(),
            "type": random.choice(["general", "toeic"]),
        }

    def login(self):
        """Gọi login API để lấy JWT token."""
        payload = {"username": "admin", "password": "Admin@123"}
        with self.client.post("/api/auth/login", json=payload, catch_response=True) as response:
            if response.status_code != 200:
                response.failure(f"Login failed: {response.status_code}")
                raise StopUser()

            token = response.json().get("accessToken")
            if not token:
                response.failure("Token not found in response")
                raise StopUser()

        self.headers = {"Authorization": f"Bearer {token}"}
        self.token_created_at = time.time()

    def refresh_token_if_needed(self):
        if time.time() - self.token_created_at >= TOKEN_LIFETIME_SECONDS:
            self.login()

    def load_existing_exam_ids(self):
        """Lấy các bài thi có sẵn (bỏ qua bài do load test tạo)."""
        if WebsiteUser.existing_exam_ids:
            return

        # Danh sách xếp mới nhất trước, nên bài thi gốc (seed) nằm ở các trang cuối
        total_pages = self.get_exam_list(1).get("totalPages", 1)
        for page in range(total_pages, max(total_pages - 5, 0), -1):
            WebsiteUser.existing_exam_ids = [
                exam["public_id"] for exam in self.get_exam_list(page).get("exams", [])
                if not exam["name"].startswith(TEST_EXAM_PREFIXES)
            ]
            if WebsiteUser.existing_exam_ids:
                return

    def get_exam_list(self, page):
        with self.client.get(f"/api/exams?page={page}", name="/api/exams?page=[n]",
                             catch_response=True) as response:
            if response.status_code != 200:
                response.failure(f"Get exam list failed: {response.status_code}")
                return {}
            return response.json()

    def create_exam(self):
        """Create a new exam and return its public_id, or None on failure."""
        with self.client.post("/api/exams", json=self.exam_payload(), headers=self.headers,
                              catch_response=True) as response:
            if response.status_code != 201:
                response.failure(f"Create exam failed: {response.status_code}")
                return None
            return response.json()["public_id"]

    def delete_exam(self, exam_id):
        """Delete an exam, return True on success."""
        with self.client.delete(f"/api/exams/{exam_id}", headers=self.headers,
                                name="/api/exams/[id]", catch_response=True) as response:
            if response.status_code != 200:
                response.failure(f"Delete failed: Expected 200 OK, but got {response.status_code}")
                return False
            return True

    # ___ Tasks ___

    @task(2)
    def load_exam_page(self):
        # Ưu tiên bài thi có sẵn (có câu hỏi), DB trống thì dùng bài thi riêng
        exam_id = random.choice(self.existing_exam_ids or [self.own_exam_id])
        self.client.get(f"/api/exams/{exam_id}", name="/api/exams/[id]")

    @task(1)
    def call_chatbot(self):
        self.client.post("/api/AI/chatbot", json={"prompt": "Xin chào "})

    @task(1)
    def call_recommend(self):
        # Phải gửi token, nếu không backend trả top khóa học mà không gọi AI server
        self.refresh_token_if_needed()
        with self.client.post("/api/AI/recommendations", json={"n_recommendations": 18},
                              headers=self.headers, catch_response=True) as response:
            if response.status_code != 200:
                response.failure(f"Recommendation failed: {response.status_code}")
                return

            # Khi AI server lỗi, backend vẫn trả 200 kèm field "error"
            error = response.json().get("error")
            if error:
                response.failure(f"AI server error: {error}")

    @task(1)
    def update_exam_and_check(self):
        self.refresh_token_if_needed()
        updated_payload = self.exam_payload()

        # Bước 1: Gửi yêu cầu PUT để cập nhật bài thi
        with self.client.put(f"/api/exams/{self.own_exam_id}", json=updated_payload,
                             headers=self.headers, name="/api/exams/[id]",
                             catch_response=True) as response:
            if response.status_code != 200:
                response.failure(f"Update failed: Expected 200 OK, but got {response.status_code}")
                return

        # Bước 2: Gửi yêu cầu GET để lấy thông tin bài thi sau khi cập nhật
        with self.client.get(f"/api/exams/{self.own_exam_id}", name="/api/exams/[id]",
                             catch_response=True) as response:
            if response.status_code != 200:
                response.failure(f"Get exam failed: Expected 200 OK, but got {response.status_code}")
                return

            # Kiểm tra dữ liệu trả về có chứa thông tin đã cập nhật
            data = response.json()
            errors = [
                f"{field}: expected '{updated_payload[field]}', got '{data.get(field)}'"
                for field in ("name", "description", "duration", "type")
                if data.get(field) != updated_payload[field]
            ]
            if errors:
                response.failure(f"Validation failed - {'; '.join(errors)}")

    @task(1)
    def delete_exam_and_check(self):
        """Delete an exam and check if it was removed correctly."""
        self.refresh_token_if_needed()
        exam_id = self.create_exam()  # Tạo bài thi mới và lấy exam_id
        if not exam_id:
            return

        # Bước 1: Gửi yêu cầu DELETE để xóa bài thi
        if not self.delete_exam(exam_id):
            return

        # Bước 2: Kiểm tra bài thi đã xóa. Dùng /short vì nó trả đúng 404,
        # còn GET /api/exams/[id] trả 500 (không phân biệt được với server lỗi)
        with self.client.get(f"/api/exams/{exam_id}/short", name="/api/exams/[id]/short",
                             catch_response=True) as response:
            if response.status_code != 404:
                response.failure(f"Expected 404 Not Found, but got {response.status_code}")
                return
            response.success()

        # Bước 3: Gửi yêu cầu GET list để kiểm tra xem bài thi đã xóa không còn trong danh sách
        with self.client.get("/api/exams", catch_response=True) as response:
            if response.status_code != 200:
                response.failure(f"Get exam list failed: Expected 200 OK, but got {response.status_code}")
                return

            exam_ids = [exam["public_id"] for exam in response.json().get("exams", [])]
            if exam_id in exam_ids:
                response.failure(f"Deleted exam {exam_id} is still in the exam list")
