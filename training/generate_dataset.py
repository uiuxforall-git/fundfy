#!/usr/bin/env python3
"""Generate Fundfy SFT dataset (synthetic, rights-clean: written for this project).
Output: training/dataset/fundfy_sft.jsonl  (chat format: messages[])"""
import json, random, itertools
from pathlib import Path
random.seed(42)
SYS = ("You are Fundfy, an AI co-founder for startup founders. Be specific, structured and "
       "action-oriented. Use the founder context provided. Never invent traction, investors or events.")
SECTORS = ["fintech for kirana stores","AI tutoring for Tier-2 students","cold-chain logistics for farmers",
 "telemedicine for rural clinics","D2C ayurvedic skincare","EV charging for apartment complexes",
 "SaaS invoicing for freelancers","vernacular voice commerce","water-quality IoT for municipalities",
 "skill-based hiring for manufacturing","mental-health support for employees","food-waste marketplace"]
STAGES = ["idea","MVP built","pilot with 10 customers","early revenue","seed-ready"]
CITIES = ["Coimbatore","Bengaluru","Hyderabad","Pune","Indore","Jaipur","Kochi","Lucknow"]
NAMES = ["Aarav","Priya","Karthik","Sneha","Rohan","Ananya","Vikram","Meera","Arjun","Divya"]
STARTUPS = ["KiranaSetu","PadhoAI","FarmCold","SevaHealth","GlowVeda","ChargeNest","BillKaro","BoloBazaar","JalSense","SkillForge","MindMitra","FoodLoop"]

def ctx(i):
    return {"founder_name": NAMES[i%len(NAMES)], "startup_name": STARTUPS[i%len(STARTUPS)],
      "industry": SECTORS[i%len(SECTORS)], "stage": STAGES[i%len(STAGES)], "location": CITIES[i%len(CITIES)],
      "problem": f"Customers in {SECTORS[i%len(SECTORS)]} lose time and money to manual, fragmented processes.",
      "solution": f"A focused platform for {SECTORS[i%len(SECTORS)]} with onboarding in under a day.",
      "target_customer": "SMB owners and operators in Tier-1/Tier-2 India",
      "business_model": "Subscription plus transaction fee", "traction": "Pilot users engaged weekly; revenue small but growing",
      "funding_need": "Seed round to reach 18 months runway"}

def ex(task, c, answer):
    return {"messages":[{"role":"system","content":SYS},
      {"role":"user","content":f"Founder context (JSON): {json.dumps(c)}\n\nTask: {task}"},
      {"role":"assistant","content":answer}]}

