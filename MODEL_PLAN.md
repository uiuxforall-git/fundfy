# Fundfy model plan
- Primary: Qwen3-14B (Apache 2.0, open weights, no API). QLoRA 4bit ~8.5GB+ VRAM → fits Colab/Kaggle T4 16GB free.
- Fallback: Qwen3-8B (faster, weaker). Stretch: Qwen3-30B-A3B MoE (training needs >free-T4 VRAM).
- Not used: Qwen-Max/Plus API (user rejected commercial API; also not fine-tunable).
- Method: SFT QLoRA (Unsloth, r=16) on 360 synthetic Fundfy examples; expand with consented real founder data.
- Serving: FastAPI + transformers/peft 4bit; adapter saved separately, base weights download on GPU host.
