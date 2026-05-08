from fastapi import FastAPI

app = FastAPI(title="Code Metrics Dashboard API")


@app.get("/")
def root():
    return {"message": "FastAPI backend is running"}


@app.get("/health")
def health_check():
    return {"status": "ok"}