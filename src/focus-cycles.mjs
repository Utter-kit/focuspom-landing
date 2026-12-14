// Bounds and defaults match SettingsView.swift and AppSettings.swift.
export const settings = {
  focus: { name: "专注", min: 1, max: 60, initial: 25 },
  short: { name: "短休", min: 1, max: 30, initial: 5 },
  long: { name: "长休", min: 5, max: 60, initial: 15 },
  interval: { name: "长休间隔", min: 2, max: 8, initial: 4 },
};
export const defaults = Object.fromEntries(Object.entries(settings).map(([key, item]) => [key, item.initial]));
export const cycleDirectory = "/knowledge/focus-cycles-v1/";
const number = "(-?\\d+(?:\\.\\d+)?|[零一二两三四五六七八九十]+)";
const settingPrefix = "(?:时长|时间)?(?:设为|设置为|改为|改成|调成|换成|为|是)?";
const readings = {
  focus: new RegExp("专注" + settingPrefix + number),
  short: new RegExp("短休(?:息)?" + settingPrefix + number),
  long: new RegExp("长休(?:息)?(?!间隔)" + settingPrefix + number),
  interval: new RegExp("(?:每(?:隔)?|长休(?:息)?间隔" + settingPrefix + ")" + number + "(?:个番茄|轮|次|个|$)"),
};

function readNumber(text) {
  if (/^-?\d/.test(text)) return Number(text);
  const digits = "零一二三四五六七八九";
  const [tens, ones] = text.replaceAll("两", "二").split("十");
  if (ones === undefined) return digits.indexOf(tens);
  return (tens ? digits.indexOf(tens) : 1) * 10 + (ones ? digits.indexOf(ones) : 0);
}

export function parseCycleQuestion(text, previous) {
  const query = text.normalize("NFKC").replace(/[\s：:]/g, "");
  const values = {};
  for (const [key, pattern] of Object.entries(readings)) {
    const found = pattern.exec(query);
    if (found) values[key] = readNumber(found[1]);
  }
  const asksDuration = /(?:一组|一个周期|长休前|长休后|一整个周期|默认节奏).{0,8}(?:用时|多久|多长|几分钟|多少分钟)|(?:算算?|估算).{0,4}(?:周期|一组用时)|默认要多久才长休/.test(query);
  const asksCycle = asksDuration && (previous?.cycle || /专注|番茄|长休|短休|默认|focuspom|focustime/i.test(query) ||
    /^(?:请问|请帮我算|算算)?(?:一组|一个周期|一整个周期)(?:的|要|总共|一共|用时)*(?:用时|多久|多长|几分钟|多少分钟)[呢吗？?]?$/.test(query));
  const changes = Object.keys(values).length;
  if (!asksCycle && changes < 2 && !(previous?.cycle && changes)) return null;
  const cycle = { ...(/默认/.test(query) ? defaults : previous?.cycle ?? defaults), ...values };
  if (/(?:专注|短休(?:息)?|长休(?:息)?).{0,8}(?:秒|小时)/.test(query) && changes) {
    return { answer: "手机 App 的专注和休息时长按整分钟设置。可以问「专注 30 分钟、每 3 轮长休，一组多久」。" };
  }
  for (const [key, { name, min, max }] of Object.entries(settings)) {
    if (!Number.isInteger(cycle[key]) || cycle[key] < min || cycle[key] > max) {
      return { answer: `App 的${name}可设为 ${min}–${max} ${key === "interval" ? "轮" : "分钟"}的整数。换成这个范围内的值就能计算。`, cycle: previous?.cycle };
    }
  }
  return { cycle, lookup: true, custom: changes > 0 };
}

export function cycleRow({ focus, short, long, interval }) {
  const work = focus * interval;
  const untilLong = work + short * (interval - 1);
  return [focus, short, long, interval, work, untilLong, untilLong + long];
}

function formatCycle(row, language) {
  const [focus, short, long, interval, work, untilLong, full] = row;
  if (language === "en") {
    return `That’s ${full} minutes in all. Your ${interval} sessions of ${focus} minutes give you ${work} minutes of focus. With ${short}-minute breaks in between, your ${long}-minute long break starts at minute ${untilLong}.`;
  }
  return `整组共 ${full} 分钟，其中专注 ${work} 分钟（${interval} 轮，每轮 ${focus} 分钟）。算上每次 ${short} 分钟的短休，第 ${untilLong} 分钟开始长休，再休息 ${long} 分钟就做完一组了。`;
}

const shards = new Map();
export async function resolveCycle(reply) {
  if (!reply.lookup) return reply;
  const { focus, short, long, interval } = reply.cycle;
  if (!shards.has(focus)) {
    const request = fetch(cycleDirectory + focus + ".json", { signal: AbortSignal.timeout?.(5000) })
      .then(response => {
        if (!response.ok) throw new Error("Cycle reference unavailable");
        return response.json();
      });
    shards.set(focus, request);
  }
  let row;
  try {
    const rows = await shards.get(focus);
    const perLong = settings.interval.max - settings.interval.min + 1;
    const perShort = (settings.long.max - settings.long.min + 1) * perLong;
    const position = (short - settings.short.min) * perShort + (long - settings.long.min) * perLong + interval - settings.interval.min;
    row = rows[position];
    if (row?.[0] !== focus || row[1] !== short || row[2] !== long || row[3] !== interval) throw new Error("Invalid cycle entry");
  } catch {
    shards.delete(focus);
    row = cycleRow(reply.cycle);
  }
  const next = reply.language === "en" ? "Try changing one setting, like “What about a 3-minute short break?”" :
    "想比较另一种节奏，可以接着说「专注改成 30 分钟」或「每 3 轮长休」。";
  return { cycle: reply.cycle, platform: reply.platform, answer: formatCycle(row, reply.language), next };
}
