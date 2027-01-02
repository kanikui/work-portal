window.ENV_DATA = window.ENV_DATA || {};

window.ENV_DATA.meta = {
  title: '環境基準リファレンス（鹿児島県対応版）',
  subtitle: '水質・大気・騒音・振動・悪臭・土壌・底質・産業廃棄物 ／ 鹿児島県・全43市町村の規制方式と主要基準を横断検索',
  lastChecked: '2026-12-28',
  categories: [
    { id: 'all', label: 'すべて', shortLabel: '全分野', icon: '◈', desc: '全8分野を横断表示・検索' },
    { id: 'water', label: '水質', shortLabel: '水質', icon: '💧', desc: '環境基準・排水・下水道・水道52項目・飲用・農薬・水浴・農業・水産' },
    { id: 'air', label: '大気', shortLabel: '大気', icon: '🌬️', desc: '大気環境基準・有害大気汚染物質・ダイオキシン類・ばい煙/VOC/水銀排出基準' },
    { id: 'noise', label: '騒音', shortLabel: '騒音', icon: '🔊', desc: '環境基準（一般/道路/新幹線/航空機）・騒音規制法・鹿児島県公害防止条例' },
    { id: 'vibration', label: '振動', shortLabel: '振動', icon: '〰️', desc: '振動規制法（特定工場・特定建設作業・道路交通振動要請限度）' },
    { id: 'odor', label: '悪臭', shortLabel: '悪臭', icon: '💨', desc: '悪臭防止法（特定悪臭物質22物質・臭気指数規制）・市町村別採用方式' },
    { id: 'soil', label: '土壌', shortLabel: '土壌', icon: '🌱', desc: '土壌環境基準・土対法（溶出量/含有量/第二溶出量）・農用地・ダイオキシン類' },
    { id: 'sediment', label: '底質', shortLabel: '底質', icon: '🪨', desc: '水底土砂判定基準・海洋投入処分の判断基準・ダイオキシン類' },
    { id: 'waste', label: '産業廃棄物', shortLabel: '産廃', icon: '🏭', desc: '埋立処分判定基準・特別管理産業廃棄物判定基準・最終処分場水質基準' }
  ],
  statuses: {
    revised: { label: '最新改正済', className: 'badge-revised', desc: '近年の法改正（令和5〜8年施行）を反映済み' },
    current: { label: '現行確認済', className: 'badge-current', desc: '2026年12月時点で現行基準として確認済み' },
    interim: { label: '暫定・経過措置あり', className: 'badge-interim', desc: '業種別の暫定基準や適用期限あり' },
    upcoming: { label: '改正予定あり', className: 'badge-upcoming', desc: '今後（令和9年度等）適用開始予定の改正あり' },
    r45_check: { label: 'R4〜5年時点確認', className: 'badge-r45', desc: '令和4〜5年時点の確認値を含みます。最新状況は公式情報をご確認ください' },
    local: { label: '地域独自基準', className: 'badge-local', desc: '鹿児島県条例または市町村独自の規制基準' }
  },
  prefectureInfo: {
    name: '鹿児島県',
    municipalityCount: 43,
    breakdown: '19市・20町・4村',
    waterOrdinance: {
      name: '水質汚濁防止法第3条第3項の規定に基づく排水基準を定める条例',
      revised: '令和7年4月11日施行（大腸菌群数 → 大腸菌数へ改正）',
      watersheds: [
        '川内川上流水域（鶴田ダムから上流）',
        '川内川中・下流水域（鶴田ダムから下流）',
        '鹿児島市内水域（稲荷川・甲突川・新川・脇田川・永田川・和田川）',
        '米之津川水域',
        '大淀川水域',
        '志布志湾流入水域（肝属川・田原川・菱田川・安楽川・前川）',
        '万之瀬川水域',
        '鹿児島湾水域（鹿児島市内水域を除く）'
      ],
      url: 'https://www.pref.kagoshima.jp/'
    },
    pollutionOrdinance: {
      name: '鹿児島県公害防止条例',
      note: '飲食店等の深夜営業騒音（鹿児島市・西之表市・奄美市を除く）や拡声機使用制限等を規定',
      url: 'https://www.pref.kagoshima.jp/'
    }
  }
};
