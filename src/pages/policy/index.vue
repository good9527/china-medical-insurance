<template>
  <view class="page-wrapper" @click="closeAllDropdowns">
    <!-- 全站统一全局导航 (Tab栏像素级恒定居中，永不跳动) -->
    <AppHeader currentTab="policy" />

    <view class="content-box">
      <!-- 页面简明标题与操作栏 -->
      <view class="page-intro-bar">
        <view class="intro-left">
          <view class="title-with-badge">
            <view class="page-feature-icon">
              <svg class="feature-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
                <polyline points="10 9 9 9 8 9"></polyline>
              </svg>
            </view>
            <view class="page-title-stack">
              <view class="title-row">
                <text class="page-main-title">{{ currentCity.cityName }} · 医保报销待遇</text>
                <view
                  class="city-indicator-chip"
                  :class="currentCity.provenance ? 'tier-' + currentCity.provenance.verificationTier.toLowerCase() : ''"
                >
                  <text class="city-indicator-txt">{{ currentCity.provenance?.tierLabel || '现行有效标准' }}</text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <!-- 地区切换自定义下拉框与快速搜索 -->
        <view class="toolbar-pickers-row">
          <view class="quick-search-trigger" @click="showSearchModal = !showSearchModal">
            <text class="search-trigger-txt">{{ showSearchModal ? '收起 ✕' : '快速检索城市 ↵' }}</text>
          </view>

          <!-- 省份下拉 -->
          <view class="picker-anchor">
            <view class="cyber-dropdown-trigger" :class="{ open: openDropdown === 'province' }" @click.stop="toggleDropdown('province')">
              <text class="select-val">{{ currentProvince.name }}</text>
              <text class="select-arrow" :class="{ rotated: openDropdown === 'province' }">▾</text>
            </view>
            <view class="cyber-dropdown-menu" v-if="openDropdown === 'province'" @click.stop>
              <view 
                class="dropdown-item" 
                v-for="(p, idx) in provinceList" 
                :key="p.code"
                :class="{ selected: selectedProvinceIndex === idx }"
                @click.stop="selectProvince(idx)"
              >
                <text class="item-name">{{ p.name }}</text>
                <text class="item-check" v-if="selectedProvinceIndex === idx">✓</text>
              </view>
            </view>
          </view>

          <!-- 城市下拉 -->
          <view class="picker-anchor">
            <view class="cyber-dropdown-trigger" :class="{ open: openDropdown === 'city' }" @click.stop="toggleDropdown('city')">
              <text class="select-val">{{ currentCityOption.cityName }}</text>
              <text class="select-arrow" :class="{ rotated: openDropdown === 'city' }">▾</text>
            </view>
            <view class="cyber-dropdown-menu" v-if="openDropdown === 'city'" @click.stop>
              <view 
                class="dropdown-item" 
                v-for="(c, idx) in cityOptions" 
                :key="c.cityCode"
                :class="{ selected: selectedCityIndex === idx }"
                @click.stop="selectCity(idx)"
              >
                <text class="item-name">{{ c.cityName }}</text>
                <text class="item-check" v-if="selectedCityIndex === idx">✓</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 城市快速搜索面板 -->
      <view class="search-panel" v-if="showSearchModal" @click.stop>
        <view class="input-wrap">
          <input 
            class="search-input" 
            v-model="citySearchQuery" 
            placeholder="输入城市拼音或中文（如：成都 / 拉萨 / 咸阳）" 
            :focus="true"
            @confirm="onSearchConfirm"
          />
          <text class="search-clear-btn" v-if="citySearchQuery" @click.stop="citySearchQuery = ''">✕</text>
        </view>
        <view class="search-results-list" v-if="filteredSearchCities.length > 0">
          <view 
            class="search-result-row" 
            v-for="item in filteredSearchCities" 
            :key="item.cityCode"
            @click="selectSearchedCity(item)"
          >
            <view class="row-left">
              <text class="c-name">{{ item.cityName }}</text>
              <text class="c-prov">{{ item.provinceName }}</text>
            </view>
            <text class="c-action">查看待遇 ↵</text>
          </view>
        </view>
        <view class="search-empty" v-else-if="citySearchQuery.trim()">
          <text class="empty-txt">未匹配到该城市，请尝试省份全称</text>
        </view>
      </view>

      <!-- 核心政策控制台与待遇速览一体化看板 (降维聚合，首屏直达待遇数据) -->
      <view class="policy-hero-brief-box mb-20">
        <view class="phb-top-row">
          <!-- 险种类型胶囊切换 -->
          <view class="phb-switch-group">
            <view 
              class="phb-seg-btn" 
              :class="{ active: currentType === 'employee' }"
              @click="currentType = 'employee'; persistCityChoice()"
            >
              <text class="phb-seg-title">城镇职工医保</text>
            </view>
            <view 
              class="phb-seg-btn" 
              :class="{ active: currentType === 'resident' }"
              @click="currentType = 'resident'; persistCityChoice()"
            >
              <text class="phb-seg-title">城乡居民医保</text>
            </view>
          </view>

          <!-- 快捷估算引流按钮 -->
          <view class="phb-calc-cta" @click="goToCalculator">
            <svg class="cta-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="4" y="2" width="16" height="20" rx="2"></rect>
              <line x1="8" y1="6" x2="16" y2="6"></line>
              <line x1="16" y1="14" x2="16" y2="14.01"></line>
              <line x1="8" y1="14" x2="8" y2="14.01"></line>
            </svg>
            <text class="cta-txt">带入测算实际自负 ↗</text>
          </view>
        </view>

        <!-- 一揽子待遇速览公文摘要 -->
        <view class="phb-digest-row">
          <view class="phb-digest-pill">
            <span class="phb-dot"></span>
            <text class="phb-tag-txt">{{ currentCity.cityName }} · {{ currentType === 'employee' ? '职工医保' : '居民医保' }}待遇规程</text>
          </view>
          <text class="phb-digest-body">{{ policyOneSentenceDigest }}</text>
        </view>
      </view>

      <!-- 30秒大白话政策速览卡片 (Bento 四宫格瓦片，直击老百姓最关心的4大痛点) -->
      <view class="plain-bento-grid mb-20">
        <view class="bento-tile" v-for="(card, bIdx) in plainLanguageCards" :key="bIdx">
          <view class="bento-head">
            <text class="bento-badge" :class="card.tagClass">{{ card.tag }}</text>
            <text class="bento-title">{{ card.title }}</text>
          </view>
          <text class="bento-summary">{{ card.summary }}</text>
          <text class="bento-detail">{{ card.detail }}</text>
        </view>
      </view>

      <!-- 门诊与住院待遇卡片 -->
      <view class="benefits-grid">
        <!-- 门诊待遇卡片 -->
        <view class="card">
          <view class="card-head">
            <view class="head-left">
              <text class="card-head-title">普通门诊统筹待遇</text>
            </view>
            <view class="badge-pill" :class="currentType === 'employee' ? 'badge-cyan' : 'badge-emerald'">
              <text class="badge-txt">{{ currentType === 'employee' ? '职工门诊共济' : '基层门诊统筹' }}</text>
            </view>
          </view>

          <!-- 门诊核心两要素指标 (纯净清晰，去除下方冗长描述) -->
          <view class="metric-grid">
            <view class="metric-cell">
              <text class="m-label">{{ outpatientDeductibleDisplay.label }}</text>
              <text class="m-val" :class="currentType === 'employee' ? 'text-cyan' : 'text-emerald'">{{ outpatientDeductibleDisplay.val }}</text>
            </view>
            <view class="metric-cell">
              <text class="m-label">年度统筹最高支付限额</text>
              <text class="m-val text-white">{{ outpatientCapDisplay.val }}</text>
            </view>
          </view>

          <!-- 门诊各级医疗机构报销比例对照表 -->
          <view class="table-container">
            <view class="t-row t-head">
              <text class="t-cell f-2">医疗机构等级</text>
              <text class="t-cell f-1 text-center">门诊起付</text>
              <text class="t-cell f-1 text-center">{{ currentType === 'employee' ? '在职比例' : '报销比例' }}</text>
              <text class="t-cell f-1 text-center" v-if="currentType === 'employee'">退休比例</text>
            </view>
            <view class="t-row" v-for="(tier, key) in displayOutpatientTiers" :key="key">
              <view class="t-cell f-2 tier-cell">
                <view class="tier-tag" :class="getTierTagClass(key)">{{ getTierTag(key) }}</view>
                <text class="tier-title">
                  <text class="desktop-text">{{ getTierCleanName(key, tier.tierName) }}</text>
                  <text class="mobile-text">{{ getTierMobileName(key) }}</text>
                </text>
              </view>
              <text class="t-cell f-1 text-center font-bold" :class="tier.deductible === 0 ? 'text-emerald' : 'text-slate-light'">
                {{ tier.deductible === 0 ? '0 元 (免)' : '¥' + tier.deductible }}
              </text>
              <text class="t-cell f-1 text-center font-bold text-cyan">{{ Math.round(tier.reimbursementRatio * 100) }}%</text>
              <text class="t-cell f-1 text-center font-bold text-amber" v-if="currentType === 'employee'">
                {{ Math.round((tier.reimbursementRatio + (tier.retireeRatioBonus || 0)) * 100) }}%
              </text>
            </view>
          </view>
          <!-- 门诊未覆盖医院极简注释 (替代原先3整行0%无效废行) -->
          <view class="table-footnote" v-if="currentType === 'resident' && hasUncoveredOutpatientTiers">
            <text class="footnote-txt">* 二级及以上定点医院普通门诊暂不纳入统筹报销</text>
          </view>
        </view>

        <!-- 住院待遇卡片 -->
        <view class="card">
          <view class="card-head">
            <view class="head-left">
              <text class="card-head-title">住院医疗统筹待遇</text>
            </view>
            <view class="badge-pill badge-indigo">
              <text class="badge-txt">{{ inpatientCapBadgeText }}</text>
            </view>
          </view>

          <!-- 住院核心两要素指标 (与普通门诊统筹待遇左右完美对称) -->
          <view class="metric-grid">
            <view class="metric-cell">
              <text class="m-label">基本医疗统筹年封顶线</text>
              <text class="m-val text-indigo">{{ inpatientCapDisplay }}</text>
            </view>
            <view class="metric-cell">
              <text class="m-label">定点医院起付线区间</text>
              <text class="m-val text-cyan">{{ inpatientDeductibleRangeDisplay }}</text>
            </view>
          </view>

          <!-- 住院各级医院起付线与报销比例对照表 -->
          <view class="table-container">
            <view class="t-row t-head">
              <text class="t-cell f-2">医疗机构等级</text>
              <text class="t-cell f-1 text-center">起付线</text>
              <text class="t-cell f-1 text-center">{{ currentType === 'employee' ? '在职比例' : '居民比例' }}</text>
              <text class="t-cell f-1 text-center" v-if="currentType === 'employee'">退休比例</text>
            </view>
            <view class="t-row" v-for="(tier, key) in currentPkg.inpatient.tierBenefits" :key="key">
              <view class="t-cell f-2 tier-cell">
                <view class="tier-tag" :class="getTierTagClass(key)">{{ getTierTag(key) }}</view>
                <text class="tier-title">
                  <text class="desktop-text">{{ getTierCleanName(key, tier.tierName) }}</text>
                  <text class="mobile-text">{{ getTierMobileName(key) }}</text>
                </text>
              </view>
              <text class="t-cell f-1 text-center font-bold text-white">¥{{ tier.deductible }}</text>
              <text class="t-cell f-1 text-center font-bold text-cyan">{{ Math.round(tier.reimbursementRatio * 100) }}%</text>
              <text class="t-cell f-1 text-center font-bold text-amber" v-if="currentType === 'employee'">
                {{ Math.round((tier.reimbursementRatio + (tier.retireeRatioBonus || 0)) * 100) }}%
              </text>
            </view>
          </view>

          <!-- 多次住院递减规则 -->
          <view class="memo-notice mt-12" v-if="currentPkg.inpatient.repeatedDeductibleRule">
            <text class="notice-tag">多次住院优待：</text>
            <text class="notice-txt">{{ currentPkg.inpatient.repeatedDeductibleRule }}</text>
          </view>
        </view>
      </view>

      <!-- 官方参考政策文件与权威溯源档案矩阵 -->
      <view class="card mt-24">
        <view class="card-head">
          <view class="head-left">
            <text class="card-head-title">依据的现行官方红头文件与法定溯源档案</text>
          </view>
          <view class="badge-pill badge-cyan">
            <text class="badge-txt">共 {{ currentCity.sourceDocs.length }} 份规范性文件纳管</text>
          </view>
        </view>

        <!-- 权威防盗链与查验说明提示 -->
        <view class="doc-notice-banner">
          <svg class="doc-notice-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          <text class="doc-notice-text">
            【官方溯源保障】所有待遇参数均采掘自地方医保局或人民政府现行正式红头文件。部分省市政务网设有严格的外部防盗链规则（拦截跨域外链跳转）或历史静态归档迁移。若直链提示拦截或 404，推荐点击【文号精准核验】直达官方公文公开页面。
          </text>
        </view>

        <!-- 溯源公文档案卡片网格 -->
        <view class="doc-grid">
          <view class="doc-card" v-for="doc in currentCity.sourceDocs" :key="doc.docId">
            <view class="doc-card-top">
              <view class="doc-seal-pill">
                <svg class="seal-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3 21h18"></path>
                  <path d="M5 21V7l7-4 7 4v14"></path>
                  <path d="M9 10a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v11H9z"></path>
                </svg>
                <text class="doc-type-label">现行法定规范性文件</text>
              </view>
              <text class="doc-status-tag">官方现行有效</text>
            </view>

            <text class="doc-title">{{ doc.title }}</text>
            <text class="doc-number">{{ doc.docNumber }}</text>

            <view class="doc-meta-row">
              <text class="meta-label">发文单位：</text>
              <text class="meta-val">{{ doc.issuingDept.join('、') }}</text>
            </view>

            <view class="doc-meta-row" v-if="doc.publishDate">
              <text class="meta-label">有效时期：</text>
              <text class="meta-val">{{ doc.publishDate }} 发布（{{ doc.effectiveDate }} 施行）</text>
            </view>

            <view class="doc-quote-box">
              <text class="quote-header">政策核心条款摘录：</text>
              <text class="quote-content">“{{ doc.summaryQuote }}”</text>
            </view>

            <view class="doc-actions-row">
              <view class="doc-btn btn-view" @click="openDocUrl(doc.officialUrl)">
                <view class="doc-btn-inner"><text class="doc-btn-txt">查看官网出处</text><svg class="btn-micro-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg></view>
              </view>
              <view class="doc-btn btn-search" @click="searchDocByNumber(doc.docNumber, doc.title)">
                <view class="doc-btn-inner"><text class="doc-btn-txt">文号精准核验</text><svg class="btn-micro-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></view>
              </view>
              <view class="doc-btn btn-num" @click="copyDocNumber(doc.docNumber)">
                <view class="doc-btn-inner">
                  <text class="doc-btn-txt">复制文号</text>
                  <svg class="btn-micro-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                  </svg>
                </view>
              </view>
              <view class="doc-btn btn-copy" @click="copyDocUrl(doc.officialUrl)">
                <view class="doc-btn-inner">
                  <text class="doc-btn-txt">复制链接</text>
                  <svg class="btn-micro-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                  </svg>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 悬浮回到顶部 FAB 按钮 (长公文轻快回弹) -->
    <view class="fab-back-top" :class="{ show: showBackTop }" @click="scrollToTop">
      <svg class="fab-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="18 15 12 9 6 15"></polyline>
      </svg>
      <text class="fab-txt">顶部</text>
    </view>

    <!-- 全站通用规范页脚 -->
    <AppFooter />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { onShow, onPageScroll } from '@dcloudio/uni-app';
