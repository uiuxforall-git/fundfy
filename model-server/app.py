#!/usr/bin/env python3
"""Fundfy model server — fine-tuned Qwen3-14B (QLoRA) inference + honest fallbacks.

No commercial API. Inference loads open weights from QWEN_MODEL_PATH
(default Qwen/Qwen3-14B) + optional LoRA ADAPTER_PATH via transformers/peft.
When weights/GPU are absent, AI endpoints return labeled builtin-template
fallbacks (source="builtin-template") or 501 where a template would be fake.
"""
import os, json, subprocess, sys
from pathlib import Path
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

API_KEY = os.environ.get("MODEL_SERVER_API_KEY", "")
MODEL_PATH = os.environ.get("QWEN_MODEL_PATH", "Qwen/Qwen3-14B")
ADAPTER_PATH = os.environ.get("ADAPTER_PATH", "")
LOAD_4BIT = os.environ.get("LOAD_IN_4BIT", "1") == "1"
TRAIN_CMD = os.environ.get("FUNDY_TRAIN_CMD", "")

app = FastAPI(title="Fundfy Model Server", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

_model = None; _tok = None; _load_error = ""

def load_model():
    global _model, _tok, _load_error
    if _model is not None: return True
    try:
        import torch
        from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
        kw = {"device_map": "auto", "torch_dtype": torch.bfloat16}
        if LOAD_4BIT:
            kw["quantization_config"] = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4",
                bnb_4bit_compute_dtype=torch.bfloat16, bnb_4bit_use_double_quant=True)
        _tok = AutoTokenizer.from_pretrained(MODEL_PATH)
        _model = AutoModelForCausalLM.from_pretrained(MODEL_PATH, **kw)
        if ADAPTER_PATH:
            from peft import PeftModel
            _model = PeftModel.from_pretrained(_model, ADAPTER_PATH)
        _model.eval(); return True
    except Exception as e:
        _load_error = f"{type(e).__name__}: {e}"; return False

def generate(messages, max_new_tokens=700, temperature=0.7):
    if not load_model(): return None
    import torch
    text = _tok.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    inputs = _tok(text, return_tensors="pt").to(_model.device)
    with torch.no_grad():
        out = _model.generate(**inputs, max_new_tokens=max_new_tokens, temperature=temperature,
                              do_sample=temperature > 0, pad_token_id=_tok.eos_token_id)
    return _tok.decode(out[0][inputs["input_ids"].shape[1]:], skip_special_tokens=True).strip()

def auth(key: Optional[str]):
    if API_KEY and key != f"Bearer {API_KEY}":
        raise HTTPException(401, "Invalid or missing API key")

SYSTEM = ("You are Fundfy, an AI co-founder for startup founders. Be specific, structured and "
          "action-oriented. Use the founder context provided. Never invent traction, investors or events.")

def ai_or_template(task_prompt: str, template_fn, context: dict):
    msgs = [{"role": "system", "content": SYSTEM},
            {"role": "user", "content": f"Founder context (JSON): {json.dumps(context)[:4000]}\n\nTask: {task_prompt}"}]
    out = generate(msgs)
    if out: return {"source": "qwen-finetuned", "model": MODEL_PATH, "adapter": ADAPTER_PATH or None, "result": out}
    return {"source": "builtin-template", "model": None, "note": "Qwen weights not loaded on this server; "
            "template fallback. Run free-gpu-finetune.ipynb or set QWEN_MODEL_PATH/ADAPTER_PATH on a GPU machine.",
            "result": template_fn(context)}

class ChatReq(BaseModel):
    messages: List[Dict[str, str]]; model: Optional[str] = "fundfy-qwen3-14b"
    temperature: float = 0.7; max_tokens: int = 700
class CtxReq(BaseModel):
    context: Dict[str, Any] = {}; input: str = ""
class TrainReq(BaseModel):
    dataset: str = "training/dataset/fundfy_sft.jsonl"; output: str = "adapters/fundfy-qwen3-14b"
    epochs: float = 3; lr: float = 2e-4; base_model: str = "Qwen/Qwen3-14B"

@app.get("/health")
def health():
    gpu = False
    try:
        import torch; gpu = torch.cuda.is_available()
    except Exception: pass
    return {"ok": True, "gpu": gpu, "model_path": MODEL_PATH, "adapter_path": ADAPTER_PATH or None,
            "model_loaded": _model is not None, "load_error": _load_error or None,
            "builtin_template_fallback": True}

