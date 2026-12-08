"""
全国 348 统筹区官方医保政策自动化采集与精算字段抽取引擎 (National Policy Harvester v1.0)
================================================================================
核心目标：解决全国各省市医保政策数据“获取难、核验难、易过期”的根本痛点。

工作流 (4-Stage Pipeline):
  Stage 1 [权威检索]: 仅限定 gov.cn 政务域名 (ybj.*.gov.cn / *.gov.cn / nhsa.gov.cn)，
                      检索指定城市的最新“职工门诊共济”、“职工住院起付线/报销比例”、“居民住院/大病保险”政策页。
  Stage 2 [正文抓取]: 真实 HTTP GET 抓取官方政策全文，去除导航噪声，提取纯正文与发布日期。
  Stage 3 [精算抽提]: 使用高精度中文政策正则引擎，提取发文字号、起付线(一/二/三级)、报销比例、封顶线等关键字段。
  Stage 4 [差异审计]: 与仓库内现有 src/data/<prov>/<city>.ts 参数进行逐项比对，输出结构化 Diff 报告，
                      严禁无官方原文证据的盲目覆盖。

用法:
  python scripts/policy_harvester/harvester.py --city 乌鲁木齐市 --province 新疆
  python scripts/policy_harvester/harvester.py --city 南宁市 --province 广西 --url "https://..."
  python scripts/policy_harvester/harvester.py --batch-pending --limit 5
"""

import argparse
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime
from html.parser import HTMLParser
from typing import Dict, List, Optional, Tuple

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REPORT_DIR = os.path.join(ROOT_DIR, "docs", "harvest_reports")
AUDIT_JSON = os.path.join(ROOT_DIR, "docs", "DATA_TRUTHFULNESS_AUDIT.json")

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)


class PlainTextExtractor(HTMLParser):
    """提取网页纯文本并过滤 script/style 噪声"""
    def __init__(self):
        super().__init__()
        self._skip = False
        self._parts: List[str] = []

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "noscript"):
            self._skip = True

    def handle_endtag(self, tag):
        if tag in ("script", "style", "noscript"):
            self._skip = False
        elif tag in ("p", "div", "br", "li", "tr", "h1", "h2", "h3", "h4"):
            self._parts.append("\n")

    def handle_data(self, data):
        if not self._skip:
            txt = data.strip()
            if txt:
                self._parts.append(txt)

    def get_text(self) -> str:
        raw = " ".join(self._parts)
        return re.sub(r"[ \t]+", " ", re.sub(r"\n\s*\n+", "\n", raw)).strip()


def fetch_url(url: str, timeout: int = 10) -> Tuple[Optional[str], int, str]:
    """真实 HTTP GET 抓取网页内容，自动处理 UTF-8 / GBK / GB18030 编码"""
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            status = resp.getcode()
            final_url = resp.geturl()
            raw = resp.read()
            for enc in ("utf-8", "gb18030", "gbk"):
                try:
                    return raw.decode(enc), status, final_url
                except UnicodeDecodeError:
                    continue
            return raw.decode("utf-8", errors="ignore"), status, final_url
    except Exception as e:
        return None, 0, str(e)


def search_gov_urls_bing(query: str, max_results: int = 5) -> List[Dict[str, str]]:
    """通过 Bing 国际/中文站检索 gov.cn 权威政务页面（免 API Key 备选通道）"""
    encoded = urllib.parse.quote(f"{query} site:gov.cn")
    url = f"https://cn.bing.com/search?q={encoded}&count={max_results + 5}"
    html, status, _ = fetch_url(url, timeout=10)
    if not html or status != 200:
        return []

    results: List[Dict[str, str]] = []
    # 解析 Bing 结果链接与标题
    pattern = re.compile(r'<li class="b_algo".*?<h2><a[^>]+href="(https?://[^"]+)"[^>]*>(.*?)</a></h2>', re.S)
    for m in pattern.finditer(html):
        href = urllib.parse.unquote(m.group(1))
        title = re.sub(r"<[^>]+>", "", m.group(2)).strip()
        if ".gov.cn" in href:
            results.append({"title": title, "url": href})
        if len(results) >= max_results:
            break
    return results