import AppHeader from '../../components/AppHeader.vue';
import AppFooter from '../../components/AppFooter.vue';
import { provinceList, getCitiesByProvinceCode, getCityData } from '../../data/provinces';
import { allCities } from '../../data';

// 悬浮回到顶部控制
const showBackTop = ref(false);

onPageScroll((e) => {
  showBackTop.value = e.scrollTop > 350;
});

function scrollToTop() {
  uni.pageScrollTo({
    scrollTop: 0,
    duration: 350
  });
}

// 下拉菜单控制
const openDropdown = ref<string | null>(null);

function navToTab(url: string) {
  uni.switchTab({ url });
}

function closeAllDropdowns() { openDropdown.value = null; }

function toggleDropdown(type: string) {
  openDropdown.value = openDropdown.value === type ? null : type;
}

function selectProvince(idx: number) {
  selectedProvinceIndex.value = idx;
  selectedCityIndex.value = 0;
  openDropdown.value = null;
  persistCityChoice();
}

function selectCity(idx: number) {
  selectedCityIndex.value = idx;
  openDropdown.value = null;
  persistCityChoice();
}

const showSearchModal = ref(false);
const citySearchQuery = ref('');
const filteredSearchCities = computed(() => {
  const q = citySearchQuery.value.trim().toLowerCase();
  if (!q) return [];
  return allCities
    .filter(c => c.cityName.toLowerCase().includes(q) || c.provinceName.toLowerCase().includes(q))
    .slice(0, 10);
});

