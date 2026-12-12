/**
 * 全国 348 统筹区长期自我迭代与自愈审计引擎 (Self-Healing Audit Engine)
 *
 * 核心能力：
 * 1. 跨城复用伪造深链自动聚类检测与安全自愈（--heal）
 *    - 同一 5 位+ 文章 ID 若在不同地市域名/跨省域间复用，判定为模板拼凑假链
 *    - 自动安全回退至对应省份权威医保局官网门户（PROVINCIAL_OFFICIAL_PORTALS）
 *    - 合法的同省多市共享省级统一红头直链（相同省级门户域名）予以保留
 * 2. 高精度文数自洽与参数逻辑单调性审计
 *    - 封顶线倒挂检测（退休封顶 < 在职封顶）
 *    - 分级诊疗报销梯次单调性检测（基层 >= 一级 >= 二级 >= 三级 >= 三甲；起付线反向递增）
 *    - 按次起付漏标、退休加点与原文冲突检测、日期格式合法性检查
 * 3. 可选真实联网存活探测（--live）
 *    - 对全国 32 个省级医保局权威门户及抽样地市官网执行 HTTP 探测
 * 4. 产出结构化自愈报告（docs/SELF_HEALING_REPORT.json & docs/SELF_HEALING_HEALTH_REPORT.md）
 *    供 GitHub Actions 无人值守定时自愈与漂移告警 Issue 消费
 */

import fs from 'fs';
import path from 'path';
import { allCities } from '../data';
import {
  PROVINCIAL_OFFICIAL_PORTALS,
  getNationalProvenanceStats
} from '../data/officialSourceRegistry';
import type { CityInsuranceData, HospitalTier } from '../data/types';

const DATA_DIR = path.resolve(process.cwd(), 'src/data');
const JSON_REPORT_PATH = path.resolve(process.cwd(), 'docs/SELF_HEALING_REPORT.json');
const MD_REPORT_PATH = path.resolve(process.cwd(), 'docs/SELF_HEALING_HEALTH_REPORT.md');

interface DocUrlRef {
  file: string;
  provinceDir: string;
  provinceName: string;
  cityName: string;
  url: string;
  hostname: string;
  articleId: string;
  isProvincialPortalHost: boolean;
}

export interface ConsistencyWarning {
  cityCode: string;
  cityName: string;
  provinceName: string;
  rule: string;
  detail: string;
}

interface UrlProbeResult {
  name: string;
  url: string;
  ok: boolean;
  status: number | string;
}

const PROVINCE_DIR_TO_NAME: Record<string, string> = {
  beijing: '北京市',
  tianjin: '天津市',
  shanghai: '上海市',
  chongqing: '重庆市',
  hebei: '河北省',
  shanxi: '山西省',
  neimenggu: '内蒙古自治区',
  liaoning: '辽宁省',
  jilin: '吉林省',
  heilongjiang: '黑龙江省',
  jiangsu: '江苏省',
  zhejiang: '浙江省',
  anhui: '安徽省',
  fujian: '福建省',
  jiangxi: '江西省',
  shandong: '山东省',
  henan: '河南省',
  hubei: '湖北省',
  hunan: '湖南省',
  guangdong: '广东省',
  guangxi: '广西壮族自治区',
  hainan: '海南省',
  sichuan: '四川省',
  guizhou: '贵州省',
  yunnan: '云南省',
  xizang: '西藏自治区',
  shaanxi: '陕西省',
  gansu: '甘肃省',
  qinghai: '青海省',
  ningxia: '宁夏回族自治区',
  xinjiang: '新疆维吾尔自治区'
};

function getHost(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

const PROVINCIAL_PORTAL_HOSTS = new Set<string>(
  Object.values(PROVINCIAL_OFFICIAL_PORTALS)
    .map(u => getHost(u))
    .filter(Boolean)
);

function walkCityTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkCityTsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.ts') && entry.name !== 'index.ts') {
      const rel = path.relative(DATA_DIR, full);
      if (rel.includes(path.sep)) {
        out.push(full);
      }
    }
  }
  return out;
}