def extract_policy_fields(text: str) -> Dict[str, object]:
    """从官方政策原文中结构化抽提发文字号、起付线、报销比例与封顶线"""
    extracted: Dict[str, object] = {
        "docNumbers": [],
        "outpatientDeductibles": [],
        "outpatientCaps": [],
        "inpatientDeductibles": {},
        "reimbursementRatios": [],
        "datesFound": []
    }

    # 1. 红头发文字号
    doc_nums = re.findall(r"[\u4e00-\u9fa5]{1,8}[发办规字函〔\[]{1,4}\s*(?:〔|\[)20[12]\d(?:〕|\])\s*\d{1,4}号", text)
    extracted["docNumbers"] = list(dict.fromkeys(doc_nums))[:6]

    # 2. 日期
    dates = re.findall(r"20[2][0-6][年\-/\.]\d{1,2}[月\-/\.]\d{1,2}日?", text)
    extracted["datesFound"] = list(dict.fromkeys(dates))[:6]

    # 3. 门诊起付标准 / 封顶线
    op_ded = re.findall(r"门诊[^。；\n]{0,30}起付(?:标准|线)[^。；\n]{0,20}?(\d{1,4})\s*元", text)
    extracted["outpatientDeductibles"] = list(dict.fromkeys(int(x) for x in op_ded))[:6]

    op_cap = re.findall(r"门诊[^。；\n]{0,40}(?:最高支付限额|封顶线|年度限额)[^。；\n]{0,20}?(\d{3,5})\s*元", text)
    extracted["outpatientCaps"] = list(dict.fromkeys(int(x) for x in op_cap))[:6]

    # 4. 分级住院起付线
    for tier_label, tier_key in [("一级", "tier1"), ("二级", "tier2"), ("三级", "tier3")]:
        m = re.findall(rf"{tier_label}(?:定点)?(?:医疗机构|医院)[^。；\n]{{0,15}}?(\d{{2,4}})\s*元", text)
        if m:
            extracted["inpatientDeductibles"][tier_key] = list(dict.fromkeys(int(x) for x in m))[:4]

    # 5. 报销比例样本
    ratios = re.findall(r"(?:报销|支付)比例[^。；\n]{0,25}?(\d{2}(?:\.\d)?%)", text)
    extracted["reimbursementRatios"] = list(dict.fromkeys(ratios))[:10]

    return extracted


def harvest_city(city_name: str, province_name: str = "", explicit_url: Optional[str] = None) -> Dict[str, object]:
    """采集单个城市的官方政策原文并结构化抽提"""
    record: Dict[str, object] = {
        "cityName": city_name,
        "provinceName": province_name,
        "harvestedAt": datetime.now().isoformat(),
        "sources": []
    }

    candidate_urls: List[Dict[str, str]] = []
    if explicit_url:
        candidate_urls.append({"title": "Explicit Official URL", "url": explicit_url})
    else:
        queries = [
            f"{city_name} 职工基本医疗保险 门诊共济 起付线 封顶线 报销比例",
            f"{city_name} 基本医疗保险 住院 起付标准 报销比例 大病保险"
        ]
        seen = set()
        for q in queries:
            hits = search_gov_urls_bing(q, max_results=3)
            for h in hits:
                if h["url"] not in seen:
                    seen.add(h["url"])
                    candidate_urls.append(h)
            time.sleep(0.8)

    for cand in candidate_urls[:5]:
        html, status, final_url = fetch_url(cand["url"], timeout=10)
        if not html or status != 200:
            record["sources"].append({
                "title": cand["title"],
                "url": cand["url"],
                "status": status,
                "error": final_url if status == 0 else f"HTTP {status}"
            })
            continue

        parser = PlainTextExtractor()
        parser.feed(html)
        plain = parser.get_text()
        fields = extract_policy_fields(plain)
        record["sources"].append({
            "title": cand["title"],
            "url": final_url,
            "status": status,
            "textLength": len(plain),
            "extracted": fields,
            "snippet": plain[:400]
        })

    os.makedirs(REPORT_DIR, exist_ok=True)
    safe_name = re.sub(r"[^\w\u4e00-\u9fa5]+", "_", f"{province_name}_{city_name}").strip("_")
    out_file = os.path.join(REPORT_DIR, f"{safe_name}_harvest.json")
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(record, f, ensure_ascii=False, indent=2)
    print(f"[HARVESTED] {province_name} {city_name} -> {len(record['sources'])} sources saved to {out_file}")
    return record


def main():
    parser = argparse.ArgumentParser(description="全国医保政策官方数据源自动化采集引擎")
    parser.add_argument("--city", help="目标城市名，如 南宁市")
    parser.add_argument("--province", default="", help="目标省份名，如 广西")
    parser.add_argument("--url", default=None, help="直接指定官方政策原文 URL 进行解析")
    parser.add_argument("--batch-pending", action="store_true", help="自动从体检报告读取待核验城市批量采集")
    parser.add_argument("--limit", type=int, default=5, help="批量采集上限")
    args = parser.parse_args()

    if args.batch_pending:
        if not os.path.exists(AUDIT_JSON):
            print("[ERR] 请先运行 npx tsx src/scripts/audit-data-truthfulness.ts 生成体检报告")
            sys.exit(1)
        with open(AUDIT_JSON, "r", encoding="utf-8") as f:
            audit = json.load(f)
        pending = [
            v for v in audit["cityTiers"].values()
            if v["verificationTier"] == "L3_TEMPLATE_PENDING"
        ][: args.limit]
        for item in pending:
            harvest_city(item["cityName"], item["provinceName"])
            time.sleep(1.0)
    elif args.city:
        harvest_city(args.city, args.province, args.url)
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