@app.get("/v1/models")
def models(authorization: Optional[str] = Header(None)):
    auth(authorization)
    return {"data": [{"id": "Qwen/Qwen3-14B+fundfy-adapter", "object": "model"}]}

@app.post("/v1/chat")
def chat(req: ChatReq, authorization: Optional[str] = Header(None)):
    auth(authorization)
    out = generate(req.messages, req.max_tokens, req.temperature)
    if not out:
        raise HTTPException(501, {"error": "Qwen weights not loaded", "detail": _load_error or
            "Set QWEN_MODEL_PATH/ADAPTER_PATH on a GPU machine (see free-gpu-finetune.ipynb). "
            "Use /v1/cofounder/analyze etc. for labeled template fallbacks."})
    return {"id": "chatcmpl-fundfy", "object": "chat.completion", "model": req.model,
            "choices": [{"index": 0, "message": {"role": "assistant", "content": out}, "finish_reason": "stop"}]}

def _name(c): return c.get("startup_name") or c.get("name") or "your startup"
def _sector(c): return c.get("industry") or c.get("sector") or "your sector"

@app.post("/v1/cofounder/analyze")
def analyze(req: CtxReq, authorization: Optional[str] = Header(None)):
    auth(authorization)
    def tpl(c):
        return (f"## Co-Founder Analysis — {_name(c)}\n\n**Positioning:** {_name(c)} operates in {_sector(c)} "
          f"at stage '{c.get('stage','idea')}'. Problem: {c.get('problem','(not stated — add it)')} "
          f"Solution: {c.get('solution','(not stated — add it)')}.\n\n**Strengths:** clear sector focus; founder-market fit to be evidenced.\n"
          f"**Gaps to close:** quantified traction, target customer definition, pricing/business model, competitor map.\n\n"
          f"**Next 7 days:** 1) Interview 5 target customers. 2) Write one-line value proposition. "
          f"3) Define pricing hypothesis. 4) List 10 relevant investors/mentors. 5) Book 2 networking conversations.\n\n"
          f"**Investor readiness:** complete profile, readiness scoring and a mock meeting before outreach.")
    return ai_or_template("Analyse this startup: positioning, strengths, gaps, risks, 7/30/90-day action plan.", tpl, req.context)

@app.post("/v1/profile/optimize")
def profile(req: CtxReq, authorization: Optional[str] = Header(None)):
    auth(authorization)
    def tpl(c):
        return (f"## Optimised Founder Profile\n\n**Headline:** Founder, {_name(c)} — building in {_sector(c)}.\n\n"
          f"**Bio:** {c.get('founder_name','The founder')} is building {_name(c)} to solve: {c.get('problem','a clear customer problem')}. "
          f"Solution: {c.get('solution','(add solution)')}. Stage: {c.get('stage','idea')}. Traction: {c.get('traction','(add metrics)')}.\n\n"
          f"**Elevator pitch (30s):** \"{_name(c)} helps {c.get('target_customer','our customers')} who struggle with "
          f"{c.get('problem','this problem')}. We {c.get('solution','deliver the solution')}. We're at {c.get('stage','idea')} stage "
          f"and raising/looking for {c.get('funding_need','the right partners')}.\"\n\n"
          f"**Missing to add:** achievements, metrics, team, links, founder story, vision.")
    return ai_or_template("Optimise founder profile: headline, bio, elevator pitch, LinkedIn summary, missing items.", tpl, req.context)

@app.post("/v1/readiness/score")
def readiness(req: CtxReq, authorization: Optional[str] = Header(None)):
    auth(authorization); c = req.context
    fields = ["problem","solution","target_customer","business_model","traction","team","funding_need","competitors","market_size","pitch"]
    present = [f for f in fields if str(c.get(f,"")).strip()]
    score = round(100*len(present)/len(fields))
    result = {"score": score, "present": present, "missing": [f for f in fields if f not in present],
              "verdict": "Investor-ready" if score>=80 else "Nearly ready" if score>=50 else "Needs work before investor outreach"}
    out = generate([{"role":"system","content":SYSTEM},{"role":"user","content":
        f"Context {json.dumps(c)[:3000]}. Readiness score {score}/100, missing {result['missing']}. Give improvement plan."}])
    return {"source": "qwen-finetuned" if out else "builtin-template", "result": result, "advice": out or
            "Close the missing fields in order: problem → customer → business model → traction → funding ask. Then run a mock investor meeting."}

