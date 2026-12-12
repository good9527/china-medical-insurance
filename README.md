<div align="center">

# 全国医疗保险待遇估算与政策知识库平台

**China Medical Insurance Platform · 覆盖全国 348 个医保统筹区 · 公开红头文件穿透溯源**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-%E5%9C%A8%E7%BA%BF%E8%AE%BF%E9%97%AE-059669?style=flat-square&labelColor=18181b)](https://good9527.github.io/china-medical-insurance/)
[![CI](https://img.shields.io/github/actions/workflow/status/good9527/china-medical-insurance/ci.yml?style=flat-square&labelColor=18181b&color=059669&label=CI)](https://github.com/good9527/china-medical-insurance/actions/workflows/ci.yml)
[![Pages](https://img.shields.io/github/actions/workflow/status/good9527/china-medical-insurance/deploy-pages.yml?style=flat-square&labelColor=18181b&color=3b82f6&label=Pages)](https://github.com/good9527/china-medical-insurance/actions/workflows/deploy-pages.yml)
[![Coverage](https://img.shields.io/badge/Regions-348%20%2F%20348%20(100%25)-059669?style=flat-square&labelColor=18181b)](#features)
[![Assertions](https://img.shields.io/badge/Assertions-17%2C794%20Checks-3b82f6?style=flat-square&labelColor=18181b)](#quality)
[![Stack](https://img.shields.io/badge/Stack-Vue%203%20%C2%B7%20Uni--app%20%C2%B7%20TS-27272a?style=flat-square&labelColor=18181b)](#architecture)
[![License](https://img.shields.io/badge/License-MIT-27272a?style=flat-square&labelColor=18181b)](LICENSE)

[在线直达使用](https://good9527.github.io/china-medical-insurance/) · [核心特性](#features) · [架构总览](#architecture) · [本地运行](#quickstart) · [质量门禁](#quality) · [政策共建](#contribute) · [开源矩阵](#ecosystem)

</div>

<p align="center">
  <a href="https://good9527.github.io/china-medical-insurance/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/preview-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="docs/preview-light.svg" />
      <img alt="China Medical Insurance Platform Preview" src="docs/preview-dark.svg" width="100%" />
    </picture>
  </a>
</p>

---

> **在线免安装体验**：平台通过 GitHub Pages 实时构建托管，手机端与桌面端浏览器均可直接打开使用：**[https://good9527.github.io/china-medical-insurance/](https://good9527.github.io/china-medical-insurance/)**

## 项目简介

**全国医疗保险待遇估算与政策知识库平台**是面向全国参保人的民生开源工具与公开政策知识库，完整收录并结构化建模了中国内地 **31 个省、自治区、直辖市及新疆生产建设兵团下辖 348 个医保统筹区**的现行基本医疗保险待遇政策。

平台支持在移动端与 Web 端即时进行门诊、住院、大病与异地就医报销金额预估，并配套**官方红头文件穿透溯源体系**与**自动化防错巡检引擎**，持续校验数据时效性与计算一致性。

> [!NOTE]
> **合规声明**：本平台展示的所有政策参数与估算结果均依据地方医疗保障局及人民政府公开发布的规范性文件计算，仅作便民参考与政策普及用途。实际报销结算金额请以就医定点医疗机构出具的收费票据及医保信息平台实时结算单为准。

---

<a id="features"></a>
## 核心特色

1. **全国 348 统筹区全量覆盖**：
   - 完整涵盖 4 个直辖市、293 个地级市、30 个自治州、3 个盟、省直管县级行政区及新疆生产建设兵团各师部。
2. **多层次待遇估算引擎 (`src/engine/calculator.ts`)**：
   - **职工基本医疗保险**：区分在职与退休梯次、门诊共济累计起付与分段报销、门诊年度封顶线管控及退休倾斜减免。
   - **城乡居民基本医疗保险**：普通门诊统筹、“两病”（高血压 / 糖尿病）专项用药保障、基层 / 一级 / 二级 / 三级定点医疗机构住院梯次支付。
   - **大病保险 / 职工大额医疗费用补助**：合规自付段扣除、分段累进报销比例及超高额费用兜底计算。
   - **跨省 / 跨地市异地就医直接结算**：覆盖异地长期居住、转诊转院备案以及未备案急诊 / 临时外出扣减计算。
3. **官方红头文件穿透溯源**：
   - 每条政策数据均绑定地方医保局（`ybj.*.gov.cn`）或人民政府（`*.gov.cn`）现行规范性文件的发文字号、发文单位、施行日期与官方来源链接，避免二手非官方口径误差。
4. **7 重自动化防错与校验门禁 (`npm run check:all`)**：
   - **政策规范审计**：拦截字段缺失、空值及逻辑冲突；
   - **智能防错规则库**：自动识别报销比例倒挂、异常起付线等错误；
   - **法定特例白名单**：针对各地真实红头特例（如北京二级 `78%`、成都高档三级 `68%`、德州 `72%` 等）建立可审计白名单；
   - **定期随机抽检与级联排查**：支持随机抽取 35 城巡检，并在触发单点告警时联动全局审计；
   - **全域场景自动化断言**：持续维护高精度测算断言套件（详见 `docs/.calc_test_summary.json`，累计 `17,794` 项断言校验）。
5. **便民实用功能**：
   - **双城政策横向对比**：直观比对两地起付线、门诊限额与各级医院住院报销比例；
   - **预估凭证导出**：一键生成精算摘要凭证卡片，方便向家中长辈说明或保存备用；
   - **全国 12393 服务专线索引**：内置 348 个统筹区医保经办咨询热线与经办指引。

---

<a id="architecture"></a>
## 架构总览

```text
china-medical-insurance/
├── src/
│   ├── data/                        # 全国 348 统筹区政策数据库（按省、市结构化维护）
│   ├── engine/                      # 核心估算与自动化质检引擎
│   │   ├── calculator.ts            # 门诊 / 住院 / 大病 / 异地就医报销核心算子
│   │   ├── inspector/               # 智能防错规则库 (rules.ts) 与巡检引擎 (inspector.ts)
│   │   └── __tests__/               # 自动化测算断言测试集
│   ├── pages/                       # Uni-app 前端页面（home / index / policy / ranking / remote / service / correction）
│   └── scripts/                     # 数据校验、深度审计、官网监测与测算套件入口
│       ├── validate-cities.ts       # 数据规范校验 (`audit:data`)
│       ├── run-smart-inspection.ts  # 智能防错体检 (`audit:smart` / `audit:patrol`)
│       ├── deep-nationwide-audit.ts # 深度公文一致性审计 (`audit:deep`)
│       ├── monitor-policies.ts      # 医保官网连通性与健康监控 (`monitor:policies`)
│       └── run-calculator-suite.ts  # 测算场景断言套 (`test:calc`)
├── docs/                            # 审计基线报告与预览资源
└── .github/
    ├── workflows/                   # CI 验证 (ci.yml)、Pages 发布 (deploy-pages.yml) 与定时巡检
    └── ISSUE_TEMPLATE/              # 政策纠偏反馈模板
```

---

<a id="quickstart"></a>
## 本地运行与构建

推荐使用 **Node.js 18+** 或 **Node.js 20+ / 22+**：

```bash
# 1. 克隆仓库
git clone https://github.com/good9527/china-medical-insurance.git
cd china-medical-insurance

# 2. 安装依赖
npm install

# 3. 启动 H5 本地开发服务器（热重载）
npm run dev:h5
```

启动成功后，使用浏览器访问终端输出的地址（默认如 `http://localhost:5173/`）即可预览。

---

<a id="quality"></a>
## 自动化校验与质量门禁

本项目建立了覆盖类型检查、数据规范审计、官网状态监控与测算回归验证的自动化校验门禁：

| 指令 | 说明 |
|---|---|
| `npm run check:all` | **全链路校验**：依次执行类型检查、数据审计、智能体检、深度公文审计、官网监测、测算断言与 H5 生产构建 |
| `npm run test:calc` | **测算断言回归**：运行门诊、住院、大病与异地场景计算断言套件（汇总于 `docs/.calc_test_summary.json`） |
| `npm run audit:deep` | **深度公文审计**：穿透核查 348 个统筹区政策字段、公文字号与逻辑一致性 |
| `npm run audit:smart` | **智能防错体检**：扫描各统筹区是否存在报销比例倒挂、限额异常等配置冲突 |
| `npm run audit:patrol` | **随机巡查管道**：随机抽取 35 个统筹区执行高频抽查核验 |
| `npm run build:h5` | **H5 生产构建**：生成纯静态前端产物，用于 GitHub Pages 或静态托管部署 |

---

## 部署上线

本项目通过 [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) 实现主分支提交后自动构建与发布。校验通过后静态产物自动部署至 GitHub Pages：

- **线上访问地址**：[https://good9527.github.io/china-medical-insurance/](https://good9527.github.io/china-medical-insurance/)

---

<a id="contribute"></a>
## 政策共建与纠偏反馈

各地医疗保险待遇政策随年度统筹文件动态微调。若发现所在统筹区的起付线、报销比例或封顶线与最新政府公开文件存在差异，欢迎协助更新：

1. 提交 [**政策纠偏 Issue**](https://github.com/good9527/china-medical-insurance/issues/new?template=policy_update.yml)，附上地方医保局规范性文件文号或官方原文链接。
2. 或直接发起 **Pull Request**：更新 `src/data/<省份>/<城市>.ts` 政策参数，并同步运行本地校验脚本验证断言通过。

---

<a id="ecosystem"></a>
## 开源项目矩阵

| 项目 | 定位 | 核心特性 |
|---|---|---|
| [**Claude-Desktop-Chinese**](https://github.com/good9527/Claude-Desktop-Chinese) | Claude Desktop 全量汉化 | 22,337 词条 100% 覆盖、ICU AST 零维校验、MSIX 受保护目录穿透、PowerShell 5.1/7+ 零 BOM |
| [**Antigravity-Chinese-Patch**](https://github.com/good9527/Antigravity-Chinese-Patch) | Google Antigravity 汉化补丁 | 四级自愈守护、内存流热注入、动态额度解析、111 项 CI 对抗测试 |
| [**win-automation-mcp**](https://github.com/good9527/win-automation-mcp) | Windows 桌面自动化 MCP | 原生 Win32 / UIAutomation API、13 个离线 MCP 工具、毫秒级窗口与键鼠控制 |
| [**ovobj-converter**](https://github.com/good9527/ovobj-converter) | 奥维 `.ovobj` 矢量解码器 | 纯 Python 二进制逆向解析与编码、支持 SHP/DXF/GeoJSON/KML 等多格式转换 |
| [**china-medical-insurance**](https://github.com/good9527/china-medical-insurance) | 全国医保待遇估算平台 | **本项目**：覆盖 348 个统筹区公开政策、红头公文溯源 · [在线访问](https://good9527.github.io/china-medical-insurance/) |

---

## 开源许可证与联系

- **开源协议**：[MIT License](LICENSE)
- **技术反馈与联系邮箱**：[keepkid0824@gmail.com](mailto:keepkid0824@gmail.com)
