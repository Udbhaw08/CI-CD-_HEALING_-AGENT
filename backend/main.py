from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.routes import router
from api.auth_routes import router as auth_router

app = FastAPI(title="RIFT CI/CD Healing Agent Backend", version="0.1.0")

# In hackathon deployment, allow your Vercel domain
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten later
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
app.include_router(auth_router)

@app.get("/health")
def health():
    return {"status": "ok"}
