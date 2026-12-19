#!/usr/bin/env python3
"""Fundfy model server on Modal — permanent home for the fine-tuned Qwen3-14B.

Why Modal: Starter plan is $0/month with $30/month of compute credit, billed
per second, scale-to-zero. An L4 (24GB) runs roughly $0.74-0.80/hr of GPU time,
so the free credit covers roughly 27-37 hours of actual serving per month —
plenty for testing/demos, and $0 while nobody is using it. No commercial AI
API: this serves your own open weights + your LoRA adapter, same as Colab.

One-time setup (your accounts/keys, ~10 min):
  1. Create a free account at modal.com, then on your machine:
       pip install modal
       modal setup
  2. Upload your trained adapter (the zip you downloaded from Colab):
       unzip fundfy-adapter.zip -d fundfy-adapter
       modal volume create fundfy-models
       modal volume put fundfy-models fundfy-adapter /adapter
  3. Set the API key Fundfy will use (pick any long random string):
       modal secret create fundfy-secrets MODEL_SERVER_API_KEY=<your-key>
  4. Deploy (from the folder containing this file and model-server/app.py):
       modal deploy modal_app.py
     Modal prints a permanent https URL. Paste that URL + your key into
     Fundfy Admin — done, no more Colab tunnels.

Notes:
  - First request after idle is a cold start: the container loads Qwen3-14B
    4-bit from the volume cache (first-ever deploy also downloads the ~28GB
    base weights once). Expect the first reply to take a few minutes; after
    that it stays warm for scaledown_window seconds past the last request.
  - /health does not load the model, so it answers fast even when cold.
  - Keep an eye on usage in the Modal dashboard; past the $30 credit it
    bills per second (payment method may be required even on Starter).
"""
import os

import modal

app = modal.App("fundfy-model-server")

# Persistent volume: adapter + Hugging Face cache of the base weights,
# so cold starts don't re-download Qwen3-14B every time.
volume = modal.Volume.from_name("fundfy-models", create_if_missing=True)

image = (
    modal.Image.debian_slim(python_version="3.12")
    .pip_install(
        "fastapi",
        "uvicorn",
        "pydantic",
        "torch",
        "transformers>=4.51",
        "peft>=0.15",
        "accelerate",
        "bitsandbytes",
    )
    # Ship the existing model server code unchanged.
    .add_local_dir("model-server", remote_path="/root/model-server")
)


@app.function(
    gpu="L4",  # 24GB — Qwen3-14B in 4-bit needs ~9-10GB, comfortable headroom
    image=image,
    volumes={"/vol": volume},
    secrets=[modal.Secret.from_name("fundfy-secrets")],
    scaledown_window=180,  # stay warm 3 min after last request, then $0
    timeout=900,  # first cold start includes the one-time weight download
)
@modal.concurrent(max_inputs=4)
@modal.asgi_app()
def serve():
    os.environ.setdefault("QWEN_MODEL_PATH", "Qwen/Qwen3-14B")
    os.environ.setdefault("ADAPTER_PATH", "/vol/adapter")
    os.environ.setdefault("LOAD_IN_4BIT", "1")
    os.environ.setdefault("HF_HOME", "/vol/hf-cache")

    import sys

    sys.path.insert(0, "/root/model-server")
    from app import app as fastapi_app

    return fastapi_app
