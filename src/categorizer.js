const keywordMap = [
  {
    category: "小児矯正",
    keywords: ["小児矯正", "子どもの矯正", "こどもの矯正", "子供の矯正", "子どもの歯ならび", "子どもの歯並び", "お口の発育", "発育相談", "口腔機能", "MFT", "成長期", "床矯正", "プレオルソ"]
  },
  {
    category: "歯列矯正",
    keywords: ["歯列矯正", "矯正治療", "インビザライン", "マウスピース矯正", "ワイヤー矯正", "歯並び", "噛み合わせ"]
  },
  {
    category: "むし歯",
    keywords: ["むし歯", "虫歯", "う蝕", "カリエス", "詰め物", "被せ物", "根管", "歯が痛い"]
  },
  {
    category: "美容外科",
    keywords: ["美容外科", "美容", "審美", "ホワイトニング", "エアフロー", "クリーニング", "着色", "ステイン", "ボトックス", "ヒアルロン酸", "たるみ", "しわ"]
  },
  {
    category: "お知らせ",
    keywords: ["お知らせ", "休診", "診療時間", "年末年始", "ゴールデンウィーク", "夏季休暇", "新着", "キャンペーン"]
  }
];

export function inferCategory(page, allowedCategories) {
  const title = page.title || "";
  if (allowedCategories.includes("お知らせ") && /(お知らせ|掲載されました|メディア掲載|休診|診療時間|キャンペーン)/.test(title)) {
    return "お知らせ";
  }
  if (allowedCategories.includes("小児矯正") && /(子ども|こども|子供|小児|お口の発育|発育相談)/.test(title) && /(歯ならび|歯並び|矯正|発育|相談会)/.test(title)) {
    return "小児矯正";
  }

  const haystack = [
    page.title,
    page.excerpt,
    page.headings?.map((heading) => heading.text).join(" "),
    page.contentHtml
  ].join(" ");

  const scores = new Map(allowedCategories.map((category) => [category, 0]));
  for (const item of keywordMap) {
    if (!scores.has(item.category)) continue;
    for (const keyword of item.keywords) {
      const count = countOccurrences(haystack, keyword);
      scores.set(item.category, scores.get(item.category) + count);
    }
  }

  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]);
  if (ranked[0]?.[1] > 0) return ranked[0][0];
  return allowedCategories.includes("お知らせ") ? "お知らせ" : allowedCategories[0];
}

function countOccurrences(text, needle) {
  if (!needle) return 0;
  return text.split(needle).length - 1;
}
