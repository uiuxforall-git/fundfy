# Fundfy — final project inventory (honest)
## Working locally (verified)
- Standalone frontend: 16 workspaces incl. Workflow Canvas, CRUD (contacts/events/investors/tasks/applications), readiness scoring, mock-meeting scoring, document generation, localStorage persistence.
- Model server fallback endpoints (labeled builtin-template), auth, health.
- Dataset: 360 synthetic SFT examples + generator + validator.
## Wired, needs GPU/weights
- Qwen3-14B + LoRA inference (/v1/chat 501 until weights load), QLoRA training pipeline + free-GPU notebook.
## Not done / blocked on user input
- Fine-tuning NOT yet run (no GPU here): user runs notebook on Colab/Kaggle (own login), downloads adapter.
- No live investor/event database bundled (add items manually or connect a data source; no fabricated listings).
- No payments, no LinkedIn/email auto-sending (messages generated; sending needs authorised integrations).
- Permanent hosting needs GPU service (Modal/RunPod) — frontend alone can go on Vercel/Hostinger.
## Costs
Free: Colab/Kaggle training+testing. Permanent: GPU hosting pay-per-use; frontend static hosting free/cheap.
