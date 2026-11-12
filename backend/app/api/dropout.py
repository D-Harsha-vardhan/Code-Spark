from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user, require_roles
from app.core.database import get_db
from app.ml.dropout_model import compute_benchmark_model_evaluation, predict_student_risk
from app.models.dropout import DropoutPredictionRecord, InterventionPlan, StudentAcademicProfile
from app.models.user import User, UserRole
from app.schemas.dropout import (
    AcademicFeaturesIn,
    CohortRiskOverview,
    InterventionCreate,
    InterventionOut,
    InterventionUpdate,
    ModelEvaluationComparison,
    PredictionResult,
    StudentRiskSummary,
)

router = APIRouter(prefix="/dropout", tags=["Early Dropout Prediction"])

DEMO_STUDENTS = [
    {
        "name": "Aarav Kumar",
        "cohort": "CSE-2026",
        "attendance": 0.62,
        "assessment": 0.48,
        "gpa": 6.1,
        "timeliness": 0.55,
        "logins": 2.5,
        "hours": 3.0,
    },
    {
        "name": "Riya Nair",
        "cohort": "CSE-2026",
        "attendance": 0.74,
        "assessment": 0.61,
        "gpa": 6.8,
        "timeliness": 0.70,
        "logins": 4.0,
        "hours": 5.5,
    },
    {
        "name": "Ananya Rao",
        "cohort": "CSE-2026",
        "attendance": 0.94,
        "assessment": 0.88,
        "gpa": 8.9,
        "timeliness": 0.96,
        "logins": 9.0,
        "hours": 12.0,
    },
    {
        "name": "Karthik Reddy",
        "cohort": "CSE-2026",
        "attendance": 0.86,
        "assessment": 0.79,
        "gpa": 7.8,
        "timeliness": 0.85,
        "logins": 7.0,
        "hours": 9.0,
    },
]


def _seed_profiles_if_empty(db: Session) -> None:
    if db.scalar(select(StudentAcademicProfile.id).limit(1)):
        return

    for entry in DEMO_STUDENTS:
        prof = StudentAcademicProfile(
            student_name=entry["name"],
            cohort=entry["cohort"],
            attendance_rate=entry["attendance"],
            average_assessment_score=entry["assessment"],
            previous_gpa=entry["gpa"],
            submission_timeliness_rate=entry["timeliness"],
            lms_logins_per_week=entry["logins"],
            learning_activity_hours=entry["hours"],
        )
        db.add(prof)
        db.flush()

        res = predict_student_risk(
            AcademicFeaturesIn(
                attendance_rate=prof.attendance_rate,
                average_assessment_score=prof.average_assessment_score,
                previous_gpa=prof.previous_gpa,
                submission_timeliness_rate=prof.submission_timeliness_rate,
                lms_logins_per_week=prof.lms_logins_per_week,
                learning_activity_hours=prof.learning_activity_hours,
            )
        )
        rec = DropoutPredictionRecord(
            profile_id=prof.id,
            model_name=res.model_name,
            risk_category=res.risk_category,
            risk_probability=res.risk_probability,
            main_factors=res.main_contributing_factors,
            shap_contributors=[s.model_dump() for s in res.shap_contributors],
            suggested_intervention=res.suggested_intervention,
            is_synthetic_demonstration=True,
        )
        db.add(rec)
    db.commit()


