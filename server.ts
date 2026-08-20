import express from "express";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client Lazily & Safely
let _ai: any = null;
function getGeminiClient() {
  if (!_ai) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn("WARNING: GEMINI_API_KEY environment variable is not defined. Falling back to structured templates.");
      return null;
    }
    _ai = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return _ai;
}

// Kyoto/Japan
const kyotoImages = [
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCa-yP6bpzc2_ECaS9UfilhIFTYXtJn_tlS04WQ8qrxISEGKRANb_uHyHAZwTZkjrecQzN_Y9kPo4UXtJDiKifezrBC1lzdGwaPkh3OQzq4YO7X0xRw_-9RLKndv4vAGU7p8ZzwflW_in9Jqs-pIXgK-S2SZilEvFlayFr2J3aeGxDyMYDagGFVj3qb2n1xBV2qtEQkbd0U08s10iqjlloFb-PFzdiCh8LmvIJkepBBl6cYrYu-_5HMlcn6hm3nK8W55KS2yZP8u3Y", // rock zen
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDfcLfnhis0ckpt4Wo9I8Sfib5DiMGS7QMtqWN1IgNuj07tHQpBjDb9Gg7umgt-jOMjhJMKPTXsepdmCEE6mSB_2sRdUkOxK4lt1gTOnADV8uki-Uv_TUT0OFqnQ3woLWBIMII88bPI1b2e7DHgvzvm4PXFBQV-vS95xMPAVuWLtxJqNdLZ5fEUxmyyZc2XDPL0i7gM6AQ095IhEoeF73fQ2RQTZUbhqS07LpSybv-W-rJG09LHJgrXr0-guP2A3Y3SvLWHidZHtqk", // tea ceremony
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDMnQB3f3RcDLVI2kvmnLpDDIadtG_Qdko36N97yN6Vmgg6gvw8A3baaHfTeboDpW-sPtIaPFYKCimzo8mksV9ce_BjiQ7QN9-t0hoqGPk4-OngZxhATDFWGL5g3J4BsihSXKBOadPTcQAGGW0-USGfkBF8kQ3wEUojk_hzeYsJM_yvmacJI03vwyh6gPii4-7rXUZdzekQg3HXpqbXod082rkXEDEA33U0ER9ZW7HCzNbClf4IT8QNNuJSDD6ZkL5FqxvFO8l_rj4", // traditional street
  "https://lh3.googleusercontent.com/aida-public/AB6AXuAxKuaIflbx9L8mvK3C5kc4Ehy-WUYSMQa9KElmJfGVmU7ja01P8wf4wxk6xAWh04forYSP-MdU-5HNWq5_S-vjA3MYlS8QPlUm3oRh_kQ0Y69IJxW0fW96mt-XHBcK6-3sY4uhnwzAX_qVk0rrEBahBNWV3rI5StpACZbi9Dw0_mg1Pws0tKTq5xYBKg35VSlauISpaP2hDKgfpHbmCkffolztc2dVzQia9c4yeIJB43-ELpegezKeSZHDu6WCcl1795QwKr5ztIk", // moss rock
  "https://lh3.googleusercontent.com/aida-public/AB6AXuA4wd6LDLt3Q04xlPlfhCug8hAO_oF7JuNXgho009V_uzruM5K6iusg2Eyx7rYcS5Enz1ZtqQv0QlpBqJI9IQEtBHs1hPhENxRbGM62WuAda2gWYpG0Bs4ZsKleWjx--u3wvglJui4qWzQFxPOh_ZiruEONQZSVroCFdSHAtHvl4LnessPp7yXNaVxolObh2JlboFNZNDKrY7Ssb5ZOgocwEiZRq1CYIZszhJOtd7MVXBCOYCOqo3btBYJJ9BAWzB6WSnarnQjR6iI", // zen garden view
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDumd3OUQ8cfPUVItd2qWTc0okEB0ZOSPihvDDnAdpX6Bt7pG7mMipU0f4la728ZGsWOOaCe8_JACuHNvJOeeLTPMryt-sXxR8U08j80Th7fVEnIn-EDpordmIfhpPKKj0keHA4HT8A5tPaXTAgFghKAejz3uBPOKLhc0k41e2mUflQ0jCTChwaUi3WHTlnF_cxKEVUaLix5p_8ld6zo8bCwnrFIsACwT9G0roSiBrYK7kksHZUj_CM_aj3apesu4R3phPH61ajFWc"  // maple house
];

