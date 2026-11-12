import io

from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.main import app


def _make_client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    return TestClient(app)


def test_full_subjective_grading_workflow_and_audit_trail() -> None:
    client = _make_client()
    try:
        teacher_reg = client.post(
            "/api/v1/auth/register",
            json={
                "email": "prof@test.edu",
                "password": "Password123!",
                "full_name": "Prof. Sharma",
                "role": "teacher",
            },
        )
        t_headers = {"Authorization": f"Bearer {teacher_reg.json()['access_token']}"}

        student_reg = client.post(
            "/api/v1/auth/register",
            json={
                "email": "learner@test.edu",
                "password": "Password123!",
                "full_name": "Aarav Kumar",
                "role": "student",
            },
        )
        s_headers = {"Authorization": f"Bearer {student_reg.json()['access_token']}"}

        # 1. Create Assessment with Rubric
        assess_resp = client.post(
            "/api/v1/grading/assessments",
            headers=t_headers,
            json={
                "class_code": "CS301",
                "subject": "Algorithms",
                "title": "Dynamic Programming Mid-Term",
                "questions": [
                    {
                        "question_number": 1,
                        "prompt": "Explain memoization vs tabulation in dynamic programming.",
                        "max_marks": 5,
                        "expected_concepts": [
                            "top-down",
                            "bottom-up",
                            "overlapping subproblems",
                        ],
                        "rubric_criteria": [
                            {
                                "criterion": "Top-down vs Bottom-up distinction",
                                "max_points": 3,
                                "keywords": ["top-down", "bottom-up"],
                            },
                            {
                                "criterion": "Overlapping subproblems",
                                "max_points": 2,
                                "keywords": ["overlapping subproblems"],
                            },
                        ],
                        "reference_answer": "Memoization is a top-down recursive caching strategy while tabulation is bottom-up iterative filling for overlapping subproblems.",
                    },
                    {
                        "question_number": 2,
                        "prompt": "State the time complexity of 0/1 Knapsack DP.",
                        "max_marks": 5,
                        "expected_concepts": ["O(nW)", "pseudo-polynomial"],
                        "reference_answer": "The time complexity is O(nW), which is pseudo-polynomial.",
                    },
                ],
            },
        )
        assert assess_resp.status_code == 201
        assessment = assess_resp.json()
        q1_id = assessment["questions"][0]["id"]
        q2_id = assessment["questions"][1]["id"]

        # 2. Upload answer sheet
        sheet_bytes = (
            b"Q1: Memoization uses top-down recursion with caching for overlapping subproblems, "
            b"while tabulation is bottom-up.\n"
            b"Q2: Time complexity is O(nW)."
        )
        upload_resp = client.post(
            f"/api/v1/grading/assessments/{assessment['id']}/submissions",
            headers=t_headers,
            data={"student_name": "Aarav Kumar", "student_email": "learner@test.edu"},
            files={"file": ("sheet.txt", sheet_bytes, "text/plain")},
        )
        assert upload_resp.status_code == 201
        submission_id = upload_resp.json()["id"]

        # 3. Process OCR + Segmentation
        ocr_resp = client.post(
            f"/api/v1/grading/submissions/{submission_id}/process-ocr",
            headers=t_headers,
        )
        assert ocr_resp.status_code == 200
        assert ocr_resp.json()["ocr_status"] == "ocr_processed"
        assert len(ocr_resp.json()["evaluations"]) == 2

        # 4. Evaluate with AI rubric engine (must remain unpublished)
        eval_resp = client.post(
            f"/api/v1/grading/submissions/{submission_id}/evaluate",
            headers=t_headers,
        )
        assert eval_resp.status_code == 200
        eval_data = eval_resp.json()
        assert eval_data["is_published"] is False
        assert eval_data["total_suggested_marks"] > 0

        # Student cannot see unpublished records yet
        student_records_before = client.get("/api/v1/grading/student/records", headers=s_headers)
        assert student_records_before.status_code == 200
        assert student_records_before.json() == []

        # 5. Teacher overrides Q2 marks, approves, and publishes
        approve_resp = client.post(
            f"/api/v1/grading/submissions/{submission_id}/approve",
            headers=t_headers,
            json={
                "publish": True,
                "approvals": [
                    {"question_id": q1_id, "approved_marks": 5.0, "teacher_comment": "Complete answer"},
                    {"question_id": q2_id, "approved_marks": 3.5, "teacher_comment": "Missing pseudo-polynomial"},
                ],
            },
        )
        assert approve_resp.status_code == 200
        approved = approve_resp.json()
        assert approved["is_published"] is True
        assert approved["total_approved_marks"] == 8.5
        assert any(log["action"] == "teacher_edited" for log in approved["audit_logs"])
        assert any(log["action"] == "published" for log in approved["audit_logs"])

        # 6. Student now sees published AcademicRecord
        student_records_after = client.get("/api/v1/grading/student/records", headers=s_headers)
        assert student_records_after.status_code == 200
        records = student_records_after.json()
        assert len(records) == 1
        assert records[0]["score"] == 8.5
        assert records[0]["max_score"] == 10.0

        # 7. Upload an image and confirm honest review warning when PaddleOCR isn't installed
        img_buf = io.BytesIO()
        Image.new("RGB", (120, 80), color="white").save(img_buf, format="PNG")
        img_upload = client.post(
            f"/api/v1/grading/assessments/{assessment['id']}/submissions",
            headers=t_headers,
            data={"student_name": "Image Student"},
            files={"file": ("scan.png", img_buf.getvalue(), "image/png")},
        )
        assert img_upload.status_code == 201
        img_ocr = client.post(
            f"/api/v1/grading/submissions/{img_upload.json()['id']}/process-ocr",
            headers=t_headers,
        )
        assert img_ocr.status_code == 200
        assert img_ocr.json()["ocr_engine"] in ("image-manual-review-required", "paddleocr")

        # 8. Benchmark endpoint
        bench = client.post(
            "/api/v1/grading/benchmark",
            headers=t_headers,
            json={
                "tolerance_marks": 1.5,
                "samples": [
                    {
                        "question_number": 1,
                        "reference_ocr_text": "top-down memoization",
                        "predicted_ocr_text": "top-down memoization",
                        "student_answer": "Memoization is top-down with caching for overlapping subproblems.",
                        "reference_answer": "Memoization uses top-down caching for overlapping subproblems.",
                        "expected_concepts": ["top-down", "overlapping subproblems"],
                        "max_marks": 5,
                        "human_marks": 4.5,
                    }
                ],
            },
        )
        assert bench.status_code == 200
        assert bench.json()["sample_count"] == 1
        assert bench.json()["ocr_character_error_rate"] == 0.0
    finally:
        app.dependency_overrides.clear()

