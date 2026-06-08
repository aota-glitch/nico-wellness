export const clinic = {
  name: "nico wellness デンタルクリニック広尾",
  url: "https://nico-wellness.com"
};

export const editorialAuthor = {
  slug: "nico-editorial-team",
  name: "nico wellness デンタルクリニック広尾 編集部",
  role: "執筆者",
  description: "nico wellness デンタルクリニック広尾の診療方針と医療監修体制に基づき、歯科・矯正歯科・美容医療に関する情報をわかりやすく発信します。"
};

export const reviewers = {
  okumura: {
    slug: "doctor-okumura-takahiro",
    name: "奥村 高広",
    role: "歯科医師",
    alumni: "東京医科歯科大学",
    memberOf: ["日本矯正歯科学会", "日本歯科麻酔学会", "歯科恐怖症学会"],
    description: "東京医科歯科大学歯学部卒業。nico wellness デンタルクリニック広尾でワイヤー矯正を主に担当する歯科医師です。10年以上の臨床経験を通じ、歯列矯正・噛み合わせ・治療選択に関する専門的な知見をもとに、患者様を正しい選択へ導き、健康とQOL向上に貢献します。日本矯正歯科学会、日本歯科麻酔学会、歯科恐怖症学会に所属しています。"
  },
  sato: {
    slug: "doctor-sato-taisei",
    name: "佐藤 大晟",
    role: "医師",
    alumni: "東京大学",
    memberOf: ["日本形成外科学会", "アメリカ形成外科学会", "日本再生医療学会", "日本美容外科学会"],
    description: "東京大学医学部卒業。nico wellness デンタルクリニック広尾で形成外科・美容外科を担当する医師です。施術ありきではなく、患者様が「どうなりたいか」から一緒に考え、違和感のない自然な美しさを提案します。日本形成外科学会、アメリカ形成外科学会、日本再生医療学会、日本美容外科学会に所属しています。"
  },
  okano: {
    slug: "doctor-okano-shuichiro",
    name: "岡野 修一郎",
    role: "歯科医師",
    alumni: "日本大学松戸歯学部",
    memberOf: ["ヨーロッパアライナー矯正歯科学会", "日本矯正歯科学会", "日本成人矯正歯科学会"],
    description: "日本大学松戸歯学部卒業。nico wellness デンタルクリニック広尾でアライナー（マウスピース）矯正を担当する歯科医師です。マウスピース矯正に関する専門知識と治療技術をもとに、たしかな診断に裏打ちされたアライナー矯正を提供します。ヨーロッパアライナー矯正歯科学会、日本矯正歯科学会、日本成人矯正歯科学会に所属しています。"
  },
  inoue: {
    slug: "doctor-inoue-keisuke",
    name: "井上 敬介",
    role: "歯科医師",
    alumni: "東京歯科大学",
    memberOf: ["日本歯科補綴学会", "日本口腔インプラント学会", "日本小児口腔発達学会"],
    description: "東京歯科大学卒業。nico wellness デンタルクリニック広尾で小児の予防的矯正（ORT矯正）と、0歳からの舌小帯ケア・母乳育児支援を専門に担当する歯科医師です。小児の口腔発達と健やかな成長を重視し、子どもたちの成長力を引き出す診療を行います。日本歯科補綴学会、日本口腔インプラント学会、日本小児口腔発達学会に所属しています。"
  }
};

export function chooseReviewer({ title = "", category = "" }) {
  if (category === "小児矯正" || /(小児|子ども|こども|子供|発育|舌小帯|母乳)/.test(title)) return reviewers.inoue;
  if (/マウスピース|アライナー|インビザライン/.test(title)) return reviewers.okano;
  if (/美容外科|形成外科|ボトックス|ヒアルロン酸|しわ|たるみ/.test(title)) return reviewers.sato;
  return reviewers.okumura;
}