// Paris/France
const parisImages = [
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCNAQ2EvTIiO1hrgK9YE3wfY--VjJvtJSWTJr6aeObtJDNj8BdQkvTcyzjc9z8CvIEYj2l5MB5PfFMm76jsS56I10bHtlu_dbWlOzKhJO6v5ndr6mo07X9Cv6SifcD0OJNCtS1LGZip4bYAllqsa_02pJrz6i5dGKFfTsLBtlh-50Tqqrc44WjLJWywzbsl-SawCLrdt7OfUQGIp92Ycq1jQGef1XPLNrD53ufX3pyPCZT32pgrafmh5gntbGImU8x8c2V3StdYse4", // eiffel sunset
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBCQrjyckJejuSXR4rs3qJMy9RLtqE8fIa2rus4Jkz1WMS_MRXlvwT8W9E_pa_Vr10NEbUS1ImcVVhMeBQGcj0No44MouO9gu6HE2QGUQQ_nveqlWly57e7KJQbqChK2vOwPUCcqiTsALPLtZgqwWncvWdY4CboDoQwVaap4A2sFaR9uAD0HrP89HGDzgK4PXEGZzFpREiJKnKfbaw7J_2LxMG2DeBICvrjS3BX6n55-WWXi0nK5VFwu7QqJmPymGtngypIkTjYOeI", // cobblestone street
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBlRX-SloHRRDyCPmA1GJNbyQgiLuBZ7VtFtkLZBbmvfi9s_0qGyuMRTR2Lu0OCKnaC1hBOFjKtToFc-oesOhYhCjDbRUCOaTAAs6pmJnU5KGIGSSe9KP5A_I1c9h0NSb4dr3c5L6gnJh2UfAl3Ka1S2LV64IFUDViKLJEKNsG1XA3NeEdey-RCTrC1_ZcY3OJMlpVLvwfjzp2TzA5sYiKIyqB7R3oPvYBcfQmr1TvTR_lSzM-n_-GltEROV9neJRhxMGiIiNbvjvw", // café interior
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDqTpbZSabl1PSTdHVTN_dRDIhBYYXdsdoX1V2UYdNGI1_CCfFpRNVsN7yx4wxx5TS7sVru8qVlJRAtUZibfajbPXjL6xJRwwzfcxo2LJAoeDOb875Qgs1qW1IFf3q_bFLh7uSwCGTiramzU9vsJqqCbnzmip2429hIOFrN_jzpMNvT1ef-IheICy4I5GFBdTQyLHdDjNRz4-Prp6o36J2VH6xyeadmG9ZdAihtGxHJQpHqBRlaql2tSTm68qtYhyJWwtzAtMRZPgs", // montmartre evening
  "https://lh3.googleusercontent.com/aida-public/AB6AXuAVmcVE5kc5elj4dXTMa9g1PNLj7bsSevWvkniJRhKnapGOraOdo9zwp01-OZok2_SuWMMS7RAYzdCwcAuzLzGBnwQE2q4UAKVoW_ZIN9kOx-2-PDktAYgKtFbV5gua3wZF4Uj0ACG_ersQRRcyf1vSy41wZQDfSl1zx_CgihxJHB0pETejMGssvVVyNaymOqrPpveE7AEe67IRwnkHici_dyxflj18nTNrgdP5q1eDBLjq_eIQPAeaIvPN4xqs8ZaiPsVuuKmBtiw"  // cafe de flore
];