function scanDuplicateArticleUrls(): {
  duplicateClusters: { articleId: string; hitCount: number; hosts: string[]; files: string[] }[];
  urlsToHeal: Map<string, { file: string; provinceName: string; urls: Set<string> }>;
  totalDuplicateUrls: number;
} {
  const files = walkCityTsFiles(DATA_DIR);
  const refsById = new Map<string, DocUrlRef[]>();

  for (const file of files) {
    const rel = path.relative(DATA_DIR, file);
    const provDir = rel.split(path.sep)[0];
    const base = path.basename(file, '.ts');
    const provName = base === 'xpcc' ? '新疆生产建设兵团' : PROVINCE_DIR_TO_NAME[provDir];
    const content = fs.readFileSync(file, 'utf8');
    const cityMatch = content.match(/cityName:\s*['"]([^'"]+)['"]/);
    const cityName = cityMatch ? cityMatch[1] : base;

    const urlRe = /officialUrl:\s*['"](https?:\/\/[^'"]+)['"]/g;
    let m: RegExpExecArray | null;
    while ((m = urlRe.exec(content)) !== null) {
      const u = m[1];
      let parsed: URL;
      try {
        parsed = new URL(u);
      } catch {
        continue;
      }
      // 仅对包含实质文章路径的深链检测文章 ID
      if (parsed.pathname.length <= 5) continue;
      const ids = parsed.pathname.match(/(\d{5,})/g);
      if (!ids || ids.length === 0) continue;
      const articleId = ids[ids.length - 1];
      const hostname = parsed.hostname.toLowerCase();

      if (!refsById.has(articleId)) refsById.set(articleId, []);
      refsById.get(articleId)!.push({
        file,
        provinceDir: provDir,
        provinceName: provName,
        cityName,
        url: u,
        hostname,
        articleId,
        isProvincialPortalHost: PROVINCIAL_PORTAL_HOSTS.has(hostname)
      });
    }
  }

  const duplicateClusters: { articleId: string; hitCount: number; hosts: string[]; files: string[] }[] = [];
  const urlsToHeal = new Map<string, { file: string; provinceName: string; urls: Set<string> }>();
  let totalDuplicateUrls = 0;

  for (const [articleId, refs] of refsById.entries()) {
    const distinctFiles = new Set(refs.map(r => r.file));
    if (distinctFiles.size < 2) continue;

    const distinctHosts = new Set(refs.map(r => r.hostname));
    const distinctProvinces = new Set(refs.map(r => r.provinceName));
    const allSameProvPortalHost =
      distinctProvinces.size === 1 &&
      distinctHosts.size === 1 &&
      refs[0].isProvincialPortalHost;

    // 同一省份多个地市引用完全相同的省级医保局域名红头直链视为合法共享；
    // 否则（不同地市域名/跨省份复用同一文章 ID）判定为拼凑假链
    if (allSameProvPortalHost) continue;

    totalDuplicateUrls += refs.length;
    duplicateClusters.push({
      articleId,
      hitCount: refs.length,
      hosts: Array.from(distinctHosts),
      files: Array.from(distinctFiles).map(f => path.relative(DATA_DIR, f).replace(/\\/g, '/'))
    });

    for (const r of refs) {
      if (!urlsToHeal.has(r.file)) {
        urlsToHeal.set(r.file, { file: r.file, provinceName: r.provinceName, urls: new Set() });
      }
      urlsToHeal.get(r.file)!.urls.add(r.url);
    }
  }

  duplicateClusters.sort((a, b) => b.hitCount - a.hitCount);
  return { duplicateClusters, urlsToHeal, totalDuplicateUrls };
}