function selectSearchedCity(item: { cityCode: string; provinceCode: string }) {
  const pIndex = provinceList.findIndex(p => p.code === item.provinceCode);
  if (pIndex !== -1) {
    selectedProvinceIndex.value = pIndex;
    const cities = getCitiesByProvinceCode(item.provinceCode);
    const cIndex = cities.findIndex(c => c.cityCode === item.cityCode);
    if (cIndex !== -1) {
      selectedCityIndex.value = cIndex;
    }
  }
  showSearchModal.value = false;
  citySearchQuery.value = '';
  persistCityChoice();
}

function onSearchConfirm() {
  if (filteredSearchCities.value.length > 0) {
    selectSearchedCity(filteredSearchCities.value[0]);
  }
}

function persistCityChoice() {
  if (currentCityOption.value?.cityCode) {
    uni.setStorageSync('selected_medical_city_code', currentCityOption.value.cityCode);
    uni.setStorageSync('selected_policy_city_code', currentCityOption.value.cityCode);
    uni.setStorageSync('selected_policy_type', currentType.value);
  }
}

function goToCalculator() {
  persistCityChoice();
  uni.switchTab({ url: '/pages/index/index' });
}

function syncCityFromStorage() {
  try {
    const targetCityCode = uni.getStorageSync('selected_policy_city_code') || uni.getStorageSync('selected_medical_city_code');
    if (targetCityCode && targetCityCode !== currentCityOption.value.cityCode) {
      for (let pIdx = 0; pIdx < provinceList.length; pIdx++) {
        const p = provinceList[pIdx];
        const cities = getCitiesByProvinceCode(p.code);
        const cIdx = cities.findIndex(c => c.cityCode === targetCityCode);
        if (cIdx !== -1) {
          selectedProvinceIndex.value = pIdx;
          selectedCityIndex.value = cIdx;
          break;
        }
      }
    }

    const targetType = uni.getStorageSync('selected_policy_type');
    if (targetType === 'employee' || targetType === 'resident') {
      currentType.value = targetType;
    }
  } catch (e) {
    console.error('Failed to sync policy city:', e);
  }
}

onMounted(() => {
  syncCityFromStorage();
});

onShow(() => {
  syncCityFromStorage();
});

// 省市二级联动
const selectedProvinceIndex = ref(0);
const currentProvince = computed(() => provinceList[selectedProvinceIndex.value]);

const cityOptions = computed(() => getCitiesByProvinceCode(currentProvince.value.code));
const selectedCityIndex = ref(0);
const currentCityOption = computed(() => {
  const list = cityOptions.value;
  if (!list || list.length === 0) {
    return { cityCode: '610100', cityName: '西安市', provinceCode: '610000', hasData: true };
  }
  return list[selectedCityIndex.value] || list[0];
});

// 获取当前城市政策实体
const currentCity = computed(() => {
  const code = currentCityOption.value.hasData ? currentCityOption.value.cityCode : '610100';
  return getCityData(code)!;
});

// 规范核验日期推导（告别 undefined）
const cityLastUpdatedText = computed(() => {
  if (currentCity.value?.lastUpdated) return currentCity.value.lastUpdated;
  const docs = currentCity.value?.sourceDocs || [];
  for (const d of docs) {
    if (d.publishDate && d.publishDate.length >= 7) return d.publishDate;
  }
  return '2026-03-01';
});

const currentType = ref<'employee' | 'resident'>('employee');
const currentPkg = computed(() => currentCity.value[currentType.value]);

// 参保地核心待遇一句话提炼 (便于普通群众秒懂本市医保保障水平)
const policyOneSentenceDigest = computed(() => {
  const pkg = currentPkg.value;
  if (!pkg) return '';
  if (currentType.value === 'employee') {
    const dedStr = pkg.outpatient.annualDeductible !== undefined ? `（起付线 ¥${pkg.outpatient.annualDeductible}）` : '';
    const capStr = pkg.outpatient.annualCap === 0 ? '普通门诊统筹上不封顶' : `普通门诊统筹年度最高可报 ¥${pkg.outpatient.annualCap.toLocaleString()}${dedStr}`;
    const t3 = pkg.inpatient.tierBenefits.tier3;
    const t3Str = t3 ? `三级定点医院住院报销 ${Math.round(t3.reimbursementRatio * 100)}%（起付线 ¥${t3.deductible}）` : '';
    const bonus = t3?.retireeRatioBonus ? `退休人员住院比例再上浮 +${Math.round(t3.retireeRatioBonus * 100)}% 优待` : '';
    const parts = [capStr, t3Str, bonus].filter(Boolean);
    return parts.join('；') + '。';
  } else {
    const t3 = pkg.inpatient.tierBenefits.tier3;
    const t3Str = t3 ? `三级定点医院住院按 ${Math.round(t3.reimbursementRatio * 100)}% 报销（起付线 ¥${t3.deductible}）` : '';
    const maxRatio = pkg.catastrophic?.tiers?.length ? Math.max(...pkg.catastrophic.tiers.map(t => t.ratio)) : 0;
    const catStr = maxRatio > 0 ? `大病保险二次报销比例最高达 ${Math.round(maxRatio * 100)}%` : '大病保险政策兜底';
    const comm = pkg.inpatient.tierBenefits.community ? `基层医疗机构报销 ${Math.round(pkg.inpatient.tierBenefits.community.reimbursementRatio * 100)}%` : '';
    const parts = [t3Str, catStr, comm].filter(Boolean);
    return parts.join('；') + '。';
  }
});