// Alps/Coast/General
const generalImages = [
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCad-Wh7JD8hAvm4Jqe-xk2_Q23yRTnR5tO2ekqT67RiXav2ryoQitC4nNfIlIwiR0VzqhH9D4p8_4eMG2wwW7SJHYgMuZrisrjU8oYk5sHRfmNj0zger-fHrETlZhBPMgir09MWDyHQ0erujDxhK_0WfK5_JJZFk79e-we1bJTHLC4WbdFl2o_i93_yEhpIJ2MhLFhv5eHuAWJVQBCbIWeJkt1UKIeZKlV9lo9HcoTUI-BUwLRxaM-PAKcS8q9nCO51HIkEVNhu_I", // lake sunrise
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDXgGzsuAXcuvGxUbQDkakQw2bXHievSjEejgUBuqnNsGmQJqE-R_OzCzDWQyTyHySXCYSHNy6QBjOteNoSMl_hI2I_uPLg4oNkiw5dRkJ0tlFoFzJy3Y2-EM7aMGvivAtU2Vkat9mM1pb3y21k_A2ll4H3gQoNXhgOwst23nxNPZC47qTn9uADmQ00Uc9jqVBdGLnBuc1WsW6y9MqIP-TYos7BS4C2U3jsCdRVlkE5MMUw7N0YFCZm2gjkLMCutSrkDVvyI-XGaks", // mountain peaks
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBjtF83mxUBPdQhc-Qz6drwb0pG-9Aw7meEG_gvByLT09TCnu-BJOJISeLuqx3US9b4cBbacUfxKRPOUfTxc-adJuf-dd-townPR6CsBQihJ5LgqUyP-lSbibv7AfQl-53DuN1ax7Tl4NmNm5KJ0fHQ8PPD8CXnS3dHrCffDzwBRCsmeRKTmDItTCoObNI37Pbh7IPsBKhNmpbr7AzzlC0hXTXZZRDOPjAfCTQCLKftF5N_W-WmT_4Gcen-T3kkH5fzeR6x2Z1wolA", // coast town
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDZC-eKuXI4Ad9YGuQoDFztRJPtCskYAX8V6w1n4mp3semKBB4q_IRmd5gZEL-zzMSqg0L1JTVw6BEVt_x5LAzVSeqpywU2JhhwomGM0_sAjH8J53Fc0VkoHXYQfeBdq6rhBuLPox8MP9QVOgrKv7WcUoXv56Trgfw7VY8FYrrSx-rjRnuRgJZ7-9pOVGU-LrZprwAGboBUdB_-IjUsNDx-MySS4ga1fFh6Cy8ZjWARy1etdX9k9BIWNXSjPrkGJmad1T7SUQHegoo", // cinque terre
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBUOvZ7Q9D7tpjMSxdGiL5vi2-LpI-t9MCCqlrz8IAnzqSrqcAbzCIOXPc6TwbAgqSxbg4v5LhoXlnOANzYIuMfaQVKozI4_KjokoBpyg2P8s8lJHO_5YEwIMiaLdNNJIFx2cTDcBNksKmWXDAtftY2_AmOh2QqAkLSICrobm8kItledVJz-XvcmJwk2D34KdJJS8zPhdI0gzUfMPI5svk7E_BdciLq19ttmPKCOCEFje6yrPQE5bF7KH5-blfr7rbNaT0ygeSeWns", // swiss lake
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDFMtRI6DwNSdpGKv4abPiXEvrsAqNbl6LXrQ493xH9qo7U6Ea66ZZKumb7VIGuUzinvMvELPPlyoLqof-4I0nTyv3z3doY0XFr_SRTfpeHf6DXeMgkuo5T65aUSeaKORgq7a1I878UMR3FPnvAh_jxQAGFNFQmONsvtXhvgKWwIFRYtlab09SyLoWUJNP3ea3c4vywccxSGuFSE34a8Zi-hMK2XjIpuz2SX5Y6fTsrS3c5-IqECrETho3ZdDTk6mRuHb7sDINsYYU", // mist mountain
  "https://lh3.googleusercontent.com/aida-public/AB6AXuC52V3M8z1oIC1gcBZCwEdHX_5UkrRHrYA6Nae-ejmaHNo2X1Mzm1mDd025SytQZlbukIdXbALoDAx8-bwL4lDbl_fV3WSprLNktL_19XdjRFwIBn9V8MO6UMos5W9F24tx1Fk8q7KLhVdx9LRNJDbrKCbvLYTUHDSFfWxviNTI0zMn_mjhTMO7oRUvtmE64oURQCRBFWKDD6se6XO3reVmDHsu6nbmwHCUhLwIoWdD2OlU0REepmS1ELfxPD38nVLkdh8fsZyvBgc", // venice
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCuEyaODeUBy9SA5aM4zNANckXZb0nNntRTBWIiZIEaYmU0VGRXQ5c2T1F6_vX2fX0zED_3-282gGzZWwQ55F59AgCsb6gyvr_BnkELLJ8MtTkxUnHDGqZR7ScFEdqrIsri7usDszfSZWI7BSBdqYMdGZpVwJbTs46yCJdF7L_Hg42A9h8iFa7t23mTxv-preKRL8kSlnc9bF0PwhHz2WLaHgoONEe9yq235T_Q4IcoSz4ZxtQeukunMRfdjruHTR4WQCNQMVShzIs"  // zen reflections
];