function healDuplicateUrls(
  urlsToHeal: Map<string, { file: string; provinceName: string; urls: Set<string> }>
): { healedFiles: number; healedUrls: number } {
  let healedFiles = 0;
  let healedUrls = 0;

  for (const entry of urlsToHeal.values()) {
    const portalUrl = PROVINCIAL_OFFICIAL_PORTALS[entry.provinceName] || 'https://www.nhsa.gov.cn/';
    let content = fs.readFileSync(entry.file, 'utf8');
    let fileChanged = 0;

    content = content.replace(/(officialUrl:\s*['"])(https?:\/\/[^'"]+)(['"])/g, (full, pre, url, post) => {
      if (entry.urls.has(url)) {
        fileChanged++;
        healedUrls++;
        return `${pre}${portalUrl}${post}`;
      }
      return full;
    });

    if (fileChanged > 0) {
      fs.writeFileSync(entry.file, content, 'utf8');
      healedFiles++;
    }
  }

  return { healedFiles, healedUrls };
}

function checkCityConsistency(cities: CityInsuranceData[]): ConsistencyWarning[] {
  const warnings: ConsistencyWarning[] = [];
  const tierOrder: HospitalTier[] = ['community', 'tier1', 'tier2', 'tier3', 'tier3_top'];

  for (const c of cities) {
    // 1. 封顶线倒挂检查
    if (
      c.employee.outpatient.annualCapRetiree !== undefined &&
      c.employee.outpatient.annualCapRetiree < c.employee.outpatient.annualCap
    ) {
      warnings.push({
        cityCode: c.cityCode,
        cityName: c.cityName,
        provinceName: c.provinceName,
        rule: 'OP_CAP_INVERSION',
        detail: `职工门诊退休封顶(${c.employee.outpatient.annualCapRetiree})低于在职封顶(${c.employee.outpatient.annualCap})`
      });
    }

    if (
      c.employee.inpatient.annualCapRetiree !== undefined &&
      c.employee.inpatient.annualCapRetiree < c.employee.inpatient.annualCap
    ) {
      warnings.push({
        cityCode: c.cityCode,
        cityName: c.cityName,
        provinceName: c.provinceName,
        rule: 'IP_CAP_INVERSION',
        detail: `职工住院退休封顶(${c.employee.inpatient.annualCapRetiree})低于在职封顶(${c.employee.inpatient.annualCap})`
      });
    }

    // 2. 分级医院比例单调不增、起付线单调不减检查
    const checkTierMonotonicity = (
      scene: string,
      tiers: CityInsuranceData['employee']['outpatient']['tierBenefits']
    ) => {
      for (let i = 0; i < tierOrder.length - 1; i++) {
        const a = tiers[tierOrder[i]];
        const b = tiers[tierOrder[i + 1]];
        if (!a || !b) continue;
        if (a.reimbursementRatio + 1e-6 < b.reimbursementRatio) {
          warnings.push({
            cityCode: c.cityCode,
            cityName: c.cityName,
            provinceName: c.provinceName,
            rule: 'RATIO_MONOTONICITY',
            detail: `${scene}报销比例倒挂: ${tierOrder[i]}(${a.reimbursementRatio}) < ${tierOrder[i + 1]}(${b.reimbursementRatio})`
          });
        }
        if (a.deductible > b.deductible) {
          warnings.push({
            cityCode: c.cityCode,
            cityName: c.cityName,
            provinceName: c.provinceName,
            rule: 'DEDUCTIBLE_MONOTONICITY',
            detail: `${scene}起付线倒挂: ${tierOrder[i]}(${a.deductible}) > ${tierOrder[i + 1]}(${b.deductible})`
          });
        }
      }
    };

    checkTierMonotonicity('职工门诊', c.employee.outpatient.tierBenefits);
    checkTierMonotonicity('职工住院', c.employee.inpatient.tierBenefits);
    checkTierMonotonicity('居民住院', c.resident.inpatient.tierBenefits);

    // 3. 门诊原文"按次起付"而代码未标 deductibleType: 'per_visit'
    const opDoc =
      c.sourceDocs.find(d => d.docId === c.employee.outpatient.sourceDocId) || c.sourceDocs[0];
    const quote = opDoc?.summaryQuote || '';
    if (
      /按次(?:设|起付)|每次\d+元|次均起付/.test(quote) &&
      c.employee.outpatient.deductibleType !== 'per_visit'
    ) {
      warnings.push({
        cityCode: c.cityCode,
        cityName: c.cityName,
        provinceName: c.provinceName,
        rule: 'PER_VISIT_TAG_MISSING',
        detail: `原文包含按次起付表述但 deductibleType 未设为 per_visit`
      });
    }

    // 4. 退休报销比例明确不区分但代码设了加点
    if (/不区分在职(?:与|和)?退休|报销比例一致/.test(quote)) {
      const hasBonus = Object.values(c.employee.outpatient.tierBenefits).some(
        t => (t.retireeRatioBonus || 0) > 0
      );
      if (hasBonus) {
        warnings.push({
          cityCode: c.cityCode,
          cityName: c.cityName,
          provinceName: c.provinceName,
          rule: 'RETIREE_BONUS_CONFLICT',
          detail: `原文称在职退休比例一致但配置了 retireeRatioBonus > 0`
        });
      }
    }

    // 5. 更新日期格式检验
    if (!c.lastUpdated || !/^\d{4}-\d{2}-\d{2}$/.test(c.lastUpdated)) {
      warnings.push({
        cityCode: c.cityCode,
        cityName: c.cityName,
        provinceName: c.provinceName,
        rule: 'INVALID_LAST_UPDATED',
        detail: `lastUpdated 字段缺失或格式非 YYYY-MM-DD: "${c.lastUpdated}"`
      });
    }
  }

  return warnings;
}

