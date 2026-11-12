from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.main import create_app


def _make_client():
    test_app = create_app()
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

    test_app.dependency_overrides[get_db] = override_get_db
    return TestClient(test_app)


def test_student_learning_agent_chat_and_tools():
    client = _make_client()
    # 1. Register a student
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "agent_student@test.edu",
            "password": "Password123!",
            "full_name": "Kavya Sharma",
            "role": "student",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Suggested prompts for student
    prompts_res = client.get("/api/v1/agents/suggested-prompts", headers=headers)
    assert prompts_res.status_code == 200
    prompts = prompts_res.json()
    assert any("weak" in p.lower() for p in prompts)

    # 3. Ask about weak concepts (should trigger tool_knowledge_profile)
    chat_res = client.post(
        "/api/v1/agents/chat",
        headers=headers,
        json={"message": "What are my weak concepts?", "language": "en"},
    )
    assert chat_res.status_code == 200
    data = chat_res.json()
    assert data["agent_name"] == "Student Learning Agent"
    assert "Tutor" in data["agent_role"]
    assert len(data["tool_calls"]) > 0
    assert any(t["tool_name"] == "tool_knowledge_profile" for t in data["tool_calls"])
    assert len(data["response_text"]) > 10

    # 4. Ask about dynamic programming curriculum (triggers tool_curriculum_rag)
    rag_res = client.post(
        "/api/v1/agents/chat",
        headers=headers,
        json={"message": "Explain dynamic programming memoization", "language": "en"},
    )
    assert rag_res.status_code == 200
    rag_data = rag_res.json()
    assert any(t["tool_name"] == "tool_curriculum_rag" for t in rag_data["tool_calls"])
    assert len(rag_data["source_references"]) > 0

    # 5. Verify interaction history saved
    history_res = client.get("/api/v1/agents/history", headers=headers)
    assert history_res.status_code == 200
    history = history_res.json()
    assert len(history) >= 2


def test_teacher_grading_agent_chat():
    client = _make_client()
    # Register teacher
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "agent_teacher@test.edu",
            "password": "Password123!",
            "full_name": "Prof. Rao",
            "role": "teacher",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Suggested prompts for teacher
    prompts_res = client.get("/api/v1/agents/suggested-prompts", headers=headers)
    assert prompts_res.status_code == 200
    prompts = prompts_res.json()
    assert any("rubric" in p.lower() for p in prompts)

    # Ask for rubric generation
    chat_res = client.post(
        "/api/v1/agents/chat",
        headers=headers,
        json={"message": "Help me draft a rubric for CS301 Binary Trees exam", "language": "en"},
    )
    assert chat_res.status_code == 200
    data = chat_res.json()
    assert data["agent_name"] == "Assessment & Grading Agent"
    assert any(t["tool_name"] == "tool_rubric_generator" for t in data["tool_calls"])


def test_counselor_retention_agent_chat():
    client = _make_client()
    # Register counselor
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "agent_counselor@test.edu",
            "password": "Password123!",
            "full_name": "Counselor Meera",
            "role": "counselor",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Ask about student retention risk
    chat_res = client.post(
        "/api/v1/agents/chat",
        headers=headers,
        json={"message": "Analyze retention risk for student Aarav Kumar", "language": "en"},
    )
    assert chat_res.status_code == 200
    data = chat_res.json()
    assert data["agent_name"] == "Student Success Agent"
    assert any(t["tool_name"] == "tool_predict_retention_risk" for t in data["tool_calls"])
    assert "risk" in data["response_text"].lower()
