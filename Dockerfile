# Model server (GPU host: use nvidia/cuda base + requirements-gpu.txt)
FROM python:3.11-slim
WORKDIR /app
COPY model-server/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY model-server/app.py .
COPY training/ training/
ENV PORT=8000
CMD ["uvicorn","app:app","--host","0.0.0.0","--port","8000"]