async function checkUrl(name: string, url: string, timeoutMs = 6000): Promise<UrlProbeResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    clearTimeout(timer);
    if (res.status === 405 || res.status === 403) {
      const c2 = new AbortController();
      const t2 = setTimeout(() => c2.abort(), timeoutMs);
      try {
        const res2 = await fetch(url, {
          method: 'GET',
          redirect: 'follow',
          signal: c2.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        });
        clearTimeout(t2);
        return { name, url, ok: res2.status >= 200 && res2.status < 400, status: res2.status };
      } catch (e2: any) {
        clearTimeout(t2);
        return { name, url, ok: false, status: e2?.name === 'AbortError' ? 'TIMEOUT' : 'NET_ERR' };
      }
    }
    return { name, url, ok: res.status >= 200 && res.status < 400, status: res.status };
  } catch (e: any) {
    clearTimeout(timer);
    return { name, url, ok: false, status: e?.name === 'AbortError' ? 'TIMEOUT' : 'NET_ERR' };
  }
}

async function runPool<T, R>(items: T[], concurrency: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
  return results;
}

async function main() {
  const doHeal = process.argv.includes('--heal');
  const doLive = process.argv.includes('--live');

  console.log('====================================================================');
  console.log('  全国 348 统筹区自我迭代与自愈审计引擎 (Self-Healing Audit)');
  console.log('====================================================================\n');

  const initialScan = scanDuplicateArticleUrls();
  console.log(`[1] 跨城复用文章 ID 聚类检测: 发现 ${initialScan.duplicateClusters.length} 组重复 ID, 共影响 ${initialScan.totalDuplicateUrls} 条公文深链`);

  let healedFiles = 0;
  let healedUrls = 0;
  let postScan = initialScan;

  if (doHeal && initialScan.totalDuplicateUrls > 0) {
    const res = healDuplicateUrls(initialScan.urlsToHeal);
    healedFiles = res.healedFiles;
    healedUrls = res.healedUrls;
    postScan = scanDuplicateArticleUrls();
    console.log(`[HEAL] 已安全自愈 ${healedFiles} 个城市文件中的 ${healedUrls} 条拼凑深链 -> 剩余重复深链: ${postScan.totalDuplicateUrls} 条`);
  }

  const consistencyWarnings = checkCityConsistency(allCities);
  console.log(`[2] 高精度文数与单调性自洽检查: 发现 ${consistencyWarnings.length} 项待核修告警`);
  for (const w of consistencyWarnings.slice(0, 15)) {
    console.log(`    - [${w.provinceName} ${w.cityName} (${w.cityCode})] ${w.rule}: ${w.detail}`);
  }

  const provenanceStats = getNationalProvenanceStats(allCities);
  console.log(
    `[3] 全国可信度分层: L1 已核验=${provenanceStats.l1Count} | L2 省级统筹=${provenanceStats.l2Count} | L3 待核验=${provenanceStats.l3Count} | 核验覆盖率=${provenanceStats.verifiedRate}%`
  );

  let liveProbe: {
    provincialPortalsTotal: number;
    provincialPortalsAlive: number;
    aliveRate: string;
    failedPortals: UrlProbeResult[];
  } | null = null;

  if (doLive) {
    console.log('\n[4] 正在对全国 32 个省级权威医保局官网执行 HTTP 存活探测...');
    const entries = Object.entries(PROVINCIAL_OFFICIAL_PORTALS);
    const probeResults = await runPool(entries, 12, ([prov, u]) => checkUrl(prov, u, 6000));
    const alive = probeResults.filter(r => r.ok);
    const failed = probeResults.filter(r => !r.ok);
    liveProbe = {
      provincialPortalsTotal: entries.length,
      provincialPortalsAlive: alive.length,
      aliveRate: `${((alive.length / entries.length) * 100).toFixed(1)}%`,
      failedPortals: failed
    };
    console.log(`    - 省级门户实测可达: ${alive.length}/${entries.length} (${liveProbe.aliveRate})`);
  }

  const needsAttention = postScan.totalDuplicateUrls > 0 || consistencyWarnings.length > 0;
  const reportObj = {
    generatedAt: new Date().toISOString(),
    totalCities: allCities.length,
    healedFiles,
    healedDuplicateUrls: healedUrls,
    remainingDuplicateClusters: postScan.duplicateClusters.length,
    remainingDuplicateUrls: postScan.totalDuplicateUrls,
    duplicateSample: postScan.duplicateClusters.slice(0, 20),
    consistencyWarningsCount: consistencyWarnings.length,
    consistencyWarnings,
    provenanceStats: {
      total: provenanceStats.total,
      l1Count: provenanceStats.l1Count,
      l2Count: provenanceStats.l2Count,
      l3Count: provenanceStats.l3Count,
      verifiedRate: provenanceStats.verifiedRate
    },
    liveProbe,
    needsAttention
  };

  fs.mkdirSync(path.dirname(JSON_REPORT_PATH), { recursive: true });
  fs.writeFileSync(JSON_REPORT_PATH, JSON.stringify(reportObj, null, 2), 'utf8');

  // 生成 Markdown 摘要供 GitHub Actions / Issue 报告消费 (严格遵守 0-Emoji 规范)
  let md = `# 全国 348 统筹区自动化自愈与数据核验报告\n\n`;
  md += `- **生成时间**: ${reportObj.generatedAt}\n`;
  md += `- **统筹区总数**: ${reportObj.totalCities} 个\n`;
  md += `- **官方核验覆盖**: L1 独立核验 **${provenanceStats.l1Count}** + L2 省级统筹 **${provenanceStats.l2Count}** (综合核验率 **${provenanceStats.verifiedRate}%**) | L3 待逐城核验 **${provenanceStats.l3Count}** 个\n`;
  md += `- **跨城伪造深链自愈**: 本次修复 **${healedUrls}** 条 | 剩余跨城重复假链 **${postScan.totalDuplicateUrls}** 条\n`;
  md += `- **逻辑与文数自洽告警**: **${consistencyWarnings.length}** 项\n`;
  if (liveProbe) {
    md += `- **省级官方门户实时存活探测**: **${liveProbe.provincialPortalsAlive}/${liveProbe.provincialPortalsTotal}** (${liveProbe.aliveRate})\n`;
  }
  if (consistencyWarnings.length > 0) {
    md += `\n## 待校准文数一致性告警明细\n\n| 省份 | 统筹区 | 规则编码 | 详情 |\n| :--- | :--- | :--- | :--- |\n`;
    for (const w of consistencyWarnings) {
      md += `| ${w.provinceName} | ${w.cityName} (${w.cityCode}) | \`${w.rule}\` | ${w.detail} |\n`;
    }
  }
  fs.writeFileSync(MD_REPORT_PATH, md, 'utf8');

  console.log(`\n[+] 报告已写入:\n    - ${JSON_REPORT_PATH}\n    - ${MD_REPORT_PATH}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
