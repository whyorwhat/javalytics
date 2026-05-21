## Getting started

### Install environment
```bash
cd backend

python -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt
```

### Start FastAPI server
```bash
cd backend

uvicorn app.main:app --reload --reload-exclude "repositories/*"
```

### MongoDB Collections Information
`projects` stores repository metadata of the (new) project currently being analyzed
`analyses` stores data from the analysis itself of the project
`benchmarks` stores data from the so-called target or known projects/classes, aka the projects and their metrics the analysis is compared against