import os
import re

d = os.path.join("src", "data", "guangxi")
cnt = 0
for f in sorted(os.listdir(d)):
    if not f.endswith(".ts") or f == "index.ts":
        continue
    p = os.path.join(d, f)
    t = open(p, encoding="utf-8").read()
    changed = False
    if re.search(r"annualCap:\s*(1200|1800)\b", t):
        t = re.sub(
            r"annualCap:\s*(1200|1800)[^\n]*",
            "annualCap: 2000, // 依据桂医保规〔2024〕2号全区统一调整为在职2000元",
            t,
            count=1,
        )
        changed = True
    if re.search(r"annualCapRetiree:\s*(1800|2400)\b", t):
        t = re.sub(
            r"annualCapRetiree:\s*(1800|2400)[^\n]*",
            "annualCapRetiree: 2600, // 依据桂医保规〔2024〕2号全区统一调整为退休2600元",
            t,
            count=1,
        )
        changed = True
    if changed:
        t = re.sub(
            r"在职(?:职工)?(?:1200|1800)元[，,]退休(?:人员)?(?:1800|2400)元",
            "在职职工2000元，退休人员2600元（桂医保规〔2024〕2号）",
            t,
        )
        t = re.sub(r"lastUpdated:\s*'[^']+'", "lastUpdated: '2026-12-08'", t)
        open(p, "w", encoding="utf-8").write(t)
        cnt += 1
        print(f"Calibrated: {f}")

print(f"Total calibrated Guangxi cities: {cnt}")