// 30秒大白话政策速览四宫格模型 (提炼老百姓最关切的核心就医利益)
const plainLanguageCards = computed(() => {
  const pkg = currentPkg.value;
  if (!pkg) return [];
  const isEmp = currentType.value === 'employee';
  
  // 1. 门诊指南
  const commOut = pkg.outpatient.tierBenefits.community;
  const t3Out = pkg.outpatient.tierBenefits.tier3;
  const commRatio = commOut ? Math.round(commOut.reimbursementRatio * 100) : 0;
  const outDed = pkg.outpatient.annualDeductible ?? 0;
  
  const card1 = {
    title: '看门诊去哪更划算？',
    tag: '门诊指北',
    tagClass: 'bento-blue',
    summary: commRatio > 0 
      ? `首选基层社区/卫生院，报销比例高达 ${commRatio}%` 
      : '优先选择定点医疗机构规范就医',
    detail: t3Out && t3Out.reimbursementRatio > 0 
      ? `社区报销 ${commRatio}%，三甲医院报销 ${Math.round(t3Out.reimbursementRatio * 100)}%（${outDed === 0 ? '0元起报' : '满¥' + outDed + '起报'}）`
      : isEmp 
        ? `职工门诊共济保障，基层报销高达 ${commRatio}%，高级别医院比例略低`
        : `居民门诊重点保障基层社区，大医院普通门诊多不予统筹`
  };

  // 2. 住院起步
  const commIn = pkg.inpatient.tierBenefits.community;
  const t3In = pkg.inpatient.tierBenefits.tier3;
  const minDed = commIn?.deductible ?? 200;
  const maxDed = t3In?.deductible ?? 1000;
  
  const card2 = {
    title: '住院起步花多少能报？',
    tag: '住院起付',
    tagClass: 'bento-emerald',
    summary: `基层起付 ¥${minDed} 起，三级重点医院 ¥${maxDed}`,
    detail: pkg.inpatient.repeatedDeductibleRule 
      ? `${pkg.inpatient.repeatedDeductibleRule.slice(0, 30)}...` 
      : '一年内多次住院起付线享阶梯递减或按次扣除'
  };

  // 3. 生大病上限
  const inCap = pkg.inpatient.annualCap || 0;
  const inCapStr = inCap >= 9999999 ? '基本统筹上不封顶' : `基本统筹保至 ¥${(inCap / 10000).toFixed(0)}万`;
  const catTiers = pkg.catastrophic?.tiers || [];
  const maxCatRatio = catTiers.length > 0 ? Math.max(...catTiers.map(t => t.ratio)) : 0;
  const catMax = Math.round(maxCatRatio * 100);
  
  const card3 = {
    title: '生大病最高能报多少？',
    tag: '大病保障',
    tagClass: 'bento-purple',
    summary: `${inCapStr}，大病保险无缝接力`,
    detail: catMax > 0 
      ? `超基本医保封顶线后，大病保险自动二次报销最高可达 ${catMax}%`
      : '医保设多重保障体系，含大病保险/大额互助专项托底'
  };

  // 4. 优待照顾
  const retireeBonus = pkg.inpatient.tierBenefits.tier3?.retireeRatioBonus || 0;
  const retireePct = Math.round(retireeBonus * 100);
  
  const card4 = {
    title: isEmp ? '退休人员享什么优待？' : '异地就医怎么报？',
    tag: isEmp ? '退休倾斜' : '异地报销',
    tagClass: 'bento-amber',
    summary: isEmp 
      ? (retireePct > 0 ? `住院/门诊报销比例优待提高 +${retireePct}%` : '退休起付线更低，享优待倾斜')
      : '跨省就医先备案，联网医院出院直结',
    detail: isEmp 
      ? '国家医保对退休人员给予普惠倾斜，起付线更低、报销比例更高'
      : '国家医保App一分钟跨省备案，回老家或随子女居住直接刷卡结算'
  };

  return [card1, card2, card3, card4];
});

// 门诊起付线文案（精确区分【按年度累计起付】与【按就医诊次起付】及退休优待）
const outpatientDeductibleDisplay = computed(() => {
  const pkg = currentPkg.value.outpatient;
  const isPerVisit = pkg.deductibleType === 'per_visit';

  if (currentType.value === 'employee') {
    if (isPerVisit) {
      const commDed = pkg.tierBenefits.community?.deductible ?? 0;
      const t2Ded = pkg.tierBenefits.tier2?.deductible ?? pkg.annualDeductible;
      return {
        label: '门诊起付标准 (按诊次起付)',
        val: commDed === 0 ? `基层 0 元 / 医院每次 ¥${t2Ded}` : `每次 ¥${pkg.annualDeductible}`,
        hint: '按每就医诊次执行起付线，基层通常免起付或低起付，每次达标后即时按比例报销'
      };
    }

    if (pkg.annualDeductible === 0) {
      return { 
        label: '年度门诊起付线',
        val: '0 元 (免起付门槛)', 
        hint: '职工门诊免设起付门槛，门诊就诊直接按对应医院比例报销' 
      };
    }

    if (pkg.annualDeductibleRetiree !== undefined && pkg.annualDeductibleRetiree !== pkg.annualDeductible) {
      return {
        label: '年度门诊起付线',
        val: `在职 ¥${pkg.annualDeductible} / 退休 ¥${pkg.annualDeductibleRetiree}`,
        hint: `自然年度内累计自付超起付门槛（退休优待起付线 ¥${pkg.annualDeductibleRetiree}）后按比例实时报销`
      };
    }

    return {
      label: '年度门诊起付线',
      val: `¥${pkg.annualDeductible}`,
      hint: '自然年度内门诊政策范围内费用累计自付满此起付线后按比例实时报销'
    };
  } else {
    // 居民医保 (防御式判断，彻底杜绝 undefined)
    const dedVal = pkg.annualDeductible;
    if (dedVal === undefined || dedVal === null || dedVal === 0) {
      return { 
        label: '年度门诊起付线',
        val: '0 元 (免起付)', 
        hint: '在定点基层乡镇卫生院或社区卫生服务中心凭医保凭证即时结算' 
      };
    }
    return {
      label: isPerVisit ? '门诊起付标准 (按诊次)' : '年度门诊起付线',
      val: `¥${dedVal}`,
      hint: isPerVisit ? '每次就诊扣除起付线后按规定比例结算' : '自然年度内门诊政策范围内费用累计满此起付标准后按比例报销'
    };
  }
});

// 门诊封顶线文案（告别 9999999 等假数据，规范展示上不封顶与退休上浮额度）
const outpatientCapDisplay = computed(() => {
  const pkg = currentPkg.value.outpatient;
  if (pkg.annualCap >= 9999999) {
    return {
      val: '不设封顶 (上不封顶)',
      hint: currentType.value === 'employee' ? '普通门诊统筹不设年度最高封顶线，医保政策范围内费用按比例报销' : '门诊统筹不设封顶线'
    };
  }
  if (currentType.value === 'employee') {
    const retireeCap = pkg.annualCapRetiree || pkg.annualCap;
    const hint = retireeCap !== pkg.annualCap 
      ? `在职最高 ¥${pkg.annualCap}，退休人员上调优待限额 ¥${retireeCap}`
      : '自然年度内普通门诊统筹基金最高支付限额';
    return { val: `¥${pkg.annualCap}`, hint };
  }
  return { val: `¥${pkg.annualCap}`, hint: '自然年度内普通门诊统筹基金最高支付限额' };
});

// 住院封顶徽章文案（展示基本统筹与大病互助综合保障水平）
const inpatientCapBadgeText = computed(() => {
  const inPkg = currentPkg.value.inpatient;
  if (inPkg.comprehensiveCap && inPkg.comprehensiveCap > inPkg.annualCap) {
    return `基本封顶 ¥${inPkg.annualCap / 10000}万 · 大病综合保障 ¥${inPkg.comprehensiveCap / 10000}万`;
  }
  return `基本医保年封顶 ¥${inPkg.annualCap / 10000}万`;
});

