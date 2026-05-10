from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, drowsiness, events, manager, sessions, vehicles
from app.core.config import settings
from app.db.session import Base, engine
import app.models  # noqa: F401

Base.metadata.create_all(bind=engine)

app = FastAPI(title=settings.app_name, version="1.0.0")

origins = ["*"] if settings.cors_origins == "*" else [x.strip() for x in settings.cors_origins.split(",")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(vehicles.router, prefix="/api")
app.include_router(sessions.router, prefix="/api")
app.include_router(drowsiness.router, prefix="/api")
app.include_router(events.router, prefix="/api")
app.include_router(manager.router, prefix="/api")


@app.get("/health")
def health():
    return {"status": "ok", "service": settings.app_name}