function selectImage(destination: string, keyword: string, index: number = 0) {
  const destLow = (destination || "").toLowerCase();
  const keyLow = (keyword || "").toLowerCase();
  
  if (destLow.includes("kyoto") || destLow.includes("japan") || destLow.includes("京都") || destLow.includes("日本")) {
    if (keyLow.includes("tea") || keyLow.includes("matcha") || keyLow.includes("茶")) return kyotoImages[1];
    if (keyLow.includes("street") || keyLow.includes("machiya") || keyLow.includes("町家")) return kyotoImages[2];
    if (keyLow.includes("rock") || keyLow.includes("contemplation") || keyLow.includes("ryoanji")) return kyotoImages[0];
    if (keyLow.includes("moss") || keyLow.includes("grass")) return kyotoImages[3];
    return kyotoImages[index % kyotoImages.length];
  }
  
  if (destLow.includes("paris") || destLow.includes("france") || destLow.includes("巴黎") || destLow.includes("法国")) {
    if (keyLow.includes("eiffel") || keyLow.includes("sunset") || keyLow.includes("sunrise")) return parisImages[0];
    if (keyLow.includes("cafe") || keyLow.includes("coffee") || keyLow.includes("croissant") || keyLow.includes("flore")) return parisImages[4];
    if (keyLow.includes("street") || keyLow.includes("terrace")) return parisImages[1];
    if (keyLow.includes("montmartre") || keyLow.includes("cozy") || keyLow.includes("night")) return parisImages[3];
    return parisImages[index % parisImages.length];
  }

  // Fallback
  return generalImages[index % generalImages.length];
}

