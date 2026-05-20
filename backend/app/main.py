from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import health, projects_router, analysis_router

app = FastAPI(title="Javalytics")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(projects_router.router)
app.include_router(analysis_router.router)
