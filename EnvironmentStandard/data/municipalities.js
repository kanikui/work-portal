window.ENV_DATA = window.ENV_DATA || {};

// 鹿児島県 全43市町村（19市・20町・4村）
// 規制方式等は鹿児島県環境保全課公開情報等に基づく初期マスタ。詳細数値は主要市を中心に順次拡充予定。
window.ENV_DATA.municipalities = [
  // 鹿児島地域振興局（5市村）
  {
    id: 'kagoshima-city', name: '鹿児島市', type: '市', bureau: '鹿児島地域振興局',
    odorMethod: 'index', odorLabel: '臭気指数規制', odorDetail: 'A地域: 12 / B地域: 15 / C地域: 18（敷地境界）',
    noiseContact: '鹿児島市 環境保全課（中核市・独自基準・かごしまiマップで確認可）',
    watersheds: ['鹿児島市内水域（稲荷川・甲突川・新川・脇田川・永田川・和田川）', '鹿児島湾水域'],
    hasDetail: true, detailSectionIds: ['water-sewer-kagoshima', 'odor-kagoshima-city', 'noise-kagoshima-city', 'vibration-kagoshima-city'],
    note: '県公害防止条例の深夜営業騒音規制は市独自条例・規定の確認が必要。下水道は鹿児島市下水道条例による規定あり。',
    url: 'https://www.city.kagoshima.lg.jp/'
  },
  {
    id: 'hioki', name: '日置市', type: '市', bureau: '鹿児島地域振興局',
    odorMethod: 'index', odorLabel: '臭気指数規制', odorDetail: '臭気指数規制を導入（地域区分詳細は市担当課・HPで確認）',
    noiseContact: '日置市 環境担当課',
    watersheds: ['万之瀬川水域（一部確認推奨）'],
    hasDetail: false, detailSectionIds: [], note: '騒音・振動・悪臭の規制区域・基準詳細は市窓口で確認してください。', url: 'https://www.city.hioki.kagoshima.jp/'
  },
  {
    id: 'ichikikushikino', name: 'いちき串木野市', type: '市', bureau: '鹿児島地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は市担当課・HPで確認）',
    noiseContact: 'いちき串木野市 環境担当課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '悪臭・騒音・振動の具体区分は市窓口で確認してください。', url: 'https://www.city.ichikikushikino.lg.jp/'
  },
  {
    id: 'mishima', name: '三島村', type: '村', bureau: '鹿児島地域振興局',
    odorMethod: 'verify', odorLabel: '要個別確認（県基準参照）', odorDetail: '離島村のため指定地域・規制方式は県環境保全課または村担当課に確認',
    noiseContact: '三島村担当課／鹿児島地域振興局・県環境保全課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '指定地域の有無を含め最新状況を窓口で確認してください。', url: ''
  },
  {
    id: 'toshima', name: '十島村', type: '村', bureau: '鹿児島地域振興局',
    odorMethod: 'verify', odorLabel: '要個別確認（県基準参照）', odorDetail: '離島村のため指定地域・規制方式は県環境保全課または村担当課に確認',
    noiseContact: '十島村担当課／鹿児島地域振興局・県環境保全課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '指定地域の有無を含め最新状況を窓口で確認してください。', url: ''
  },

  // 南薩地域振興局（4市）
  {
    id: 'makurazaki', name: '枕崎市', type: '市', bureau: '南薩地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は市担当課で確認）',
    noiseContact: '枕崎市 環境担当課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'ibusuki', name: '指宿市', type: '市', bureau: '南薩地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は市担当課で確認）',
    noiseContact: '指宿市 環境担当課',
    watersheds: ['鹿児島湾水域（一部確認推奨）'],
    hasDetail: false, detailSectionIds: [], note: '温泉利用事業場は水濁法の温泉暫定排水基準の対象有無も確認してください。', url: ''
  },
  {
    id: 'minamisatsuma', name: '南さつま市', type: '市', bureau: '南薩地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は市担当課で確認）',
    noiseContact: '南さつま市 環境担当課',
    watersheds: ['万之瀬川水域（一部確認推奨）'],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'minamikyushu', name: '南九州市', type: '市', bureau: '南薩地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は市担当課で確認）',
    noiseContact: '南九州市 環境担当課',
    watersheds: ['万之瀬川水域（一部確認推奨）', '鹿児島湾水域（一部確認推奨）'],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },

  // 北薩地域振興局（5市町村）
  {
    id: 'akune', name: '阿久根市', type: '市', bureau: '北薩地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は市担当課で確認）',
    noiseContact: '阿久根市 環境担当課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'izumi', name: '出水市', type: '市', bureau: '北薩地域振興局',
    odorMethod: 'index', odorLabel: '臭気指数規制', odorDetail: '臭気指数規制を導入（地域区分詳細は市担当課・HPで確認）',
    noiseContact: '出水市 環境担当課',
    watersheds: ['米之津川水域'],
    hasDetail: false, detailSectionIds: [], note: '米之津川水域の上乗せ排水基準対象を確認してください。', url: ''
  },
  {
    id: 'satsumasendai', name: '薩摩川内市', type: '市', bureau: '北薩地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は市担当課で確認）',
    noiseContact: '薩摩川内市 環境担当課',
    watersheds: ['川内川中・下流水域（鶴田ダムから下流）'],
    hasDetail: false, detailSectionIds: [], note: '川内川中・下流水域の上乗せ排水基準対象を確認してください。', url: 'https://www.city.satsumasendai.lg.jp/'
  },
  {
    id: 'satsuma', name: 'さつま町', type: '町', bureau: '北薩地域振興局',
    odorMethod: 'index', odorLabel: '臭気指数規制', odorDetail: 'A地域: 12 / B地域: 15（県公開情報参照）',
    noiseContact: 'さつま町 環境担当課（騒音・振動・悪臭の窓口）',
    watersheds: ['川内川上流水域／中・下流水域（鶴田ダム境界確認推奨）'],
    hasDetail: true, detailSectionIds: ['odor-satsuma-town'],
    note: '県HPで騒音・振動・悪臭の窓口として町担当課が案内されている自治体です。', url: ''
  },
  {
    id: 'nagashima', name: '長島町', type: '町', bureau: '北薩地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は町・県担当課で確認）',
    noiseContact: '長島町担当課／北薩地域振興局・県環境保全課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },

  // 姶良・伊佐地域振興局（4市町）
  {
    id: 'kirishima', name: '霧島市', type: '市', bureau: '姶良・伊佐地域振興局',
    odorMethod: 'index', odorLabel: '臭気指数規制', odorDetail: '市内全域で臭気指数規制を導入（A地域: 12 / B地域: 15）',
    noiseContact: '霧島市 環境担当課',
    watersheds: ['鹿児島湾水域（一部確認推奨）'],
    hasDetail: true, detailSectionIds: ['odor-kirishima-city'],
    note: '温泉利用事業場は水濁法の温泉暫定排水基準の対象有無も確認してください。', url: 'https://www.city-kirishima.jp/'
  },
  {
    id: 'isa', name: '伊佐市', type: '市', bureau: '姶良・伊佐地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は市担当課で確認）',
    noiseContact: '伊佐市 環境担当課',
    watersheds: ['川内川上流水域（鶴田ダムから上流）'],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'aira', name: '姶良市', type: '市', bureau: '姶良・伊佐地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は市担当課で確認）',
    noiseContact: '姶良市 環境担当課',
    watersheds: ['鹿児島湾水域（一部確認推奨）'],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'yusui', name: '湧水町', type: '町', bureau: '姶良・伊佐地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は町担当課で確認）',
    noiseContact: '湧水町 環境担当課（騒音・振動・悪臭の窓口）',
    watersheds: ['川内川上流水域（鶴田ダムから上流）'],
    hasDetail: false, detailSectionIds: [], note: '県HPで騒音・振動・悪臭の窓口として町担当課が案内されている自治体です。', url: ''
  },

  // 大隅地域振興局（9市町村）
  {
    id: 'kanoya', name: '鹿屋市', type: '市', bureau: '大隅地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は市担当課で確認）',
    noiseContact: '鹿屋市 環境担当課',
    watersheds: ['志布志湾流入水域（肝属川等）', '鹿児島湾水域（一部確認推奨）'],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'tarumizu', name: '垂水市', type: '市', bureau: '大隅地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は市担当課で確認）',
    noiseContact: '垂水市 環境担当課',
    watersheds: ['鹿児島湾水域'],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'soo', name: '曽於市', type: '市', bureau: '大隅地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は市担当課で確認）',
    noiseContact: '曽於市 環境担当課',
    watersheds: ['大淀川水域（一部確認推奨）', '志布志湾流入水域（一部確認推奨）'],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'shibushi', name: '志布志市', type: '市', bureau: '大隅地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は市担当課で確認）',
    noiseContact: '志布志市 環境担当課',
    watersheds: ['志布志湾流入水域（菱田川・安楽川・前川等）'],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'osaki', name: '大崎町', type: '町', bureau: '大隅地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は町担当課で確認）',
    noiseContact: '大崎町 環境担当課（騒音・振動・悪臭の窓口）',
    watersheds: ['志布志湾流入水域（菱田川・田原川等）'],
    hasDetail: false, detailSectionIds: [], note: '県HPで騒音・振動・悪臭の窓口として町担当課が案内されている自治体です。', url: ''
  },
  {
    id: 'higashikushira', name: '東串良町', type: '町', bureau: '大隅地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は町・県担当課で確認）',
    noiseContact: '東串良町担当課／大隅地域振興局・県環境保全課',
    watersheds: ['志布志湾流入水域（肝属川・田原川等）'],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'kinko', name: '錦江町', type: '町', bureau: '大隅地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は町・県担当課で確認）',
    noiseContact: '錦江町担当課／大隅地域振興局・県環境保全課',
    watersheds: ['鹿児島湾水域（一部確認推奨）'],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'minamiosumi', name: '南大隅町', type: '町', bureau: '大隅地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は町・県担当課で確認）',
    noiseContact: '南大隅町担当課／大隅地域振興局・県環境保全課',
    watersheds: ['鹿児島湾水域（一部確認推奨）'],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'kimotsuki', name: '肝付町', type: '町', bureau: '大隅地域振興局',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は町・県担当課で確認）',
    noiseContact: '肝付町担当課／大隅地域振興局・県環境保全課',
    watersheds: ['志布志湾流入水域（肝属川等）'],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },

  // 熊毛支庁（4市町）
  {
    id: 'nishinoomote', name: '西之表市', type: '市', bureau: '熊毛支庁',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は市担当課で確認）',
    noiseContact: '西之表市 環境担当課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '県公害防止条例の深夜営業騒音規制は市独自条例・規定の確認が必要。', url: ''
  },
  {
    id: 'nakatane', name: '中種子町', type: '町', bureau: '熊毛支庁',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は町担当課で確認）',
    noiseContact: '中種子町 環境担当課（騒音・振動・悪臭の窓口）',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '県HPで騒音・振動・悪臭の窓口として町担当課が案内されている自治体です。', url: ''
  },
  {
    id: 'minamitane', name: '南種子町', type: '町', bureau: '熊毛支庁',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は町担当課で確認）',
    noiseContact: '南種子町 環境担当課（騒音・振動・悪臭の窓口）',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '県HPで騒音・振動・悪臭の窓口として町担当課が案内されている自治体です。', url: ''
  },
  {
    id: 'yakushima', name: '屋久島町', type: '町', bureau: '熊毛支庁',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は町・熊毛支庁で確認）',
    noiseContact: '屋久島町担当課／熊毛支庁・県環境保全課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },

  // 大島支庁（12市町村）
  {
    id: 'amami', name: '奄美市', type: '市', bureau: '大島支庁',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は市担当課で確認）',
    noiseContact: '奄美市 環境担当課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '県公害防止条例の深夜営業騒音規制は市独自条例・規定の確認が必要。', url: ''
  },
  {
    id: 'yamato', name: '大和村', type: '村', bureau: '大島支庁',
    odorMethod: 'verify', odorLabel: '要個別確認（県基準参照）', odorDetail: '指定地域・規制方式は大島支庁または村担当課に確認',
    noiseContact: '大和村担当課／大島支庁・県環境保全課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'uken', name: '宇検村', type: '村', bureau: '大島支庁',
    odorMethod: 'verify', odorLabel: '要個別確認（県基準参照）', odorDetail: '指定地域・規制方式は大島支庁または村担当課に確認',
    noiseContact: '宇検村担当課／大島支庁・県環境保全課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'setouchi', name: '瀬戸内町', type: '町', bureau: '大島支庁',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は町・大島支庁で確認）',
    noiseContact: '瀬戸内町担当課／大島支庁・県環境保全課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'tatsugo', name: '龍郷町', type: '町', bureau: '大島支庁',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は町・大島支庁で確認）',
    noiseContact: '龍郷町担当課／大島支庁・県環境保全課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'kikai', name: '喜界町', type: '町', bureau: '大島支庁',
    odorMethod: 'verify', odorLabel: '要個別確認（県基準参照）', odorDetail: '指定地域・規制方式は大島支庁または町担当課に確認',
    noiseContact: '喜界町担当課／大島支庁・県環境保全課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'tokunoshima', name: '徳之島町', type: '町', bureau: '大島支庁',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は町・大島支庁で確認）',
    noiseContact: '徳之島町担当課／大島支庁・県環境保全課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'amagi', name: '天城町', type: '町', bureau: '大島支庁',
    odorMethod: 'verify', odorLabel: '要個別確認（県基準参照）', odorDetail: '指定地域・規制方式は大島支庁または町担当課に確認',
    noiseContact: '天城町担当課／大島支庁・県環境保全課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'isen', name: '伊仙町', type: '町', bureau: '大島支庁',
    odorMethod: 'verify', odorLabel: '要個別確認（県基準参照）', odorDetail: '指定地域・規制方式は大島支庁または町担当課に確認',
    noiseContact: '伊仙町担当課／大島支庁・県環境保全課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'wadomari', name: '和泊町', type: '町', bureau: '大島支庁',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は町・大島支庁で確認）',
    noiseContact: '和泊町担当課／大島支庁・県環境保全課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'china', name: '知名町', type: '町', bureau: '大島支庁',
    odorMethod: 'substance', odorLabel: '特定悪臭物質（22物質）', odorDetail: '濃度規制（地域区分詳細は町・大島支庁で確認）',
    noiseContact: '知名町担当課／大島支庁・県環境保全課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  },
  {
    id: 'yoron', name: '与論町', type: '町', bureau: '大島支庁',
    odorMethod: 'verify', odorLabel: '要個別確認（県基準参照）', odorDetail: '指定地域・規制方式は大島支庁または町担当課に確認',
    noiseContact: '与論町担当課／大島支庁・県環境保全課',
    watersheds: [],
    hasDetail: false, detailSectionIds: [], note: '', url: ''
  }
];