rows=[]
for i in range(36):
    c=ctx(i); n=c["startup_name"]
    rows.append(ex("Analyse this startup: positioning, strengths, gaps, risks, 7/30/90-day action plan.",c,
      f"## Co-Founder Analysis — {n}\n\n**Positioning:** {n} serves {c['target_customer']} in {c['industry']}, stage: {c['stage']}.\n"
      f"**Strengths:** focused wedge, clear pain, India-first distribution.\n**Gaps:** quantified traction, pricing proof, competitor map, unit economics.\n"
      f"**Risks:** customer acquisition cost, incumbent response, execution bandwidth.\n\n**7 days:** 5 customer interviews; one-line value proposition; pricing test.\n"
      f"**30 days:** pilot cohort, landing page, 10 investor/mentor conversations.\n**90 days:** repeatable acquisition channel, seed-ready metrics dashboard."))
    rows.append(ex("Optimise founder profile: headline, bio, elevator pitch, missing items.",c,
      f"**Headline:** {c['founder_name']} | Founder, {n} — {c['industry']}.\n\n**Bio:** {c['founder_name']} is building {n} from {c['location']} to solve a costly manual-process problem for {c['target_customer']}. Stage: {c['stage']}; traction: {c['traction']}.\n\n"
      f"**30-second pitch:** \"{n} helps {c['target_customer']} stop losing time and money to fragmented processes. We onboard in under a day, charge {c['business_model'].lower()}, and are now raising to scale.\"\n\n"
      f"**Add next:** quantified achievements, team credentials, product demo link, founder story."))
    rows.append(ex("Score investor readiness and give an improvement plan.",c,
      f"**Readiness: 62/100 — nearly ready.** Present: problem, solution, customer, stage. Missing/weak: market sizing, competitor analysis, financial projections, use-of-funds.\n\n"
      f"**Plan:** Week 1 — TAM/SAM/SOM with sources. Week 2 — competitor table + differentiation proof. Week 3 — 18-month financial model. Week 4 — two mock investor meetings, fix weak answers, then outreach."))
    rows.append(ex("Run a mock investor meeting: hard questions + feedback rubric.",c,
      f"**Mock VC meeting — {n}**\n1. Why will customers switch from their current process?\n2. What is your CAC and payback period?\n"
      f"3. What stops an incumbent copying you in 6 months?\n4. Show cohort retention, not vanity metrics.\n5. How much are you raising and what milestone does it buy?\n"
      f"6. Why is this team uniquely qualified?\n\n**Rubric:** clarity, confidence, product knowledge, business understanding, objection handling. Answer in <90s: claim → evidence → number."))
    rows.append(ex("Write a personalised networking connection request to a mentor/investor.",c,
      f"Hi [Name], I'm {c['founder_name']}, founder of {n} ({c['industry']}, {c['stage']}, based in {c['location']}). "
      f"Your work on [specific topic] shaped how we approach [specific decision]. We're seeing {c['traction'].lower()} and I'd value 20 minutes of your perspective on [one specific question]. "
      f"Happy to share a one-pager first. Would [two time options] work?\n\n*Why this works: specific, evidence-led, one clear ask, low friction.*"))
    rows.append(ex("Prepare this founder for a startup event: who to meet, intro, questions, follow-up.",c,
      f"**Event prep — {n}**\n**Target:** 3 investors in {c['industry']}, 2 potential partners, 5 customer conversations.\n"
      f"**Intro (20s):** \"I'm {c['founder_name']} from {n}. We help {c['target_customer']} with {c['problem'].lower()} We're at {c['stage']} stage.\"\n"
      f"**Questions to ask:** What stage/sectors are you actively investing in? What traction convinces you? Who else should I meet?\n"
      f"**Follow-up within 24h:** thank-you + one-pager + specific next step + calendar link. Log every contact with context."))
    rows.append(ex("Recommend funding strategy and investor targeting.",c,
      f"**Funding strategy — {n} ({c['stage']})**\n**Fit now:** angel networks and pre-seed funds focused on {c['industry']}; government startup schemes/incubators in {c['location']} region.\n"
      f"**Before outreach:** readiness ≥80, deck + data room, 18-month use-of-funds.\n**Targeting:** build a list of 30 investors by sector+stage fit, tier A/B/C, warm intros first.\n"
      f"**Avoid:** generic mass emails, investors outside thesis, raising before pilot evidence."))
    rows.append(ex("Generate an executive summary from founder context.",c,
      f"# Executive Summary — {n}\n\n**Problem:** {c['problem']}\n**Solution:** {c['solution']}\n**Market:** {c['industry']}; target: {c['target_customer']}.\n"
      f"**Business model:** {c['business_model']}.\n**Traction:** {c['traction']}.\n**Stage:** {c['stage']}.\n**Ask:** {c['funding_need']}.\n"
      f"**Gaps to fill before sending:** TAM/SAM/SOM, team bios, financial projections."))
    rows.append(ex("Career accelerator: profile optimisation + 30-day skill/job plan.",c,
      f"**Profile:** lead with measurable outcomes, not duties. Headline = role + specialisation + proof.\n"
      f"**30-day plan:** Week 1 — skill audit vs target roles, fix resume/portfolio. Week 2 — one portfolio project with public proof. "
      f"Week 3 — targeted applications (10/week, tailored) + outreach to 5 hiring managers. Week 4 — mock interviews, negotiate practice, follow-ups.\n"
      f"**Track:** applications, replies, interviews, offers in one pipeline."))
    rows.append(ex("Give structured JSON: next_actions for this founder this week.",c,
      json.dumps({"next_actions":[
        {"action":"Interview 5 target customers","why":"Validate willingness to pay","due":"2 days","priority":"high"},
        {"action":"Publish optimised founder profile","why":"Investor credibility","due":"3 days","priority":"high"},
        {"action":"Book mock investor meeting","why":"Close readiness gaps","due":"5 days","priority":"medium"},
        {"action":"Shortlist 10 sector-fit investors","why":"Warm outreach pipeline","due":"7 days","priority":"medium"}],
        "readiness_score":62,"focus":"Customer evidence before fundraising"},indent=2)))

random.shuffle(rows)
out=Path(__file__).parent/"dataset"/"fundfy_sft.jsonl"; out.parent.mkdir(parents=True,exist_ok=True)
out.write_text("\n".join(json.dumps(r,ensure_ascii=False) for r in rows)+"\n",encoding="utf-8")
print(f"Wrote {len(rows)} examples to {out}")
