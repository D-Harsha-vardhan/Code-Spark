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


def test_dropout_prediction_shap_and_interventions() -> None:
    client = _make_client()
    try:
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "email": "counselor1@test.edu",
                "password": "Password123!",
                "full_name": "Dr. Kavita",
                "role": "counselor",
            },
        )
        token = reg.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 1. Fetch cohort overview - auto seeds demo profiles
        cohort = client.get("/api/v1/dropout/cohort", headers=headers)
        assert cohort.status_code == 200
        data = cohort.json()
        assert data["total_students"] >= 4
        assert "High" in data["distribution"]
        assert data["data_source"] == "synthetic_demonstration_dataset"

        first_student = data["students"][0]

        # 2. Get individual SHAP explanation
        expl = client.get(f"/api/v1/dropout/student/{first_student['id']}", headers=headers)
        assert expl.status_code == 200
        expl_data = expl.json()
        assert expl_data["risk_category"] in ("High", "Moderate", "Low")
        assert len(expl_data["shap_contributors"]) == 6
        assert len(expl_data["main_contributing_factors"]) >= 1

        # 3. Model evaluation metrics comparison
        eval_metrics = client.get("/api/v1/dropout/model-evaluation", headers=headers)
        assert eval_metrics.status_code == 200
        metrics_data = eval_metrics.json()
        assert len(metrics_data["metrics"]) == 3
        rf_metric = next(m for m in metrics_data["metrics"] if "Random Forest" in m["model_name"])
        assert rf_metric["roc_auc"] > 0.9

        # 4. Schedule counselor intervention
        plan_resp = client.post(
            "/api/v1/dropout/interventions",
            headers=headers,
            json={
                "student_profile_id": first_student["id"],
                "priority": "High",
                "title": "Attendance & Academic Check-in",
                "description": "Discuss missed lectures and recommend tutoring resources.",
                "scheduled_date": "2026-11-20",
            },
        )
        assert plan_resp.status_code == 201
        plan = plan_resp.json()
        assert plan["status"] == "scheduled"

        # 5. List and update intervention
        plans_list = client.get("/api/v1/dropout/interventions", headers=headers)
        assert plans_list.status_code == 200
        assert len(plans_list.json()) >= 1

        patch_plan = client.patch(
            f"/api/v1/dropout/interventions/{plan['id']}",
            headers=headers,
            json={"status": "in_progress", "notes": "Student attended first check-in."},
        )
        assert patch_plan.status_code == 200
        assert patch_plan.json()["status"] == "in_progress"
    finally:
        app.dependency_overrides.clear()