// 住院核心指标与起付区间（与门诊指标卡左右严格对称）
const inpatientCapDisplay = computed(() => {
  const cap = currentPkg.value.inpatient.annualCap;
  if (!cap || cap >= 9999999) return '不设统筹限额';
  return `¥${Math.round(cap / 10000)} 万元 / 年`;
});

const inpatientDeductibleRangeDisplay = computed(() => {
  const tiers = Object.values(currentPkg.value.inpatient.tierBenefits);
  if (!tiers || tiers.length === 0) return '按定点等级设立';
  const deductibles = tiers.map((t: any) => t.deductible).filter((d: any) => typeof d === 'number');
  if (deductibles.length === 0) return '按定点等级设立';
  const min = Math.min(...deductibles);
  const max = Math.max(...deductibles);
  if (min === max) return `¥${min} / 次`;
  return `¥${min} ~ ¥${max}`;
});


// 门诊经办提醒文案
const outpatientMemoText = computed(() => {
  const pkg = currentPkg.value.outpatient;
  if (currentType.value === 'employee') {
    let text = '';
    if (pkg.annualDeductible === 0) {
      text += '职工门诊共济无起付线门槛，定点医疗机构挂号就医凭医保码直接扣减支付；';
    } else {
      const retTip = pkg.annualDeductibleRetiree ? `（退休优待 ¥${pkg.annualDeductibleRetiree}）` : '';
      text += `职工门诊共济起付线 ¥${pkg.annualDeductible}${retTip}按自然年度累计；自付超过起付线后统筹基金自动扣减支付；`;
    }
    if (pkg.annualCap >= 9999999) {
      text += '普通门诊统筹不设年度最高封顶线（上不封顶）。';
    } else {
      const retCapTip = (pkg.annualCapRetiree && pkg.annualCapRetiree !== pkg.annualCap) ? `，退休人员限额 ¥${pkg.annualCapRetiree}` : '';
      text += `直至达到年度最高支付限额（在职限额 ¥${pkg.annualCap}${retCapTip}）。`;
    }
    return text;
  } else {
    if (pkg.annualDeductible === 0) {
      return `居民门诊统筹重点保障基层就医，在定点乡镇卫生院或社区卫生服务中心免起付线即时结算（${currentCity.value.cityName}年度限额 ¥${pkg.annualCap}）。`;
    } else {
      return `城乡居民门诊统筹起付标准为 ¥${pkg.annualDeductible}，在定点医疗机构年度累计超起付线后按比例结算（${currentCity.value.cityName}年度限额 ¥${pkg.annualCap}）。`;
    }
  }
});

// 门诊表格过滤：居民医保下过滤 0% 未覆盖无效行，避免界面杂乱堆砌
const displayOutpatientTiers = computed(() => {
  const tiers = currentPkg.value.outpatient.tierBenefits;
  if (currentType.value === 'resident') {
    const activeEntries = Object.entries(tiers).filter(([_, t]) => t.reimbursementRatio > 0);
    if (activeEntries.length > 0) {
      return Object.fromEntries(activeEntries);
    }
  }
  return tiers;
});

// 是否存在未覆盖的门诊机构
const hasUncoveredOutpatientTiers = computed(() => {
  const tiers = currentPkg.value.outpatient.tierBenefits;
  return Object.values(tiers).some(t => t.reimbursementRatio === 0);
});

// 规范简洁的机构名称，杜绝重叠与长词挤压
function getTierCleanName(key: string | number, rawName: string) {
  switch (key) {
    case 'community': return '社区卫生站 / 村卫生室';
    case 'tier1': return '一级定点医院 / 卫生院';
    case 'tier2': return '二级定点医院';
    case 'tier3': return '三级定点医院';
    case 'tier3_top': return '三甲重点医院';
    default: return rawName;
  }
}

function getTierMobileName(key: string | number) {
  switch (key) {
    case 'community': return '社区/卫生室';
    case 'tier1': return '一级医院';
    case 'tier2': return '二级医院';
    case 'tier3': return '普通三级';
    case 'tier3_top': return '三甲医院';
    default: return String(key);
  }
}

function getTierTag(key: string | number) {
  switch (key) {
    case 'community': return '基层';
    case 'tier1': return '一级';
    case 'tier2': return '二级';
    case 'tier3': return '三级';
    case 'tier3_top': return '三甲';
    default: return '定点';
  }
}

function getTierTagClass(key: string | number) {
  switch (key) {
    case 'community': return 'tag-emerald';
    case 'tier1': return 'tag-blue';
    case 'tier2': return 'tag-cyan';
    case 'tier3': return 'tag-indigo';
    case 'tier3_top': return 'tag-amber';
    default: return 'tag-cyan';
  }
}

function openDocUrl(url: string) {
  if (!url || url === '#' || url.trim() === '') {
    uni.showToast({ title: '暂未提供直接公网外链', icon: 'none' });
    return;
  }
  if (typeof window !== 'undefined') {
    // 关键优化：采用 noopener + noreferrer 的动态超链接跳转，彻底剥离 Referer 避免政务网防盗链 403 阻断
    try {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noreferrer noopener';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  } else {
    copyDocUrl(url);
  }
}

function searchDocByNumber(docNumber: string, title: string) {
  const query = encodeURIComponent(`${docNumber} ${title}`);
  const searchUrl = `https://www.baidu.com/s?wd=${query}`;
  if (typeof window !== 'undefined') {
    try {
      const a = document.createElement('a');
      a.href = searchUrl;
      a.target = '_blank';
      a.rel = 'noreferrer noopener';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      window.open(searchUrl, '_blank', 'noopener,noreferrer');
    }
  } else {
    uni.setClipboardData({
      data: `${docNumber} ${title}`,
      success: () => {
        uni.showToast({ title: '发文字号已复制，可搜索核验', icon: 'none' });
      }
    });
  }
}

function copyDocNumber(docNumber: string) {
  uni.setClipboardData({
    data: docNumber,
    success: () => {
      uni.showToast({ title: '发文字号已复制: ' + docNumber, icon: 'none' });
    }
  });
}

function copyDocUrl(url: string) {
  uni.setClipboardData({
    data: url,
    success: () => {
      uni.showToast({ title: '官方链接已复制', icon: 'none' });
    }
  });
}

function handlePolicyWindowClick() {
  openDropdown.value = null;
}

function handlePolicyEscapeKey() {
  openDropdown.value = null;
  showSearchModal.value = false;
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('click', handlePolicyWindowClick);
    window.addEventListener('app-escape-key', handlePolicyEscapeKey);
  }
  syncCityFromStorage();
});

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('click', handlePolicyWindowClick);
    window.removeEventListener('app-escape-key', handlePolicyEscapeKey);
  }
});

onShow(() => {
  syncCityFromStorage();
});
</script>

<style scoped>
/* 页面主容器 */
.page-wrapper {
  min-height: 100vh;
  background: #f8fafc;
  color: #1e293b;
  box-sizing: border-box;
}

.content-box {
  width: 100%;
  max-width: 1160px;
  margin: 0 auto;
  padding: 16px 20px 40px;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

/* 页面顶部简明标题与省市切换工具条 (清新实用，去除吹嘘) */
.page-intro-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
  padding: 0;
  flex-wrap: wrap;
  gap: 12px;
}

.intro-left {
  display: flex;
  flex-direction: column;
}

.title-with-badge {
  display: flex;
  align-items: center;
  gap: 12px;
}

.page-feature-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: rgba(37, 99, 235, 0.08);
  border: 1px solid rgba(37, 99, 235, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 1px 3px rgba(37, 99, 235, 0.08);
}

.feature-svg {
  width: 20px;
  height: 20px;
  stroke: #2563eb;
}

