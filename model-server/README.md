# Fundfy model server
FastAPI, no commercial API. Qwen3-14B open weights (Apache 2.0) + Fundfy LoRA adapter.
Run CPU/fallback mode: `pip install -r requirements.txt && MODEL_SERVER_API_KEY=dev uvicorn app:app --port 8000`
GPU mode: `pip install -r requirements-gpu.txt`, set QWEN_MODEL_PATH/ADAPTER_PATH, same command.
Endpoints: GET /health · POST /v1/chat (501 until weights load) · /v1/cofounder/analyze · /v1/profile/optimize · /v1/readiness/score · /v1/meeting/simulate · /v1/documents/generate · /v1/opportunities/match · /v1/train (501 without GPU/dataset).
Auth: `Authorization: Bearer $MODEL_SERVER_API_KEY` when set. Fallback responses are labeled source=builtin-template.
