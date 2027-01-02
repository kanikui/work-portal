window.ENV_DATA = window.ENV_DATA || {};
window.ENV_DATA.sections = window.ENV_DATA.sections || [];

window.ENV_DATA.sections.push(
  // ===== II 大気 =====
  {
    id: 'air-env-general',
    category: 'air',
    group: '環境基準',
    title: '大気汚染に係る環境基準（一般環境項目・有害大気汚染物質・ダイオキシン類）',
    scope: '国（全国一律）',
    scopeType: 'national',
    statuses: ['current'],
    basis: '環境基本法／ダイオキシン類対策特別措置法',
    checkedDate: '2026-12-28',
    columns: ['区分', '物質名', '環境基準値', '評価条件・備考'],
    rows: [
      { item: '一般項目', value: '二酸化硫黄（SO₂）', c2: '日平均 0.04 ppm 以下 かつ 1時間値 0.1 ppm 以下', note: '1時間値の日平均値' },
      { item: '一般項目', value: '一酸化炭素（CO）', c2: '日平均 10 ppm 以下 かつ 8時間平均 20 ppm 以下', note: '1時間値の平均' },
      { item: '一般項目', value: '浮遊粒子状物質（SPM）', c2: '日平均 0.10 mg/m³ 以下 かつ 1時間値 0.20 mg/m³ 以下', note: '粒径10 µm以下' },
      { item: '一般項目', value: '光化学オキシダント（Ox）', c2: '1時間値 0.06 ppm 以下', note: '' },
      { item: '一般項目', value: '二酸化窒素（NO₂）', c2: '日平均 0.04〜0.06 ppm ゾーン内又はそれ以下', note: '' },
      { item: '一般項目', value: '微小粒子状物質（PM2.5）', c2: '年平均 15 µg/m³ 以下 かつ 日平均 35 µg/m³ 以下', note: '粒径2.5 µm以下' },
      { item: '有害大気', value: 'ベンゼン', c2: '0.003 mg/m³（3 µg/m³）以下', note: '年間平均値' },
      { item: '有害大気', value: 'トリクロロエチレン', c2: '0.13 mg/m³（130 µg/m³）以下', note: '年間平均値' },
      { item: '有害大気', value: 'テトラクロロエチレン', c2: '0.2 mg/m³（200 µg/m³）以下', note: '年間平均値' },
      { item: '有害大気', value: 'ジクロロメタン', c2: '0.15 mg/m³（150 µg/m³）以下', note: '年間平均値' },
      { item: 'ダイオキシン', value: 'ダイオキシン類', c2: '0.6 pg-TEQ/m³ 以下', note: '年間平均値（特措法）' }
    ],
    remarks: ['一般環境項目6項目・有害大気汚染物質環境基準4項目・ダイオキシン類を収録。'],
    sourceUrl: 'https://www.env.go.jp/kijun/taiki.html'
  },
  {
    id: 'air-hap-guideline',
    category: 'air',
    group: '指針値',
    title: '有害大気汚染物質に係る指針値（11物質）',
    scope: '国（指針値）',
    scopeType: 'national',
    statuses: ['current'],
    basis: '環境省 有害大気汚染物質対策（中央環境審議会答申に基づく指針値）',
    checkedDate: '2026-12-28',
    columns: ['物質名', '指針値（年平均値）', '備考'],
    rows: [
      { item: 'アクリロニトリル', value: '2 µg/m³ 以下', note: '' },
      { item: 'アセトアルデヒド', value: '120 µg/m³ 以下', note: '' },
      { item: '塩化ビニルモノマー', value: '10 µg/m³ 以下', note: '' },
      { item: '塩化メチル', value: '94 µg/m³ 以下', note: '' },
      { item: 'クロロホルム', value: '18 µg/m³ 以下', note: '' },
      { item: '1,2-ジクロロエタン', value: '1.6 µg/m³ 以下', note: '' },
      { item: '水銀及びその化合物', value: '40 ng Hg/m³ 以下', note: '' },
      { item: 'ニッケル化合物', value: '25 ng Ni/m³ 以下', note: '' },
      { item: 'ヒ素及びその化合物', value: '6 ng As/m³ 以下', note: '' },
      { item: '1,3-ブタジエン', value: '2.5 µg/m³ 以下', note: '' },
      { item: 'マンガン及びその化合物', value: '140 ng Mn/m³ 以下', note: '' }
    ],
    remarks: ['健康リスク低減のための指針値。最新の追加・見直しは環境省HPを参照。'],
    sourceUrl: 'https://www.env.go.jp/air/osen/index.html'
  },
  {
    id: 'air-emission-law',
    category: 'air',
    group: '排出基準',
    title: '大気汚染防止法 排出基準の枠組み概要（ばい煙・VOC・水銀等）',
    scope: '国（施設・地域別）',
    scopeType: 'national',
    statuses: ['current'],
    basis: '大気汚染防止法・同施行規則',
    checkedDate: '2026-12-28',
    columns: ['規制区分', '対象物質・施設', '基準の決め方・概要'],
    rows: [
      { item: '硫黄酸化物（SOx）', value: 'ボイラー・加熱炉等', note: '地域別K値（3.0〜17.5等）と有効煙突高さから許容排出量 q を算出（K値規制）' },
      { item: 'ばいじん', value: '燃焼施設・廃棄物焼却炉等', note: '施設種類・規模ごとに排ガス1 m³N当たりの重量基準（g/m³N）を規定' },
      { item: '窒素酸化物（NOx）', value: 'ボイラー・ガスタービン・ディーゼル機関等', note: '施設種類・規模・新既設別に濃度基準（ppm）を規定' },
      { item: 'その他有害物質', value: 'カドミウム・塩素・塩化水素・フッ素類・鉛等', note: '特定施設ごとに排出濃度基準を設定' },
      { item: '揮発性有機化合物（VOC）', value: '塗装・乾燥・工業用洗浄施設等', note: '施設ごとに濃度基準（ppmC）を規定＋自主的取組' },
      { item: '水銀排出基準', value: '石炭火力・廃棄物焼却炉・非鉄精錬等', note: '水銀排出施設ごとの排ガス中水銀濃度基準（µg/m³N）' },
      { item: '特定粉じん（石綿等）', value: '解体等工事・特定粉じん排出等作業', note: '作業基準の遵守・事前調査・届出等（飛散防止規制）' }
    ],
    remarks: ['施設種類・規模・燃料種別・酸素換算値ごとに細分化されているため、実務適用時はe-Gov法令または県・中核市窓口で確認してください。'],
    sourceUrl: 'https://www.env.go.jp/air/osen/law/index.html'
  },

  // ===== III 騒音 =====
  {
    id: 'noise-env-standards',
    category: 'noise',
    group: '環境基準',
    title: '騒音に係る環境基準（一般・道路・新幹線・航空機）',
    scope: '国（類型指定地域）',
    scopeType: 'national',
    statuses: ['current'],
    basis: '環境基本法／騒音に係る環境基準について（H10告示）／新幹線鉄道騒音／航空機騒音（Lden）',
    checkedDate: '2026-12-28',
    columns: ['区分・類型', '対象地域', '昼間基準値', '夜間基準値・備考'],
    rows: [
      { item: '一般地域 AA', value: '療養施設・社会福祉施設等が集合する地域', c2: '50 dB 以下', note: '夜間 40 dB 以下（6〜22時／22〜6時）' },
      { item: '一般地域 A', value: '専ら住居の用に供される地域', c2: '55 dB 以下', note: '夜間 45 dB 以下' },
      { item: '一般地域 B', value: '主として住居の用に供される地域', c2: '55 dB 以下', note: '夜間 45 dB 以下' },
      { item: '一般地域 C', value: '相当数の住居と併せて商業・工業等の地域', c2: '60 dB 以下', note: '夜間 50 dB 以下' },
      { item: '道路に面する地域（A・2車線以上）', value: 'A地域のうち2車線以上道路沿い', c2: '60 dB 以下', note: '夜間 55 dB 以下' },
      { item: '道路に面する地域（B・C）', value: 'B地域の2車線以上／C地域の車線を有する道路沿い', c2: '65 dB 以下', note: '夜間 60 dB 以下' },
      { item: '幹線交通を担う道路に近接する空間', value: '道路端から2車線以下15m／超20m以内', c2: '70 dB 以下', note: '夜間 65 dB 以下（屋内透過特例：昼45／夜40 dB以下）' },
      { item: '新幹線鉄道騒音 類型I', value: '主として住居の用に供される地域', c2: '70 dB 以下', note: '通過音上位半数パワー平均' },
      { item: '新幹線鉄道騒音 類型II', value: '商工業等・通常生活を保全する地域', c2: '75 dB 以下', note: '通過音上位半数パワー平均' },
      { item: '航空機騒音 類型I', value: '専ら住居の用に供される地域', c2: '57 dB 以下（Lden）', note: '夕方+5 dB／夜間+10 dB補正' },
      { item: '航空機騒音 類型II', value: 'その他通常生活を保全する必要がある地域', c2: '62 dB 以下（Lden）', note: '夕方+5 dB／夜間+10 dB補正' }
    ],
    remarks: ['一般地域・道路の基準は等価騒音レベル（LAeq）。県内各地域の類型指定は県・鹿児島市等の公示で確認してください。'],
    sourceUrl: 'https://www.env.go.jp/kijun/oto.html'
  },
  {
    id: 'noise-law-general',
    category: 'noise',
    group: '騒音規制法',
    title: '騒音規制法（特定工場・特定建設作業・自動車騒音要請限度）',
    scope: '国（基準範囲・一律）',
    scopeType: 'national',
    statuses: ['current'],
    basis: '騒音規制法・同施行規則・告示',
    checkedDate: '2026-12-28',
    columns: ['規制対象', '区分', '基準値・範囲', '備考'],
    rows: [
      { item: '特定工場等（国基準範囲）', value: '第1種区域（良好な住居環境）', c2: '昼 45〜50 / 朝夕 40〜45 / 夜 40 dB以下', note: '自治体はこの範囲内で具体値を決定' },
      { item: '特定工場等（国基準範囲）', value: '第4種区域（主として工業等）', c2: '昼 70 / 朝夕 65〜70 / 夜 60 dB以下', note: '学校・病院周辺は5 dB減等の補正あり' },
      { item: '特定建設作業', value: 'くい打機・さく岩機・バックホウ等', c2: '85 dB 以下（敷地境界）', note: '原則19〜翌7時禁止・日曜休日禁止・作業開始7日前届出' },
      { item: '自動車騒音要請限度', value: '1車線道路（住居系 a区域）', c2: '昼 65 / 夜 55 dB', note: 'LAeq' },
      { item: '自動車騒音要請限度', value: '2車線以上道路（住居系）', c2: '昼 70〜75 / 夜 65〜70 dB', note: '区域区分（a/b/c）による' },
      { item: '自動車騒音要請限度', value: '幹線交通を担う道路近接区域', c2: '昼 75 / 夜 70 dB', note: '市町村長が公安委員会へ要請する基準' }
    ],
    remarks: ['県内ほぼ全域が何らかの指定地域に該当。市町村ごとの具体数値は下記（鹿児島市例）または各窓口で確認してください。'],
    sourceUrl: 'https://www.env.go.jp/air/noise/index.html'
  },
  {
    id: 'noise-kagoshima-ordinance',
    category: 'noise',
    group: '鹿児島県条例',
    title: '鹿児島県公害防止条例（深夜営業騒音・拡声機使用制限）',
    scope: '鹿児島県条例',
    scopeType: 'prefecture',
    statuses: ['local', 'current'],
    basis: '鹿児島県公害防止条例',
    checkedDate: '2026-12-28',
    columns: ['規制項目', '区域区分・条件', '基準値', '備考'],
    rows: [
      { item: '深夜営業騒音（22時〜翌6時）', value: '第1種区域（飲食店・喫茶店等）', c2: '40 dB 以下', note: '鹿児島市・西之表市・奄美市を除く' },
      { item: '深夜営業騒音（22時〜翌6時）', value: '第2種区域', c2: '45 dB 以下', note: '鹿児島市・西之表市・奄美市を除く' },
      { item: '深夜営業騒音（22時〜翌6時）', value: '第3種区域', c2: '50 dB 以下', note: '鹿児島市・西之表市・奄美市を除く' },
      { item: '深夜営業騒音（22時〜翌6時）', value: '第4種区域', c2: '55 dB 以下', note: '鹿児島市・西之表市・奄美市を除く' },
      { item: '音響機器の使用制限（23時〜翌6時）', value: 'カラオケ・拡声装置・楽器等', c2: '原則使用制限（防音措置除く）', note: '住居系・近隣商業地域等' },
      { item: '拡声機（一般規制）', value: '音源から30 m地点', c2: '65 dB 以下（中央値）', note: '1回10分以内・15分以上休止等の制限あり' },
      { item: '拡声機（商業宣伝・移動）', value: '自動車等での宣伝', c2: '65 dB を超えないこと', note: '住居系・学校病院周囲等で厳格制限' }
    ],
    remarks: ['鹿児島市・西之表市・奄美市は深夜営業騒音について各市独自の条例・規定を確認してください。'],
    sourceUrl: 'https://www.pref.kagoshima.jp/'
  },
  {
    id: 'noise-kagoshima-city',
    category: 'noise',
    group: '市町村詳細',
    title: '鹿児島市 騒音規制基準（特定工場等）',
    scope: '鹿児島市',
    scopeType: 'city',
    municipalityId: 'kagoshima-city',
    statuses: ['local', 'current'],
    basis: '騒音規制法に基づく鹿児島市規制基準（かごしまiマップ環境規制図で地番確認可）',
    checkedDate: '2026-12-28',
    columns: ['区域区分', '朝（6〜8時）', '昼間（8〜18時）', '夕（18〜22時）', '夜間（22〜翌6時）', '主な該当地域'],
    rows: [
      { item: '第1種区域', value: '45 dB', c2: '50 dB', c3: '45 dB', c4: '40 dB', note: '第一種・第二種低層住居専用地域等' },
      { item: '第2種区域', value: '50 dB', c2: '60 dB', c3: '50 dB', c4: '45 dB', note: '第1・3・4種及び工業専用以外の区域' },
      { item: '第3種区域', value: '60 dB', c2: '65 dB', c3: '60 dB', c4: '50 dB', note: '近隣商業・商業・準工業地域等' },
      { item: '第4種区域', value: '65 dB', c2: '70 dB', c3: '70 dB', c4: '55 dB', note: '工業地域等' }
    ],
    remarks: ['学校・保育所・病院（入院施設あり）・図書館・特別養護老人ホーム等の敷地周囲おおむね50 m以内は各基準値から 5 dB を減じた値。'],
    sourceUrl: 'https://www.city.kagoshima.lg.jp/'
  },

  // ===== IV 振動 =====
  {
    id: 'vibration-law-general',
    category: 'vibration',
    group: '振動規制法',
    title: '振動規制法（特定工場・特定建設作業・道路交通振動要請限度）',
    scope: '国（基準範囲・一律）',
    scopeType: 'national',
    statuses: ['current'],
    basis: '振動規制法・同施行規則・告示',
    checkedDate: '2026-12-28',
    columns: ['規制対象', '区域区分', '昼間基準値', '夜間基準値・備考'],
    rows: [
      { item: '特定工場等（国基準範囲）', value: '第1種区域（良好な住居環境）', c2: '60〜65 dB', note: '夜間 55〜60 dB（学校・病院周囲は5 dB減）' },
      { item: '特定工場等（国基準範囲）', value: '第2種区域（住居＋商工業等）', c2: '65〜70 dB', note: '夜間 60〜65 dB（学校・病院周囲は5 dB減）' },
      { item: '特定建設作業', value: 'くい打機・ブレーカー等', c2: '75 dB 以下（敷地境界）', note: '原則昼間のみ・日曜休日禁止・連続6日以内' },
      { item: '道路交通振動 要請限度', value: '第1種区域（住居系）', c2: '65 dB', note: '夜間 60 dB（施行規則別表第二）' },
      { item: '道路交通振動 要請限度', value: '第2種区域（商工業系）', c2: '70 dB', note: '夜間 65 dB（施行規則別表第二）' }
    ],
    remarks: ['自治体により昼夜の時間帯定義・学校病院周囲の補正が異なる場合があります。'],
    sourceUrl: 'https://www.env.go.jp/air/vibration/index.html'
  },
  {
    id: 'vibration-kagoshima-city',
    category: 'vibration',
    group: '市町村詳細',
    title: '鹿児島市 振動規制基準（特定工場等）',
    scope: '鹿児島市',
    scopeType: 'city',
    municipalityId: 'kagoshima-city',
    statuses: ['local', 'current'],
    basis: '振動規制法に基づく鹿児島市規制基準',
    checkedDate: '2026-12-28',
    columns: ['区域区分', '昼間（8〜19時）', '夜間（19〜翌8時）', '備考'],
    rows: [
      { item: '第1種区域', value: '60 dB 以下', c2: '55 dB 以下', note: '良好な住居環境を保全する区域' },
      { item: '第2種区域', value: '65 dB 以下', c2: '60 dB 以下', note: 'その他の指定区域' }
    ],
    remarks: ['学校・病院・保育所等の周辺における減算規定等は市窓口または「かごしまiマップ」で確認してください。'],
    sourceUrl: 'https://www.city.kagoshima.lg.jp/'
  },

  // ===== V 悪臭 =====
  {
    id: 'odor-substances',
    category: 'odor',
    group: '悪臭防止法',
    title: '特定悪臭物質（22物質）国基準範囲 ＆ 鹿児島県 A/B地域基準値',
    scope: '国＋鹿児島県',
    scopeType: 'prefecture',
    statuses: ['current', 'local'],
    basis: '悪臭防止法施行規則／鹿児島県 悪臭防止法規制基準（敷地境界線・第1号基準）',
    checkedDate: '2026-12-28',
    columns: ['No.', '特定悪臭物質名', '国基準範囲 (ppm)', '鹿児島県 A地域 (ppm)', '鹿児島県 B地域 (ppm)', '主なにおいの特徴'],
    rows: [
      { item: '1', value: 'アンモニア', c2: '1〜5', c3: '1', c4: '2', note: 'し尿のようなにおい' },
      { item: '2', value: 'メチルメルカプタン', c2: '0.002〜0.01', c3: '0.002', c4: '0.004', note: '腐った玉ねぎ' },
      { item: '3', value: '硫化水素', c2: '0.02〜0.2', c3: '0.02', c4: '0.06', note: '腐った卵' },
      { item: '4', value: '硫化メチル', c2: '0.01〜0.2', c3: '0.01', c4: '0.05', note: '腐ったキャベツ' },
      { item: '5', value: '二硫化メチル', c2: '0.009〜0.1', c3: '0.009', c4: '0.03', note: '腐ったキャベツ' },
      { item: '6', value: 'トリメチルアミン', c2: '0.005〜0.07', c3: '0.005', c4: '0.02', note: '腐った魚' },
      { item: '7', value: 'アセトアルデヒド', c2: '0.05〜0.5', c3: '0.05', c4: '0.1', note: '刺激的な青くさいにおい' },
      { item: '8', value: 'プロピオンアルデヒド', c2: '0.05〜0.5', c3: '0.05', c4: '0.1', note: '甘酸っぱい焦げたにおい' },
      { item: '9', value: 'ノルマルブチルアルデヒド', c2: '0.009〜0.08', c3: '0.009', c4: '0.03', note: '甘酸っぱい焦げたにおい' },
      { item: '10', value: 'イソブチルアルデヒド', c2: '0.02〜0.2', c3: '0.02', c4: '0.07', note: '甘酸っぱい焦げたにおい' },
      { item: '11', value: 'ノルマルバレルアルデヒド', c2: '0.009〜0.05', c3: '0.009', c4: '0.02', note: 'むせる甘酸っぱい焦げ臭' },
      { item: '12', value: 'イソバレルアルデヒド', c2: '0.003〜0.01', c3: '0.003', c4: '0.006', note: 'むせる甘酸っぱい焦げ臭' },
      { item: '13', value: 'イソブタノール', c2: '0.9〜20', c3: '0.9', c4: '4', note: '発酵した刺激臭' },
      { item: '14', value: '酢酸エチル', c2: '3〜20', c3: '3', c4: '7', note: 'シンナー様' },
      { item: '15', value: 'メチルイソブチルケトン', c2: '1〜6', c3: '1', c4: '3', note: 'シンナー様' },
      { item: '16', value: 'トルエン', c2: '10〜60', c3: '10', c4: '30', note: 'ガソリン様' },
      { item: '17', value: 'スチレン', c2: '0.4〜2', c3: '0.4', c4: '0.8', note: '都市ガス様' },
      { item: '18', value: 'キシレン', c2: '1〜5', c3: '1', c4: '2', note: 'ガソリン様' },
      { item: '19', value: 'プロピオン酸', c2: '0.03〜0.2', c3: '0.03', c4: '0.07', note: '酸っぱい刺激臭' },
      { item: '20', value: 'ノルマル酪酸', c2: '0.001〜0.006', c3: '0.001', c4: '0.002', note: '汗くさいにおい' },
      { item: '21', value: 'ノルマル吉草酸', c2: '0.0009〜0.004', c3: '0.0009', c4: '0.002', note: 'むれた靴下様' },
      { item: '22', value: 'イソ吉草酸', c2: '0.001〜0.01', c3: '0.001', c4: '0.004', note: 'むれた靴下様' }
    ],
    remarks: [
      '鹿児島市・出水市・日置市・霧島市・さつま町等は特定悪臭物質ではなく「臭気指数規制」を採用しています。',
      '自治体によりB1/B2等の細分化や第2号基準（排出口）・第3号基準（排出水）が設定されています。'
    ],
    sourceUrl: 'https://www.env.go.jp/air/akushu/index.html'
  },
  {
    id: 'odor-kagoshima-city',
    category: 'odor',
    group: '市町村詳細',
    title: '鹿児島市 悪臭規制基準（臭気指数規制）',
    scope: '鹿児島市',
    scopeType: 'city',
    municipalityId: 'kagoshima-city',
    statuses: ['local', 'current'],
    basis: '悪臭防止法に基づく鹿児島市規制基準',
    checkedDate: '2026-12-28',
    columns: ['地域区分', '敷地境界（1号基準）', '主な該当地域', '排出口（2号）・排出水（3号）'],
    rows: [
      { item: 'A地域', value: '臭気指数 12', c2: '低層・中高層住居専用地域等', note: '排出口・排出水は法施行規則算定式により算出' },
      { item: 'B地域', value: '臭気指数 15', c2: '住居地域・準住居地域等', note: '同上' },
      { item: 'C地域', value: '臭気指数 18', c2: '近隣商業・商業・準工業・工業地域等', note: '同上' }
    ],
    remarks: ['詳細な区域境界は「かごしまiマップ（環境規制図）」または鹿児島市環境保全課で確認できます。'],
    sourceUrl: 'https://www.city.kagoshima.lg.jp/'
  },
  {
    id: 'odor-kirishima-city',
    category: 'odor',
    group: '市町村詳細',
    title: '霧島市 悪臭規制基準（臭気指数規制）',
    scope: '霧島市',
    scopeType: 'city',
    municipalityId: 'kirishima',
    statuses: ['local', 'current'],
    basis: '悪臭防止法に基づく霧島市規制基準（市内全域で臭気指数規制導入）',
    checkedDate: '2026-12-28',
    columns: ['地域区分', '敷地境界（1号基準）', '備考'],
    rows: [
      { item: 'A地域', value: '臭気指数 12', note: '排出口・排出水は算定式により算出。詳細区域は市HP・窓口で確認' },
      { item: 'B地域', value: '臭気指数 15', note: '同上' }
    ],
    remarks: ['霧島市は市内全域で複合臭にも対応可能な臭気指数規制を採用。'],
    sourceUrl: 'https://www.city-kirishima.jp/'
  },
  {
    id: 'odor-satsuma-town',
    category: 'odor',
    group: '市町村詳細',
    title: 'さつま町 悪臭規制基準（臭気指数規制）',
    scope: 'さつま町',
    scopeType: 'city',
    municipalityId: 'satsuma',
    statuses: ['local', 'current'],
    basis: '悪臭防止法に基づくさつま町規制基準（鹿児島県公開情報参照）',
    checkedDate: '2026-12-28',
    columns: ['地域区分', '敷地境界（1号基準）', '備考'],
    rows: [
      { item: 'A地域', value: '臭気指数 12', note: '詳細区域・排出口/排出水基準は町担当課で確認' },
      { item: 'B地域', value: '臭気指数 15', note: '同上' }
    ],
    remarks: ['県公開情報で臭気指数規制の採用が確認されている町。'],
    sourceUrl: 'https://www.pref.kagoshima.jp/'
  }
);