.page-title-stack {
  display: flex;
  flex-direction: column;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.tier-cell {
  display: inline-flex !important;
  align-items: center;
  gap: 6px;
}

.tier-tag {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 4px;
  font-weight: 700;
  line-height: 1.4;
  flex-shrink: 0;
}

.tag-emerald {
  background: #ecfdf5;
  color: #059669;
  border: 1px solid #a7f3d0;
}

.tag-blue {
  background: #eff6ff;
  color: #2563eb;
  border: 1px solid #bfdbfe;
}

.tag-cyan {
  background: #f0fdfa;
  color: #0d9488;
  border: 1px solid #99f6e4;
}

.tag-indigo {
  background: #eef2ff;
  color: #4f46e5;
  border: 1px solid #c7d2fe;
}

.tag-amber {
  background: #fffbeb;
  color: #d97706;
  border: 1px solid #fde68a;
}

.doc-seal-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  padding: 0 10px;
  height: 24px;
  border-radius: 9999px;
  box-sizing: border-box;
}

.seal-svg {
  width: 13px;
  height: 13px;
  stroke: #2563eb;
  flex-shrink: 0;
}

.page-main-title {
  font-size: 22px;
  font-weight: 800;
  color: #0f172a;
  letter-spacing: -0.3px;
  line-height: 1.25;
}

.city-indicator-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(37, 99, 235, 0.06);
  border: 1px solid rgba(37, 99, 235, 0.2);
  padding: 0 10px;
  height: 24px;
  border-radius: 9999px;
  box-sizing: border-box;
}

.city-indicator-chip.tier-l1_official_verified {
  background: rgba(16, 185, 129, 0.08);
  border-color: rgba(16, 185, 129, 0.28);
}
.city-indicator-chip.tier-l1_official_verified .city-indicator-txt {
  color: #047857;
}

.city-indicator-chip.tier-l2_provincial_unified {
  background: rgba(37, 99, 235, 0.08);
  border-color: rgba(37, 99, 235, 0.25);
}
.city-indicator-chip.tier-l2_provincial_unified .city-indicator-txt {
  color: #1d4ed8;
}

.city-indicator-chip.tier-l3_template_pending {
  background: rgba(245, 158, 11, 0.1);
  border-color: rgba(245, 158, 11, 0.35);
}
.city-indicator-chip.tier-l3_template_pending .city-indicator-txt {
  color: #b45309;
}

.city-indicator-txt {
  font-size: 11.5px;
  color: #2563eb;
  font-weight: 600;
  line-height: 1;
}

.page-sub-title {
  font-size: 13px;
  color: #64748b;
  margin-top: 4px;
  line-height: 1.5;
}

/* 快速检索城市触发器与面板 */
.quick-search-trigger {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 8px;
  padding: 0 14px;
  min-height: 44px;
  height: 44px;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.search-trigger-txt {
  font-size: 12px;
  color: #2563eb;
  font-weight: 600;
  white-space: nowrap;
}

.search-panel {
  background: #ffffff;
  border: 1px solid #93c5fd;
  border-radius: 12rpx;
  padding: 12px;
  margin-bottom: 14px;
  box-shadow: 0 12rpx 32rpx rgba(37, 99, 235, 0.08);
}

.input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.search-input {
  width: 100%;
  min-height: 44px;
  height: 44px;
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 0 44px 0 12px;
  font-size: 13px;
  color: #0f172a;
  box-sizing: border-box;
}

.search-clear-btn {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  min-width: 44px;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  color: #94a3b8;
  cursor: pointer;
  box-sizing: border-box;
}

.search-results-list {
  margin-top: 10px;
  max-height: 380rpx;
  overflow-y: auto;
  border-top: 1px solid #f1f5f9;
}

.search-result-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 8px;
  border-bottom: 1px solid #f8fafc;
  cursor: pointer;
}

.search-result-row:hover {
  background: #f0fdf4;
}

.row-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.c-name {
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
}

.c-prov {
  font-size: 11.5px;
  color: #64748b;
  background: #f1f5f9;
  padding: 2px 6px;
  border-radius: 4px;
}

.c-action {
  font-size: 12px;
  color: #2563eb;
  font-weight: 600;
}

.search-empty {
  padding: 16px 0;
  text-align: center;
}

.empty-txt {
  font-size: 12px;
  color: #94a3b8;
}

/* 核心政策控制台与待遇速览一体化看板 (降维聚合，高质感金融票据风格) */
.policy-hero-brief-box {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 12px 16px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.03), 0 6px 18px -4px rgba(15, 23, 42, 0.04);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.phb-top-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.phb-switch-group {
  display: flex;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 3px;
  gap: 4px;
}

.phb-seg-btn {
  padding: 6px 14px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.18s ease;

  &:hover {
    color: #0f172a;
  }

  &.active {
    background: #ffffff;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);

    .phb-seg-title {
      color: #2563eb;
      font-weight: 700;
    }
  }
}

.phb-seg-title {
  font-size: 13px;
  font-weight: 600;
  color: #64748b;
  line-height: 1;
}

.phb-calc-cta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  color: #2563eb;
  padding: 6px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.18s ease;

  &:hover {
    background: #2563eb;
    color: #ffffff;
    border-color: #2563eb;
    box-shadow: 0 2px 8px rgba(37, 99, 235, 0.25);

    .cta-svg {
      stroke: #ffffff;
    }
  }

  &:active {
    transform: scale(0.97);
  }
}

.cta-svg {
  width: 14px;
  height: 14px;
  stroke: #2563eb;
  transition: stroke 0.18s ease;
}

.cta-txt {
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
}

.phb-digest-row {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #f8fafc;
  border: 1px solid #f1f5f9;
  border-radius: 8px;
  padding: 8px 12px;
  flex-wrap: wrap;
}

.phb-digest-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #eff6ff;
  border: 1px solid #dbeafe;
  padding: 2px 8px;
  border-radius: 4px;
  flex-shrink: 0;
}

.phb-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #2563eb;
}

.phb-tag-txt {
  font-size: 11px;
  font-weight: 700;
  color: #1d4ed8;
}

.phb-digest-body {
  font-size: 12.5px;
  color: #334155;
  line-height: 1.45;
  flex: 1;
  min-width: 240px;
}

/* 地区选择器行 */
.toolbar-pickers-row {
  display: flex;
  gap: 12rpx;
  flex-wrap: wrap;
}

.picker-anchor {
  position: relative;
}

.cyber-dropdown-trigger {
  min-height: 44px;
  height: 44px;
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  padding: 0 12px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  box-sizing: border-box;
  transition: all 0.2s;
}

.cyber-dropdown-trigger:hover,
.cyber-dropdown-trigger.open {
  border-color: #2563eb;
  background: #eff6ff;
}

.select-val {
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
}

.select-arrow {
  font-size: 11px;
  color: #64748b;
  transition: transform 0.2s;
}

.select-arrow.rotated {
  transform: rotate(180deg);
  color: #2563eb;
}

.cyber-dropdown-menu {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  min-width: 140px;
  max-height: 320px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
  overflow-y: auto;
  z-index: 100;
}

.dropdown-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 44px;
  padding: 8px 12px;
  box-sizing: border-box;
  border-bottom: 1px solid #f1f5f9;
  cursor: pointer;
}

