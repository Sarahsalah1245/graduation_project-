"""AI worker HTTP API (IMP-32). Called only by the document service on the internal "app" network, with a
shared bearer token; it stores nothing and logs no content (SEC-57, SEC-64)."""
import hmac
import os

from fastapi import FastAPI, Header, HTTPException, Request

from .checks import analyse

MAX_BYTES = 10 * 1024 * 1024  # RC-04; the document service has already enforced size and type
TOKEN = os.environ.get("AI_WORKER_TOKEN", "")

app = FastAPI(title="Fenak AI worker", docs_url=None, redoc_url=None, openapi_url=None)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/v1/checks/image-quality")
async def image_quality(request: Request, authorization: str = Header(default="")) -> dict:
    if not TOKEN or not hmac.compare_digest(authorization, f"Bearer {TOKEN}"):
        raise HTTPException(status_code=401, detail="unauthorised")
    if request.headers.get("content-type") != "image/jpeg":
        raise HTTPException(status_code=415, detail="image/jpeg only")
    body = await request.body()
    if not body or len(body) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="size")
    try:
        return analyse(body)
    except ValueError:
        raise HTTPException(status_code=422, detail="not a decodable image")
