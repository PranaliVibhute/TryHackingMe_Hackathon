from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from schemas import AnalyzeRequest, AnalyzeResponse
from engine import analyze_inquiry

load_dotenv()

app = FastAPI(
    title="BriefReady API — Anti-Hallucination Scope & Brief Engine",
    version="2.0.0",
    description="Stateless requirement discovery, verbatim quote verification, and scope-trap radar.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "BriefReady v2.0"}


@app.post("/api/analyze", response_model=AnalyzeResponse)
def analyze_endpoint(payload: AnalyzeRequest):
    return analyze_inquiry(payload)