.dropdown-item:hover { background: #f8fafc; }
.dropdown-item.selected { background: #eff6ff; }
.dropdown-item .item-name { font-size: 13px; color: #334155; font-weight: 500; }
.dropdown-item.selected .item-name { color: #2563eb; font-weight: 700; }
.dropdown-item .item-check { font-size: 12px; color: #2563eb; font-weight: 700; }

/* 身份类型切换（现代轻量胶囊风格） */
.identity-switch-bar {
  display: inline-flex;
  background: #f1f5f9;
  padding: 4px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  width: fit-content;
  align-self: flex-start;
}

.switch-pill-btn {
  padding: 8px 24px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.switch-pill-btn.active {
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.04);
}

.pill-title {
  font-size: 13px;
  font-weight: 600;
  color: #64748b;
  line-height: 1;
}

.switch-pill-btn.active .pill-title {
  color: #0f172a;
  font-weight: 700;
}

.mb-20 { margin-bottom: 20px; }
.mt-24 { margin-top: 24px; }
.mt-16 { margin-top: 16px; }
.mt-12 { margin-top: 12px; }

/* 30秒大白话速览 Bento 矩阵 */
.plain-bento-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

@media (max-width: 900px) {
  .plain-bento-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 540px) {
  .plain-bento-grid {
    grid-template-columns: 1fr;
  }
}

.bento-tile {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);

  &:hover {
    border-color: #93c5fd;
    transform: translateY(-2px);
    box-shadow: 0 6px 18px rgba(37, 99, 235, 0.08);
  }
}

.bento-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.bento-badge {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  line-height: 1.2;
}

.bento-blue {
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
}

.bento-emerald {
  background: #ecfdf5;
  color: #047857;
  border: 1px solid #a7f3d0;
}

.bento-purple {
  background: #faf5ff;
  color: #7e22ce;
  border: 1px solid #e9d5ff;
}

.bento-amber {
  background: #fffbeb;
  color: #b45309;
  border: 1px solid #fde68a;
}

.bento-title {
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
}

.bento-summary {
  font-size: 12.5px;
  font-weight: 700;
  color: #2563eb;
  line-height: 1.45;
  margin-bottom: 4px;
}

.bento-detail {
  font-size: 11.5px;
  color: #64748b;
  line-height: 1.45;
}

/* 待遇双栏 */
.benefits-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
}

@media (min-width: 900px) {
  .benefits-grid {
    grid-template-columns: 1fr 1fr;
  }
}

.card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 22px 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  box-sizing: border-box;
  overflow: hidden;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding-bottom: 14px;
  border-bottom: 1px solid #f1f5f9;
  margin-bottom: 18px;
}

.head-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-head-title {
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.2px;
  line-height: 1.3;
}

.badge-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 24px;
  padding: 0 10px;
  border-radius: 9999px;
  box-sizing: border-box;
}

.badge-cyan { background: #eff6ff; border: 1px solid #bfdbfe; }
.badge-cyan .badge-txt { color: #1d4ed8; }

.badge-emerald { background: #ecfdf5; border: 1px solid #a7f3d0; }
.badge-emerald .badge-txt { color: #047857; }

.badge-indigo { background: #eef2ff; border: 1px solid #c7d2fe; }
.badge-indigo .badge-txt { color: #4338ca; }

.badge-txt {
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1;
}

.metric-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 16px;
}

.metric-cell {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 14px;
}

.m-label { font-size: 12px; color: #64748b; display: block; font-weight: 500; }
.m-val { font-size: 20px; font-weight: 800; display: block; margin-top: 4px; color: #0f172a; }

.table-container {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  overflow: hidden;
  background: #ffffff;
}

.t-row {
  display: flex;
  padding: 10px 14px;
  align-items: center;
  border-bottom: 1px solid #f1f5f9;
  transition: background-color 0.15s ease;
}

.t-row:not(.t-head):hover {
  background-color: #f8fafc;
}

.t-row:last-child { border-bottom: none; }
.t-head { background: #f8fafc; border-bottom: 1px solid #e2e8f0; }
.t-head .t-cell { color: #64748b; font-weight: 600; font-size: 12px; }
.t-cell { font-size: 13px; color: #1e293b; }

.tier-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  overflow: hidden;
}

.tier-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 4px;
  line-height: 1.2;
  flex-shrink: 0;
}

.tag-emerald { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
.tag-blue { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; }
.tag-cyan { background: #f0fdfa; color: #0f766e; border: 1px solid #99f6e4; }
.tag-indigo { background: #eef2ff; color: #4338ca; border: 1px solid #c7d2fe; }
.tag-amber { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }

.tier-title {
  font-size: 13px;
  color: #1e293b;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.desktop-text { display: inline; }
.mobile-text { display: none; }

@media (max-width: 767px) {
  .desktop-text { display: none !important; }
  .mobile-text { display: inline !important; }
}

.table-footnote {
  padding: 8px 12px;
  background: #f8fafc;
  border-top: 1px dashed #e2e8f0;
}

.footnote-txt {
  font-size: 11px;
  color: #94a3b8;
}

.f-1 { flex: 1; }
.f-2 { flex: 2; }
.text-center { text-align: center; }
.font-med { font-weight: 500; }
.font-bold { font-weight: 700; }

.text-dark { color: #0f172a; }
.text-white { color: #0f172a; }
.text-cyan { color: #0284c7; }
.text-indigo { color: #4338ca; }
.text-amber { color: #d97706; }
.text-emerald { color: #059669; }
.text-dim { color: #64748b; font-size: 12px; }

.memo-notice {
  background: #eff6ff;
  border-left: 3px solid #2563eb;
  border-radius: 6px;
  padding: 10px 14px;
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.notice-tag { font-size: 12px; color: #1d4ed8; font-weight: 700; flex-shrink: 0; }
.notice-txt { font-size: 12px; color: #1e3a8a; line-height: 1.5; }

.doc-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
  margin-top: 14px;
}

@media (min-width: 800px) {
  .doc-grid {
    grid-template-columns: 1fr 1fr;
  }
}

.doc-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
  transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.22s ease, border-color 0.22s ease;
  box-sizing: border-box;
}

.doc-card:hover {
  transform: translateY(-2px);
  border-color: #93c5fd;
  box-shadow: 0 8px 24px rgba(37, 99, 235, 0.08);
}

.doc-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.doc-type-label {
  font-size: 11px;
  color: #1d4ed8;
  font-weight: 600;
  line-height: 1;
}

.doc-status-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: #047857;
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  padding: 0 8px;
  height: 22px;
  border-radius: 9999px;
  font-weight: 600;
  line-height: 1;
  box-sizing: border-box;
}

.doc-title {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.45;
  display: block;
}

.doc-number {
  font-size: 12px;
  color: #64748b;
  display: block;
  margin-top: 6px;
}

.doc-meta-row {
  display: flex;
  align-items: flex-start;
  font-size: 12px;
  line-height: 1.5;
  margin-top: 8px;
}

.meta-label {
  color: #64748b;
  flex-shrink: 0;
}

.meta-val {
  color: #334155;
}

.doc-quote-box {
  background: #f8fafc;
  border-left: 3px solid #3b82f6;
  padding: 10px 14px;
  border-radius: 6px;
  margin-top: 12px;
}

.quote-header {
  font-size: 11px;
  color: #2563eb;
  font-weight: 700;
  display: block;
  margin-bottom: 4px;
}

.quote-content {
  font-size: 12px;
  color: #334155;
  line-height: 1.6;
  display: block;
}

.doc-notice-banner {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 8px;
  padding: 10px 14px;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 14px;
}

.doc-notice-text {
  font-size: 12px;
  color: #166534;
  line-height: 1.55;
}

.doc-actions-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  padding-top: 16px;
}

.doc-btn {
  flex: 1;
  min-height: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  cursor: pointer;
  box-sizing: border-box;
  padding: 0 8px;
  transition: all 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}

.doc-btn:active {
  transform: scale(0.96);
}

.btn-view { background: #eff6ff; border: 1px solid #bfdbfe; }
.btn-view:hover { background: #dbeafe; }
.btn-view .doc-btn-txt { color: #1d4ed8; }

.btn-search { background: #f0fdfa; border: 1px solid #99f6e4; }
.btn-search:hover { background: #ccfbf1; }
.btn-search .doc-btn-txt { color: #0f766e; }

.btn-copy { background: #f8fafc; border: 1px solid #e2e8f0; }
.btn-copy:hover { background: #f1f5f9; }
.btn-copy .doc-btn-txt { color: #475569; }

.btn-num { background: #fdf4ff; border: 1px solid #f5d0fe; }
.btn-num:hover { background: #fae8ff; }
.btn-num .doc-btn-txt { color: #a21caf; }

.doc-btn-inner {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  width: 100%;
}

.doc-btn-txt {
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}

.btn-micro-svg {
  width: 12px;
  height: 12px;
  stroke: currentColor;
  flex-shrink: 0;
}


/* ==================== 优雅收敛微弹性动效 ==================== */
.cyber-dropdown-trigger,
.dropdown-item,
.tab-card,
.doc-btn,
.badge-pill {
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.18s ease, background-color 0.18s ease, border-color 0.18s ease !important;
  will-change: transform;
}

.cyber-dropdown-trigger:hover,
.tab-card:hover,
.doc-btn:hover {
  transform: translateY(-1rpx) scale(1.008);
}

.cyber-dropdown-trigger:active,
.dropdown-item:active,
.tab-card:active,
.doc-btn:active,
.badge-pill:active {
  transform: translateY(1rpx) scale(0.98) !important;
  transition-duration: 0.08s !important;
}


.desktop-omni-nav { display: none; }

@media (min-width: 768px) {
  .page {
    padding: 18px 28px 40px;
  }

  .desktop-omni-nav {
    display: flex;
    align-items: center;
    background: rgba(0, 0, 0, 0.45);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 9999rpx;
    padding: 4px;
    gap: 4px;
    backdrop-filter: blur(16px);
  }

  .nav-pill-item {
    padding: 6px 18px;
    border-radius: 9999rpx;
    cursor: pointer;
    transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .nav-pill-item:hover { background: rgba(255, 255, 255, 0.08); }
  .nav-pill-item.active {
    background: rgba(0, 240, 255, 0.16);
    border: 1px solid rgba(0, 240, 255, 0.4);
    box-shadow: 0 0 12px rgba(0, 240, 255, 0.2);
  }

  .nav-pill-txt { font-size: 13px; color: #94a3b8; font-weight: 600; }
  .nav-pill-item.active .nav-pill-txt { color: #00f0ff; }
}


@media (min-width: 768px) {
  .page {
    padding: clamp(12px, 1.8vh, 24px) clamp(16px, 2vw, 32px);
  }
}

@media (min-width: 768px) and (max-height: 780px) {
  .page {
    padding: 10px 18px;
  }
  .card {
    padding: 14px 18px;
  }
}

/* -------------------- 移动端响应式断点 (max-width: 767px) -------------------- */
@media (max-width: 767px) {
  .content-box {
    padding: 12px 14px calc(84px + env(safe-area-inset-bottom)) !important;
  }

  .page-intro-bar {
    padding: 0 !important;
  }

  .page {
    padding: 14px 12px 36px;
  }

  .hero-bar {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }

  .hero-left {
    align-items: flex-start;
    gap: 12px;
  }

  .hero-title {
    font-size: 19px;
  }

  .title-row {
    flex-wrap: wrap;
    gap: 8px;
  }

  .toolbar-pickers-row {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .quick-search-trigger {
    grid-column: 1 / -1;
    width: 100%;
    box-sizing: border-box;
    justify-content: center;
  }

  .picker-anchor {
    width: 100%;
  }

  .cyber-dropdown-trigger {
    width: 100%;
    justify-content: space-between;
  }

  .cyber-dropdown-menu {
    left: 0;
    right: 0;
    min-width: 100%;
    width: 100%;
    max-height: 46vh !important;
    z-index: 9999 !important;
    box-shadow: 0 16px 48px rgba(15, 23, 42, 0.18) !important;
    -webkit-overflow-scrolling: touch;
  }

  .card {
    padding: 12px 14px;
  }
}

/* -------------------- 手机端及超窄视口 (max-width: 520px) -------------------- */
@media (max-width: 520px) {
  .page {
    padding: 10px 10px 48px;
  }

  .tab-group-2 {
    grid-template-columns: 1fr;
    gap: 8px;
  }

  .tab-card {
    padding: 10px 12px;
  }

  .tab-card-title {
    font-size: 14px;
  }

  .tab-card-desc {
    font-size: 11.5px;
  }

  .hero-title {
    font-size: 19px;
  }

  .hero-desc {
    font-size: 12.5px;
    line-height: 1.5;
  }

  .card-head {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .card-head-title {
    font-size: 15px;
  }

  .badge-pill {
    align-self: flex-start;
  }

  .metric-grid {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .metric-cell {
    padding: 10px 12px;
  }

  .m-label {
    font-size: 12px;
  }

  .m-val {
    font-size: 18px;
    font-variant-numeric: tabular-nums;
  }

  .table-container {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .t-row {
    padding: 10px 12px;
  }

  .t-cell {
    font-size: 12.5px;
  }

  .t-head .t-cell {
    font-size: 12px;
    font-weight: 700;
  }

  .doc-meta-row {
    flex-direction: column;
    gap: 6rpx;
  }

  .doc-actions-row {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 8px;
  }

  .doc-btn {
    flex: 1;
    min-width: calc(50% - 6px);
    min-height: 44px;
    height: 44px;
    justify-content: center;
    padding: 0 10px;
    box-sizing: border-box;
  }

  .content-box {
    padding: 12px 12px calc(80px + env(safe-area-inset-bottom)) !important;
  }

  .policy-quick-digest-banner {
    padding: 12px 14px;
    margin-bottom: 14px;
  }

  .digest-body-text {
    font-size: 13px;
    line-height: 1.55;
  }

  .calc-shortcut-banner {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
    padding: 12px 14px;
  }

  .banner-left {
    gap: 10px;
  }

  .banner-icon-wrap {
    width: 32px;
    height: 32px;
  }

  .banner-svg {
    width: 16px;
    height: 16px;
  }

  .banner-title {
    font-size: 13px;
  }

  .banner-sub {
    font-size: 11px;
  }

  .banner-btn {
    width: 100%;
    text-align: center;
    padding: 10px;
    box-sizing: border-box;
    display: flex;
    justify-content: center;
  }

  .banner-btn-txt {
    font-size: 13px;
  }

  .quick-search-trigger {
    width: 100%;
    justify-content: center;
  }

  .fab-back-top {
    right: 16px;
    bottom: calc(68px + env(safe-area-inset-bottom));
    width: 44px;
    height: 44px;
    min-width: 44px;
    min-height: 44px;
  }
}

/* 全站通用悬浮回到顶部 FAB 按钮 */
.fab-back-top {
  position: fixed;
  right: 24px;
  bottom: calc(75px + env(safe-area-inset-bottom));
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.94);
  color: #2563eb;
  border: 1px solid rgba(226, 232, 240, 0.9);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  cursor: pointer;
  z-index: 980;
  opacity: 0;
  transform: translateY(20px) scale(0.85);
  pointer-events: none;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

.fab-back-top.show {
  opacity: 1;
  transform: translateY(0) scale(1);
  pointer-events: auto;
}

.fab-back-top:hover {
  background: #ffffff;
  color: #1d4ed8;
  transform: translateY(-2px) scale(1.05);
  box-shadow: 0 12px 28px rgba(37, 99, 235, 0.2);
}

.fab-back-top:active {
  transform: translateY(1px) scale(0.95);
}

.fab-svg {
  width: 16px;
  height: 16px;
}

.fab-txt {
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
}

.banner-btn-inner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}
.banner-btn-svg {
  width: 13px;
  height: 13px;
  stroke: #ffffff;
}
.doc-notice-svg {
  width: 18px;
  height: 18px;
  stroke: #16a34a;
  flex-shrink: 0;
  margin-top: 2px;
}
.doc-btn-inner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}
.btn-micro-svg {
  width: 12px;
  height: 12px;
  stroke: currentColor;
}

</style>