// Fallback logic for when GEMINI_API_KEY is not defined or fails,
// ensuring the user ALWAYS gets a beautiful luxury slow-living response!
function makeFallbackItinerary(params: any) {
  const dest = params.destination || "京都 (Kyoto)";
  const days = params.days || 3;
  const season = params.season || "春季 (Spring)";
  const companion = params.companion || "独自旅行 (Solo)";
  const theme = params.theme || "Nature & Calm (自然静谧)";
  const pace = params.pace || "Moderate (均速)";

  // Format Kyoto Zen sample precisely
  const isKyoto = dest.toLowerCase().includes("kyoto") || dest.includes("京都") || dest.toLowerCase().includes("japan") || dest.includes("日本");
  const isParis = dest.toLowerCase().includes("paris") || dest.includes("巴黎") || dest.toLowerCase().includes("france") || dest.includes("法国");

  if (isParis) {
    return {
      title: "晨雾中的巴黎：塞纳河畔的疗愈慢道",
      destination: "Paris, France",
      durationDays: days,
      season: season,
      pace: pace,
      estimatedBudget: "$$$",
      whyRecommendation: `这份10天的巴黎轻旅途专为您对『${theme}』以及与伴侣的私人慢旅需求匠心独运。为了彻底消减繁杂喧扰的快步节奏，行程特意规避了人潮汹涌的时间，转而专注于晨光破雾和落日晚钟的塞纳河畔。伴随咖啡的醇香以及玛黑区老旧书店的原纸芬芳，体验一次专属于法兰西深秋的静谧时光。`,
      budgetEstimate: [
        { item: "精致住宿 (Bespoke Stay)", amount: "$1,600" },
        { item: "小众艺术与体验 (Private Curation)", amount: "$500" },
        { item: "法式风味私享 (Dining & Bistro)", amount: "$800" },
        { item: "合计预估 (Total Est.)", amount: `$${(2900 * (days/10)).toFixed(0)}` }
      ],
      curatedPacking: [
        "舒适的漫游鞋 (Comfortable shoes)",
        "经典毛呢大衣 (Warm layer coat)",
        "随手速写本与胶片相机 (sketchbook/film camera)",
        "一份优雅的心境 (Peaceful mind)"
      ],
      itinerary: [
        {
          day: 1,
          theme: "晨雾降临与塞纳静踱",
          slots: [
            {
              time: "09:00 AM • 晨光漫踱",
              title: "塞纳河畔的破晓步道",
              description: "在巴黎的第一缕金辉破开薄雾之时，踏着有些微湿的鹅卵石步道，感受尚未苏醒的清冷城池。",
              imageUrl: parisImages[0]
            },
            {
              time: "02:00 PM • 下午慵懒",
              title: "杜乐丽花园深处的咖啡一隅",
              description: "点上一杯意式浓缩，在标志性水池旁的露天椅上闭目养神，聆听喷泉与沙沙落叶的交响。",
              imageUrl: parisImages[2]
            }
          ]
        },
        {
          day: 2,
          theme: "复古书香与老旧沙龙",
          slots: [
            {
              time: "10:00 AM • 书香寻觅",
              title: "玛黑区私人古旧书店",
              description: "推开沉重的老式木门，扑面而来的是纸张与樟木的独特芬芳。跟随店主的轻声讲解翻看上世纪的图画。",
              imageUrl: parisImages[1]
            },
            {
              time: "08:00 PM • 绝美晚暮",
              title: "蒙马特高地的风笛与微光",
              description: "坐在台阶边缘，俯瞰闪烁星辰般的巴黎全景。偶有流浪艺术家的竖琴滑过，空气中尽是松弛。",
              imageUrl: parisImages[3]
            }
          ]
        }
      ]
    };
  }

  // Default Kyoto Itinerary
  return {
    title: `${dest}：听见自然的呼吸`,
    destination: dest,
    durationDays: days,
    season: season,
    pace: pace,
    estimatedBudget: "$$$",
    whyRecommendation: `为您专属定制的 ${days} 天静谧寻思路线。精选避开常规打卡路线的私人宅邸与苔藓庭院，以『${theme}』为绝对主轴。旨在为您与同行伴友构筑一段在幽竹水石、砂砾涟漪之间，重新认识、对话本真自我的美学旅途。`,
    budgetEstimate: [
      { item: "静水宿处 (Serene Lodging)", amount: "$1,200" },
      { item: "茶事与手作体验 (Cultural Arts)", amount: "$450" },
      { item: "京怀石料理 (Traditional Dining)", amount: "$600" },
      { item: "合计预估 (Total Est.)", amount: `$${(2250 * (days/3)).toFixed(0)}` }
    ],
    curatedPacking: [
      "方便脱卸的小草编鞋 (Slip-on shoes)",
      "质朴舒适的棉麻罩衫 (Linen layer garment)",
      "随性记事的旅行日记 (Travel journal)",
      "一颗全然放空的心灵 (Empty heart)"
    ],
    itinerary: [
      {
        day: 1,
        theme: "初抵京洛 · 静砂问心",
        slots: [
          {
            time: "09:00 AM • 晨早入静",
            title: "龙安寺枯山水石庭 (Ryoan-ji)",
            description: "在人潮汹涌尚未开启之前抵达。独自坐在石台边缘，凝视着白色碎石和苍苔岩石，在默然无言中寻求内在平衡。",
            imageUrl: kyotoImages[0]
          },
          {
            time: "02:00 PM • 下午茶韵",
            title: "二百年古町家里的私人点茶事",
            description: "伴随着微风轻拂的和纸木扇，看着茶师用竹筅缓缓击打嫩绿而微沫的抹茶，听懂关于‘一期一会’的东方哲思。",
            imageUrl: kyotoImages[1]
          }
        ]
      },
      {
        day: 2,
        theme: "翠竹敲幽 · 窑泥手塑",
        slots: [
          {
            time: "10:00 AM • 陶坊流光",
            title: "清水陶作坊手捏手作一日间",
            description: "坐在泥胚拉坯前，在温凉的陶土穿梭于掌心的触感中，放慢呼吸节奏。泥土的厚实终将凝结为只属于您旅途温存的私藏物件。",
            imageUrl: kyotoImages[4]
          },
          {
            time: "04:00 PM • 竹径悠长",
            title: "大德寺高桐院的竹林独行",
            description: "避开人潮的隐秘之所。雨后竹叶的微苦香气弥漫，枫叶如赤浪般铺陈。坐在檐廊下放空听鸟鸣，时间仿佛静止。",
            imageUrl: kyotoImages[5]
          }
        ]
      }
    ]
  };
}