@router.get("/cohort", response_model=CohortRiskOverview)
def get_cohort_overview(
    _user: User = Depends(require_roles(UserRole.COUNSELOR, UserRole.TEACHER, UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> CohortRiskOverview:
    """Return cohort risk distribution and student retention summaries."""
    _seed_profiles_if_empty(db)
    profiles = db.scalars(
        select(StudentAcademicProfile)
        .options(selectinload(StudentAcademicProfile.predictions))
        .order_by(StudentAcademicProfile.student_name)
    ).all()

    distribution = {"High": 0, "Moderate": 0, "Low": 0}
    summaries: list[StudentRiskSummary] = []

    for p in profiles:
        latest = p.predictions[-1] if p.predictions else None
        cat = latest.risk_category if latest else "Moderate"
        prob = latest.risk_probability if latest else 0.5
        factor = latest.main_factors[0] if (latest and latest.main_factors) else "General profile"

        distribution[cat] = distribution.get(cat, 0) + 1
        summaries.append(
            StudentRiskSummary(
                id=p.id,
                student_name=p.student_name,
                cohort=p.cohort,
                attendance_rate=p.attendance_rate,
                average_assessment_score=p.average_assessment_score,
                previous_gpa=p.previous_gpa,
                latest_risk_category=cat,
                latest_risk_probability=prob,
                primary_factor=factor,
            )
        )

    return CohortRiskOverview(
        cohort_name="CSE-2026",
        total_students=len(profiles),
        distribution=distribution,
        students=summaries,
        data_source="synthetic_demonstration_dataset",
    )


@router.get("/student/{profile_id}", response_model=PredictionResult)
def get_student_risk_explanation(
    profile_id: str,
    _user: User = Depends(require_roles(UserRole.COUNSELOR, UserRole.TEACHER, UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> PredictionResult:
    """Return detailed SHAP risk explanation and intervention recommendations for a student."""
    _seed_profiles_if_empty(db)
    profile = db.get(StudentAcademicProfile, profile_id)
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found.")

    return predict_student_risk(
        AcademicFeaturesIn(
            attendance_rate=profile.attendance_rate,
            average_assessment_score=profile.average_assessment_score,
            previous_gpa=profile.previous_gpa,
            submission_timeliness_rate=profile.submission_timeliness_rate,
            lms_logins_per_week=profile.lms_logins_per_week,
            learning_activity_hours=profile.learning_activity_hours,
        )
    )


@router.post("/predict", response_model=PredictionResult)
def predict_custom_risk(
    features: AcademicFeaturesIn,
    _user: User = Depends(require_roles(UserRole.COUNSELOR, UserRole.TEACHER, UserRole.ADMIN)),
) -> PredictionResult:
    """Run real-time risk prediction and SHAP explainability on custom features."""
    return predict_student_risk(features)


@router.get("/model-evaluation", response_model=ModelEvaluationComparison)
def get_model_evaluation(
    _user: User = Depends(require_roles(UserRole.COUNSELOR, UserRole.TEACHER, UserRole.ADMIN)),
) -> ModelEvaluationComparison:
    """Return comparison metrics across Logistic Regression, Random Forest, and Gradient Boosting."""
    return compute_benchmark_model_evaluation()


@router.get("/interventions", response_model=list[InterventionOut])
def list_interventions(
    _user: User = Depends(require_roles(UserRole.COUNSELOR, UserRole.TEACHER, UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> list[InterventionOut]:
    """List scheduled and active student interventions."""
    _seed_profiles_if_empty(db)
    plans = db.scalars(
        select(InterventionPlan)
        .options(selectinload(InterventionPlan.student_profile))
        .order_by(InterventionPlan.created_at.desc())
    ).all()
    return [
        InterventionOut(
            id=p.id,
            student_profile_id=p.student_profile_id,
            student_name=p.student_profile.student_name if p.student_profile else "Student",
            counselor_id=p.counselor_id,
            priority=p.priority,
            title=p.title,
            description=p.description,
            status=p.status,
            scheduled_date=p.scheduled_date,
            notes=p.notes,
            created_at=p.created_at,
        )
        for p in plans
    ]


@router.post("/interventions", response_model=InterventionOut, status_code=status.HTTP_201_CREATED)
def create_intervention(
    payload: InterventionCreate,
    current_user: User = Depends(require_roles(UserRole.COUNSELOR, UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> InterventionOut:
    """Schedule a counselor intervention and follow-up plan."""
    profile = db.get(StudentAcademicProfile, payload.student_profile_id)
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found.")

    plan = InterventionPlan(
        student_profile_id=profile.id,
        counselor_id=current_user.id,
        priority=payload.priority,
        title=payload.title.strip(),
        description=payload.description.strip(),
        scheduled_date=payload.scheduled_date,
        notes=payload.notes,
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)

    return InterventionOut(
        id=plan.id,
        student_profile_id=profile.id,
        student_name=profile.student_name,
        counselor_id=plan.counselor_id,
        priority=plan.priority,
        title=plan.title,
        description=plan.description,
        status=plan.status,
        scheduled_date=plan.scheduled_date,
        notes=plan.notes,
        created_at=plan.created_at,
    )


@router.patch("/interventions/{plan_id}", response_model=InterventionOut)
def update_intervention(
    plan_id: str,
    payload: InterventionUpdate,
    _user: User = Depends(require_roles(UserRole.COUNSELOR, UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> InterventionOut:
    plan = db.get(InterventionPlan, plan_id)
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Intervention plan not found.")

    if payload.status is not None:
        plan.status = payload.status
    if payload.notes is not None:
        plan.notes = payload.notes
    if payload.scheduled_date is not None:
        plan.scheduled_date = payload.scheduled_date

    db.commit()
    db.refresh(plan)

    return InterventionOut(
        id=plan.id,
        student_profile_id=plan.student_profile_id,
        student_name=plan.student_profile.student_name if plan.student_profile else "Student",
        counselor_id=plan.counselor_id,
        priority=plan.priority,
        title=plan.title,
        description=plan.description,
        status=plan.status,
        scheduled_date=plan.scheduled_date,
        notes=plan.notes,
        created_at=plan.created_at,
    )

