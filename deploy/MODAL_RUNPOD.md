# GPU hosting
Modal: deploy model-server as a GPU function (A10G/L4, 24GB) with QWEN_MODEL_PATH + adapter volume; scale-to-zero. RunPod: GPU pod (RTX 4090/A5000), docker image from Dockerfile + requirements-gpu.txt, expose port 8000. Async jobs recommended for training; inference requests are short.
