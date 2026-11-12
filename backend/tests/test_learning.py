from fastapi.testclient import TestClient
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


def test_adaptive_learning_dashboard_quiz_and_rag() -> None:
    client = _make_client()
    try:
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "email": "student_adapt@test.edu",
                "password": "Password123!",
                "full_name": "Rohan Deshmukh",
                "role": "student",
            },
        )
        token = reg.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 1. Fetch dashboard - auto seeds catalog
        dash = client.get("/api/v1/learning/dashboard", headers=headers)
        assert dash.status_code == 200
        data = dash.json()
        assert len(data["enrolled_subjects"]) >= 2
        assert len(data["recommended_lessons"]) >= 1

        first_lesson = data["recommended_lessons"][0]
        concept_id = first_lesson["concept_id"]

        # 2. Fetch lesson in English, Kannada, and Hindi
        lesson_en = client.get(f"/api/v1/learning/lessons/{first_lesson['id']}?lang=en", headers=headers)
        assert lesson_en.status_code == 200
        assert "Recursion" in lesson_en.json()["content"]

        lesson_kn = client.get(f"/api/v1/learning/lessons/{first_lesson['id']}?lang=kn", headers=headers)
        assert lesson_kn.status_code == 200
        assert "ಪುನರಾವರ್ತನೆಯು" in lesson_kn.json()["content"]

        # 3. Dynamic adaptive quiz
        quiz = client.get(f"/api/v1/learning/quiz/{concept_id}?lang=en", headers=headers)
        assert quiz.status_code == 200
        quiz_data = quiz.json()
        assert len(quiz_data["options"]) == 4

        # 4. Submit correct quiz answer -> increases mastery
        sub_resp = client.post(
            "/api/v1/learning/quiz/submit",
            headers=headers,
            json={"quiz_id": quiz_data["id"], "selected_option": 0, "language": "kn"},
        )
        assert sub_resp.status_code == 200
        res = sub_resp.json()
        assert res["is_correct"] is True
        assert res["new_mastery"] > res["previous_mastery"]

        # 5. Offline sync endpoint
        sync_resp = client.post(
            "/api/v1/learning/offline-sync",
            headers=headers,
            json={
                "submissions": [
                    {
                        "concept_id": concept_id,
                        "quiz_id": quiz_data["id"],
                        "selected_option": 0,
                        "is_correct": True,
                        "submitted_at": "2026-11-12T11:00:00Z",
                    }
                ]
            },
        )
        assert sync_resp.status_code == 200
        assert sync_resp.json()["synced_count"] == 1

        # 6. Curriculum RAG query
        rag_resp = client.post(
            "/api/v1/learning/curriculum/rag",
            headers=headers,
            json={"query": "What is memoization in dynamic programming?"},
        )
        assert rag_resp.status_code == 200
        rag_data = rag_resp.json()
        assert "Grounded Explanation" in rag_data["grounded_explanation"]
        assert len(rag_data["sources"]) >= 1
    finally:
        app.dependency_overrides.clear()

