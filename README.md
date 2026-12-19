# Fundfy — AI Co-Founder, Founder Growth & Business Opportunity Platform
From Ideas to Execution. From Founders to Fundable Businesses.
No commercial API: fine-tuned Qwen3-14B open weights on free GPU.
## Quick start
1. Frontend: open `frontend/index.html` (works with labeled builtin fallbacks).
2. Model server (fallback mode): `cd model-server && pip install -r requirements.txt && MODEL_SERVER_API_KEY=dev uvicorn app:app --port 8000`
3. Fine-tune free: run `free-gpu-finetune.ipynb` on Colab/Kaggle T4, download adapter, serve, paste URL+key in app header.
See FINAL_PROJECT.md for honest inventory.
