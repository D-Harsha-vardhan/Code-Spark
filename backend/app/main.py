from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.agents import router as agents_router
from app.api.auth import router as auth_router
from app.api.dashboard import router as dashboard_router
from app.api.dropout import router as dropout_router
from app.api.grading import router as grading_router
from app.api.health import router as health_router
from app.api.learning import router as learning_router
from app.core.config import get_settings
from app.core.database import SessionLocal
from app.services.seed import seed_demo_accounts


@asynccontextmanager
async def lifespan(_app: FastAPI):
    db = SessionLocal()
    try:
        seed_demo_accounts(db)
    except Exception:
        db.rollback()
    finally:
        db.close()
    yield


def create_app() -> FastAPI:
    """Create and configure the EduNexus FastAPI application."""
    settings = get_settings()

    application = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="EduNexus backend API powering the Android mobile application.",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health_router)
    application.include_router(health_router, prefix=settings.api_v1_prefix)
    application.include_router(auth_router, prefix=settings.api_v1_prefix)
    application.include_router(dashboard_router, prefix=settings.api_v1_prefix)
    application.include_router(grading_router, prefix=settings.api_v1_prefix)
    application.include_router(learning_router, prefix=settings.api_v1_prefix)
    application.include_router(dropout_router, prefix=settings.api_v1_prefix)
    application.include_router(agents_router, prefix=settings.api_v1_prefix)

    @application.get("/", tags=["Root"])
    def root() -> dict[str, str]:
        return {
            "service": settings.app_name,
            "version": settings.app_version,
            "health": "/health",
        }

    return application


app = create_app()
