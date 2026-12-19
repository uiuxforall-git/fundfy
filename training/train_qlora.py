#!/usr/bin/env python3
"""QLoRA fine-tune Qwen3-14B for Fundfy. Prefers Unsloth; falls back to transformers/peft/trl.
Free GPU: Colab/Kaggle T4 16GB. Qwen3-14B 4bit QLoRA needs ~8.5GB+ VRAM."""
import argparse, os
os.environ.setdefault("MPLBACKEND","Agg")
def main():
    a=argparse.ArgumentParser()
    a.add_argument("--base-model",default="Qwen/Qwen3-14B")
    a.add_argument("--dataset",default="training/dataset/fundfy_sft.jsonl")
    a.add_argument("--output",default="adapters/fundfy-qwen3-14b")
    a.add_argument("--epochs",type=float,default=3); a.add_argument("--lr",type=float,default=2e-4)
    a.add_argument("--max-seq",type=int,default=2048); args=a.parse_args()
    try:
        from unsloth import FastLanguageModel
        model,tok=FastLanguageModel.from_pretrained(args.base_model,max_seq_length=args.max_seq,load_in_4bit=True)
        model=FastLanguageModel.get_peft_model(model,r=16,lora_alpha=32,lora_dropout=0.05,
            target_modules=["q_proj","k_proj","v_proj","o_proj","gate_proj","up_proj","down_proj"])
        print("Unsloth loaded",args.base_model)
    except ImportError:
        import torch
        from transformers import AutoModelForCausalLM,AutoTokenizer,BitsAndBytesConfig
        from peft import LoraConfig,get_peft_model,prepare_model_for_kbit_training
        tok=AutoTokenizer.from_pretrained(args.base_model)
        model=AutoModelForCausalLM.from_pretrained(args.base_model,device_map="auto",
            quantization_config=BitsAndBytesConfig(load_in_4bit=True,bnb_4bit_quant_type="nf4",
            bnb_4bit_compute_dtype=torch.bfloat16,bnb_4bit_use_double_quant=True))
        model=prepare_model_for_kbit_training(model)
        model=get_peft_model(model,LoraConfig(r=16,lora_alpha=32,lora_dropout=0.05,task_type="CAUSAL_LM",
            target_modules=["q_proj","k_proj","v_proj","o_proj","gate_proj","up_proj","down_proj"]))
        print("transformers/peft loaded",args.base_model)
    from datasets import load_dataset
    ds=load_dataset("json",data_files=args.dataset,split="train")
    def fmt(batch):
        return {"text":[tok.apply_chat_template(m,tokenize=False) for m in batch["messages"]]}
    ds=ds.map(fmt,batched=True,remove_columns=ds.column_names)
    from trl import SFTConfig,SFTTrainer
    trainer=SFTTrainer(model=model,tokenizer=tok,train_dataset=ds,
        args=SFTConfig(output_dir=args.output,per_device_train_batch_size=2,gradient_accumulation_steps=4,
        num_train_epochs=args.epochs,learning_rate=args.lr,logging_steps=10,save_strategy="epoch",
        bf16=False,fp16=True,report_to=[],dataset_text_field="text",max_length=args.max_seq))
    trainer.train(); model.save_pretrained(args.output); tok.save_pretrained(args.output)
    print("Adapter saved to",args.output)
if __name__=="__main__": main()