// 1. Get Itinerary via Gemini
app.post("/api/get-itinerary", async (req, res) => {
  const { destination, days, season, companion, theme, pace } = req.body;
  const ai = getGeminiClient();

  if (!ai) {
    // Return gorgeous fallback structured itinerary when API key isn't present
    console.log("No Gemini API key available. Serving high-fidelity mock itinerary.");
    return res.json({ success: true, isAI: false, data: makeFallbackItinerary(req.body) });
  }

  try {
    const prompt = `
      You are a professional luxury travel curator and editor for "心途" (Xin Tu - The Quiet Journey) travel magazine.
      Create a stunning, peaceful, slow-living travel itinerary based on:
      - Destination: ${destination}
      - Days: ${days}
      - Season: ${season}
      - Travel companion: ${companion}
      - Theme limit: ${theme}
      - Pace level: ${pace}

      Return response in STRICT JSON format matching the schema for a beautiful itinerary layout. Use Chinese for the text content because "心途" is a Chinese travel application. Create evocative, poetic, slow-living copy (reminiscent of high-end editorial Kinfolk style). Make it sound tranquil, deeply connected to landscapes, quiet cafes, and local arts. Avoid high-traffic tourist sites.

      The JSON response schema must strictly adhere to the following fields:
      {
        "title": "A poetic editorial title of the trip (e.g. 晨雾中的巴黎：寻找塞纳河畔的宁静)",
        "destination": "The destination name formatted nicely",
        "durationDays": number of days,
        "season": "season requested",
        "pace": "pace requested",
        "estimatedBudget": "$$$",
        "whyRecommendation": "A highly elegant, cohesive, calming 2-3 sentence paragraph explaining why this path was curated specifically for their preference of quiet luxury and cultural depth, matching the requested theme.",
        "budgetEstimate": [
          {"item": "Accommodation category", "amount": "$ amount"},
          {"item": "Experiences/Activities", "amount": "$ amount"},
          {"item": "Dining & Curated Meals", "amount": "$ amount"},
          {"item": "Total (Est.)", "amount": "$ total"}
        ],
        "curatedPacking": [
          "Curated item 1 (e.g., Comfortable walking shoes / 舒适的漫步鞋)",
          "Curated item 2",
          "Curated item 3",
          "Curated item 4"
        ],
        "itinerary": [
          {
            "day": 1,
            "theme": "The overarching theme of day 1",
            "slots": [
              {
                "time": "e.g., 09:00 AM • Morning",
                "title": "Name of quiet local escape/cafe",
                "description": "Evocative, peaceful description of what they do here, inviting slow thoughts and mindful reflection.",
                "imageSearchKeyword": "A specific noun photo keyword for matching, like 'ryoanji rock garden', 'parisian historic cafe', 'amalfi cliff coast'"
              }
            ]
          }
        ]
      }
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["title", "destination", "durationDays", "season", "pace", "estimatedBudget", "whyRecommendation", "budgetEstimate", "curatedPacking", "itinerary"],
          properties: {
            title: { type: Type.STRING },
            destination: { type: Type.STRING },
            durationDays: { type: Type.INTEGER },
            season: { type: Type.STRING },
            pace: { type: Type.STRING },
            estimatedBudget: { type: Type.STRING },
            whyRecommendation: { type: Type.STRING },
            budgetEstimate: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["item", "amount"],
                properties: {
                  item: { type: Type.STRING },
                  amount: { type: Type.STRING }
                }
              }
            },
            curatedPacking: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            itinerary: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["day", "theme", "slots"],
                properties: {
                  day: { type: Type.INTEGER },
                  theme: { type: Type.STRING },
                  slots: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ["time", "title", "description", "imageSearchKeyword"],
                      properties: {
                        time: { type: Type.STRING },
                        title: { type: Type.STRING },
                        description: { type: Type.STRING },
                        imageSearchKeyword: { type: Type.STRING }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });

    const text = response.text || "";
    let data;
    try {
      data = JSON.parse(text.trim());
    } catch (err) {
      console.warn("Gemini didn't return standard JSON, fallback parsing: ", err);
      // Use fallback
      data = makeFallbackItinerary(req.body);
    }

    // Post-process the generated slots to inject the absolute highest quality user screenshots hotlinks!
    if (data && Array.isArray(data.itinerary)) {
      data.itinerary.forEach((dayData: any, dayIdx: number) => {
        if (Array.isArray(dayData.slots)) {
          dayData.slots.forEach((slot: any, slotIdx: number) => {
            const kw = slot.imageSearchKeyword || slot.title;
            slot.imageUrl = selectImage(destination || data.destination, kw, dayIdx * 2 + slotIdx);
          });
        }
      });
    }

    return res.json({ success: true, isAI: true, data: data });

  } catch (error: any) {
    console.error("Gemini itinerary generation failed: ", error);
    // Return high-fidelity mock template
    return res.json({ success: true, isAI: false, error: error.message, data: makeFallbackItinerary(req.body) });
  }
});

// 2. Polish travel journal notes via Gemini into an elegant essay
app.post("/api/polish-journal", async (req, res) => {
  const { title, text, category, location } = req.body;
  const ai = getGeminiClient();

  if (!ai) {
    // Rich fallback polish
    const fallbackEs = `
【${location || "漫游记"} · 静然随想】
第一缕晨曦落在这片古老石板路上时，四周静得能叫人听见时光微颤。
那些人声沸腾的打卡胜地早已被远远抛开，我转过角，偶遇到一家木门微微敞开的转角咖啡。

“生活在别处，呼吸在当下。”
手捏着那一杯热气蒸腾的意式浓缩，隔着被薄雾水汽熏染的毛玻璃，外头偶有慢跑与带着法棍匆漫走过的人影。那是在浮躁喧闹中，极不可多得的松弛一幕。在这条小巷的书架边，我也终于安置好了几日来奔袭而困顿的心境，留存了一抹属于慢旅行的精神底片。
    `;
    return res.json({ success: true, isAI: false, polishedText: fallbackEs });
  }

  try {
    const prompt = `
      You are an expert editorial writer for custom high-end slow-living travel magazine called "心途" (The Quiet Journey).
      Polish and expand the user's raw travel notes into a magnificent, poetic, deeply philosophical essay in Chinese.
      It should evoke tranquil, soulful connection, focusing on quiet moments, micro-observations (like the pattern of raw ceramics, the smell of damp paper, shadows on cobblestones).
      Format with elegant spacing, occasionally include an italicized wisdom blockquote.

      Input Title: ${title || "无题漫步"}
      Input Location: ${location || "未标点秘境"}
      Input Category: ${category || "漫步随想"}
      Input Notes: ${text}

      Response should directly be the polished essay text (with clear paragraph separations). Use beautiful editorial prose. Keep it around 300-400 words.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    const polished = response.text || "";
    return res.json({ success: true, isAI: true, polishedText: polished.trim() });
  } catch (error: any) {
    console.error("Journal polish failed: ", error);
    return res.json({ success: true, isAI: false, error: error.message, polishedText: text });
  }
});

// Start Server and setup Vite middleware inside an async wrapper to prevent top-level await errors in CJS bundles
async function start() {
  // Vite / static file serving
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://localhost:${PORT}`);
  });
}

start();