@app.post("/v1/meeting/simulate")
def meeting(req: CtxReq, authorization: Optional[str] = Header(None)):
    auth(authorization)
    def tpl(c):
        return {"stakeholder": c.get("stakeholder","Angel investor"), "questions": [
          "What problem do you solve, and who exactly pays for it?",
          "Why now — what changed in this market?",
          "What traction do you have, in numbers?",
          "Who are your competitors and why will you win?",
          "How do you make money? Show unit economics.",
          "How much are you raising, and what milestones does it buy?",
          "Why is your team the right team?",
          "What is the biggest risk, and how do you mitigate it?"],
          "scoring_rubric": ["clarity","confidence","product_knowledge","business_understanding","objection_handling"],
          "tip": "Answer each in under 90 seconds: claim → evidence → number."}
    r = ai_or_template("Run a mock investor meeting: 8 hard questions tailored to this startup + feedback rubric.", 
                       lambda c: json.dumps(tpl(c)), req.context)
    if r["source"] == "builtin-template":
        try: r["result"] = json.loads(r["result"])
        except Exception: pass
    return r

@app.post("/v1/documents/generate")
def documents(req: CtxReq, authorization: Optional[str] = Header(None)):
    auth(authorization); c = req.context; doc = req.input or "executive_summary"
    def tpl(c):
        return (f"# {doc.replace('_',' ').title()} — {_name(c)}\n\n## Problem\n{c.get('problem','(add problem)')}\n\n"
          f"## Solution\n{c.get('solution','(add solution)')}\n\n## Market\nSector: {_sector(c)}. "
          f"Target customer: {c.get('target_customer','(add)')}. Market size: {c.get('market_size','(add TAM/SAM/SOM)')}.\n\n"
          f"## Business Model\n{c.get('business_model','(add pricing/revenue model)')}\n\n## Traction\n{c.get('traction','(add metrics)')}\n\n"
          f"## Team\n{c.get('team','(add team)')}\n\n## The Ask\n{c.get('funding_need','(add amount and use of funds)')}\n\n"
          f"## Roadmap\n30 days: validate. 90 days: launch/pilot. 12 months: scale + next round readiness.")
    return ai_or_template(f"Generate a professional {doc} from this founder context. Use only provided facts; mark gaps [TO ADD].", tpl, c)

@app.post("/v1/opportunities/match")
def match(req: CtxReq, authorization: Optional[str] = Header(None)):
    auth(authorization); c = req.context; items = c.get("opportunities", [])
    sector = _sector(c).lower(); loc = str(c.get("location","")).lower()
    scored = []
    for it in items:
        s = 0; blob = json.dumps(it).lower()
        if sector and sector in blob: s += 50
        if loc and loc in blob: s += 25
        if str(c.get("stage","")).lower() in blob: s += 15
        scored.append({**it, "match_score": s, "why": "sector/location/stage overlap" if s else "general relevance"})
    scored.sort(key=lambda x: -x["match_score"])
    return {"source": "builtin-template", "note": "Deterministic matching over supplied items; no live event/investor database is bundled. "
            "Add items in the frontend or connect a data source.", "result": scored}

@app.post("/v1/train")
def train(req: TrainReq, authorization: Optional[str] = Header(None)):
    auth(authorization)
    if not Path(req.dataset).exists():
        raise HTTPException(501, {"error": "Dataset not found", "detail": f"{req.dataset} missing. "
            "Generate it: python training/generate_dataset.py"})
    try:
        import torch; gpu = torch.cuda.is_available()
    except Exception: gpu = False
    if not gpu and not TRAIN_CMD:
        raise HTTPException(501, {"error": "No GPU on this machine — training not started",
            "detail": "Run free-gpu-finetune.ipynb on Colab/Kaggle T4 (free), or set FUNDY_TRAIN_CMD on a GPU server. "
                      f"Planned: QLoRA {req.base_model}, dataset {req.dataset}, epochs {req.epochs}, lr {req.lr}, output {req.output}."})
    cmd = TRAIN_CMD or f"{sys.executable} training/train_qlora.py --base-model {req.base_model} --dataset {req.dataset} --output {req.output} --epochs {req.epochs} --lr {req.lr}"
    Path("outputs").mkdir(exist_ok=True)
    job = {"cmd": cmd, "dataset": req.dataset, "output": req.output}
    Path("outputs/train-job.json").write_text(json.dumps(job, indent=2))
    subprocess.Popen(cmd, shell=True, stdout=open("outputs/train.log","ab"), stderr=subprocess.STDOUT)
    return {"ok": True, "started": True, "job": job, "log": "outputs/train.log"}

if __name__ == "__main__":
    import uvicorn; uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT","8000")))
