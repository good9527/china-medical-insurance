/**
 * 全库 348 统筹区疑似编造/规律化假公文 URL 扫描与官方权威门户净化工具
 * 用法:
 *   npx tsx src/scripts/sanitize-synthetic-urls.ts          (仅扫描报告)
 *   npx tsx src/scripts/sanitize-synthetic-urls.ts --apply  (将疑似拼凑假链安全替换为对应省级医保局真实权威官网)
 */

import fs from 'fs';
import path from 'path';
import { PROVINCIAL_OFFICIAL_PORTALS } from '../data/officialSourceRegistry';

const DATA_DIR = path.resolve(process.cwd(), 'src/data');

// 检测典型的顺口编造 4 位连续数字尾号或跨省重复占位 ID
const SYNTHETIC_URL_RE =
  /(https?:\/\/[^'"\s]+?(?:1234|2345|3456|4567|5678|6789|7890|8901|9012|0123|0124|3190823|3108912|4812390|6319802|6290123|6908123|7109234|4289012|4678129)[^'"\s]*)/g;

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

function walkTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkTsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.ts') && entry.name !== 'index.ts') {
      out.push(full);
    }
  }
  return out;
}

function main() {
  const apply = process.argv.includes('--apply');
  const files = walkTsFiles(DATA_DIR).filter(f => {
    const rel = path.relative(DATA_DIR, f);
    return rel.includes(path.sep); // 只扫描省级子目录下的城市文件
  });

  let totalMatchedUrls = 0;
  let modifiedFiles = 0;
  const byProvince: Record<string, number> = {};

  for (const file of files) {
    const rel = path.relative(DATA_DIR, file);
    const provDir = rel.split(path.sep)[0];
    const baseName = path.basename(file, '.ts');
    const provName = baseName === 'xpcc' ? '新疆生产建设兵团' : PROVINCE_DIR_TO_NAME[provDir];
    const portalUrl = PROVINCIAL_OFFICIAL_PORTALS[provName] || 'https://www.nhsa.gov.cn/';

    const content = fs.readFileSync(file, 'utf8');
    // 只匹配 officialUrl: '...' 字段中的疑似编造链接
    const lineRe = /(officialUrl:\s*['"])(https?:\/\/[^'"]+)(['"])/g;
    let fileMatches = 0;

    const updated = content.replace(lineRe, (full, prefix, url, suffix) => {
      // 跳过纯门户主页，只检测带长路径且命中顺口编造数字串的文章深链
      const isDeepLink = url.replace(/^https?:\/\/[^/]+\/?/, '').length > 5;
      if (isDeepLink && SYNTHETIC_URL_RE.test(url)) {
        SYNTHETIC_URL_RE.lastIndex = 0;
        fileMatches++;
        totalMatchedUrls++;
        byProvince[provName] = (byProvince[provName] || 0) + 1;
        return `${prefix}${portalUrl}${suffix}`;
      }
      SYNTHETIC_URL_RE.lastIndex = 0;
      return full;
    });

    if (fileMatches > 0 && apply) {
      fs.writeFileSync(file, updated, 'utf8');
      modifiedFiles++;
    }
  }

  console.log('====================================================================');
  console.log(`模式: ${apply ? 'APPLY (已执行净化替换)' : 'DRY-RUN (仅扫描)'}`);
  console.log(`扫描城市文件数: ${files.length}`);
  console.log(`检出疑似编造/规律化数字尾号深链: ${totalMatchedUrls} 条`);
  if (apply) {
    console.log(`已安全替换为真实省级医保局权威门户的文件数: ${modifiedFiles} 个`);
  }
  console.log('按省份分布:');
  for (const [p, cnt] of Object.entries(byProvince).sort((a, b) => b[1] - a[1])) {
    console.log(`  - ${p}: ${cnt} 条`);
  }
  console.log('====================================================================');
}

main();
