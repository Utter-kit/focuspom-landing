import { periodStats } from "./simulator.mjs";

// K02–K03: only calculate the requested value. Conversation history keeps the intent,
// never a copy of the tasks or session history.
const periods = { today: "今天", yesterday: "昨天", week: "本周", month: "本月", year: "今年" };
const periodNames = {
  今天: "today", 今日: "today", 昨天: "yesterday", 昨日: "yesterday", 本周: "week", 这周: "week",
  本星期: "week", 这星期: "week", 本月: "month", 这个月: "month", 今年: "year", 本年: "year",
};
const periodWords = Object.keys(periodNames).join("|");
const periodFollowUp = new RegExp("^(?:那|那么|换成|再看|看看)?(" + periodWords + ")(?:呢|的呢|怎么样|多少)?$");
const personalStats = new RegExp(
  "(?:" + periodWords + "|我|累计|总共|一共).{0,10}(?:专注了?(?:多久|多长时间|多少分钟|多长|几分钟|几次|几轮)|专注时长|完成了?(?:几|多少)(?:个)?(?:番茄|轮|次)|做了?(?:几|多少)(?:个)?(?:番茄|轮)|几个番茄|专注数据|专注情况|的统计|统计一下|几轮了)" +
  "|^(?:查一下|看看|查看|查查|帮我查)?(?:我)?(?:今天|本周|本月|今年|这周|这个月)的?(?:记录|统计|专注记录|数据|完成情况|专注)$"
);

function statusReply(state) {
  const { mode, remaining, round, totalRounds, sample, minutes } = state;
  const time = remaining < 60 ? remaining + " 秒" : remaining % 60 === 0 ? remaining / 60 + " 分钟" :
    Math.floor(remaining / 60) + " 分 " + remaining % 60 + " 秒";
  const prefix = sample ? "这是状态预览，不计入统计。" : "";
  const current = "第 " + round + " 轮";
  if (mode === "idle") return current + "还没开始。你选了 " + minutes + " 分钟，点「开始专注」就能计时。";
  if (mode === "complete") return prefix + current + "已完成。" + (round === totalRounds ? "这组做完了，可以长休一下。" : "可以歇一会儿，也可以直接点「开始下一轮」。");
  if (state.confirmingSkip) return prefix + "这轮还剩 " + time + "。如果不想跳过，点「继续专注」就能接着做。";
  if (mode === "paused") return prefix + current + "已暂停，还剩 " + time + "。准备好了就点「继续专注」。";
  if (mode === "running") return prefix + "你正在做" + current + "，还剩 " + time + "。";
  return prefix + current + "结束了，" + (mode === "shortBreak" ? "短休息" : "长休息") + "还剩 " + time + "。";
}

function taskReply(state) {
  const task = state.tasks.find(item => item.active) ?? state.tasks[0];
  if (!task) return "你还没选任务。可以直接开始，也可以先去「任务」点「＋」加一项。";
  const progress = "你选的是「" + task.name + "」，进度 " + task.done + "/" + task.total + "。";
  return progress + (task.done >= task.total ? "这项已经达标了，再做一轮也会记时间。" : "");
}

function statsReply(state, range) {
  const { rounds, minutes } = periodStats(state.records, range);
  if (rounds) return periods[range] + "你在这里做完了 " + rounds + " 轮，共专注 " + minutes + " 分钟。";
  const empty = periods[range] + "在这页还没有完成记录。";
  if (range === "yesterday") return empty + "如果是在手机上做的，可以去 App 的「统计」里看看。";
  if (state.sample) return empty + "你现在看的是预览，不会计入统计。";
  if (state.mode === "running") return empty + "这轮还在计时，做完就会算进去。";
  if (state.mode === "paused") return empty + "这轮暂停了，点「继续专注」做完就会算进去。";
  return empty + "在模拟器点「开始专注」，做完一轮就能看到。";
}

const nativeHelp = {
  task: "我看不到你手机里的任务。打开 App 的「计时」，顶部就是你选的那一项。",
  status: "我这里看不到手机的倒计时。打开 App 的「计时」，圆环里就是剩余时间。",
  stats: "我看不到手机里的记录。打开 App 的「统计」，在「本周专注」里找对应星期的柱子，就能看那天的专注时间。",
};

function asksCurrentTime(query) {
  const remaining = /^(?:请|请问)?(?:告诉我|帮我看(?:一下|看)?|查一下|查查|看看)?(?:模拟器|网页|官网|手机app|app|手机上)?(?:里|上)?(?:我)?(?:的)?(?:现在|当前|这轮|这一轮|本轮|计时器|专注|倒计时|休息|短休|长休){0,4}(?:还剩|剩下|剩余|还有|还要)(?:下|时间)?(?:多长时间|多少时间|多久|多少|几分钟|多少分钟|几秒|多少秒)(?:才?结束|才?到点|了|呢|啊|呀|吗)?$/;
  const phase = /(?:我现在|当前|这轮|本轮|这一轮|现在是|我在|模拟器).{0,4}(?:第几轮|计时状态|暂停了吗|在计时吗|专注中吗|倒计时状态|进行到哪|什么时候结束|还有多少时间)/;
  return remaining.test(query) || phase.test(query) ||
    /^(?:看看|看一下|查看|查一下)?(?:第几轮了?|现在第几轮|还在计时吗|本轮状态|当前进度|本轮进度|我的进度|计时进度|倒计时还剩多少|剩余时间|还剩多少时间)$/.test(query);
}

function asksCurrentTask(query) {
  const question = query.replace(/^(?:可以|能不能|能|请)?(?:帮我)?(?:看看|看一下|查询|查看|查一下|查查)?(?:网页|模拟器|手机app|app|手机上)?(?:里)?/, "");
  return /^(?:我)?(?:现在|当前|本轮|这一轮|这轮|正在|已选|选中|选了|选择了|在做|在进行|在计时|关联|我的)(?:的|是|在|正在|做|进行|选择|选中|关联|选了|绑定|哪一?项|哪个|什么|啥){0,6}任务(?:名称|是什么|是哪个|是啥|进度|完成了吗|怎么样|到哪了|呢|了|吗)?$/.test(question) ||
    /^(?:我的|当前的?)任务进度(?:怎么样|如何|多少)?$/.test(question);
}

export function personalReply(query, previous, state, platform, switchingPlatform) {
  let intent;
  let period = "today";
  const followUp = periodFollowUp.exec(query);
  if (switchingPlatform && previous?.personal) {
    intent = previous.personal;
    period = previous.period;
  } else if (previous?.personal === "stats" && followUp) {
    intent = "stats";
    period = periodNames[followUp[1]];
  } else if (asksCurrentTime(query)) {
    intent = "status";
  } else if (asksCurrentTask(query)) {
    intent = "task";
  } else if (personalStats.test(query) && !/怎么查|怎么看|在哪里|在哪看|如何|怎么算|为什么|为啥|从哪|怎么计算|为何/.test(query)) {
    intent = "stats";
    const word = Object.keys(periodNames).find(name => query.includes(name));
    if (word) period = periodNames[word];
  }
  if (!intent) return null;
  if (platform === "app" || !state) return { personal: intent, period, platform, answer: nativeHelp[intent] };
  let answer;
  if (intent === "status") answer = statusReply(state);
  else if (intent === "task") answer = taskReply(state);
  else answer = statsReply(state, period);
  return { personal: intent, period, platform: "web", answer };
}

// K04: small, product-specific work sessions. Each example has a concrete stopping point.
const activities = [
  { match: /读书|阅读|看书|读两页/, minutes: 5,
    5: "前 4 分钟读两页，最后 1 分钟合上书，试着说出一个要点。",
    10: "花 7 分钟读一小节，剩下 3 分钟写一句摘要，记下一个还没想通的问题。" },
  { match: /写作|写稿|写文章|写一段|写论文|写报告|写开头/,
    5: "先用 1 分钟想清楚要说什么，接着用 4 分钟写完开头的三句话，先别急着改。",
    10: "先花 2 分钟列提纲，接着用 7 分钟写完开头，最后留 1 分钟想想下一段怎么接。" },
  { match: /背单词|记单词|学英语|背词/,
    5: "遮住释义，用 3 分钟自测 5 个单词。最后 2 分钟只看没记住的那几个。",
    10: "用 6 分钟自测 10 个单词，留 4 分钟再过一遍答错的词，圈出明天要复习的。" },
  { match: /复习|备考|错题|刷题|做题|考试|学习/,
    5: "挑一道错题，盖住答案，用 3 分钟重做卡住的那一步。最后花 2 分钟对答案，写下错在哪儿。",
    10: "挑一道错题，先给自己 6 分钟独立做完。剩下 4 分钟对照答案，在出错的那一步旁边记下原因。" },
  { match: /编程|写代码|改bug|修bug|开发任务/,
    5: "用 3 分钟复现一次问题，再花 2 分钟记下你期待看到什么、实际看到了什么。",
    10: "先用 3 分钟复现问题，再用 5 分钟排查原因。最后留 2 分钟写下下一步要验证什么。" },
  { match: /开会|会议|汇报|周报|工作计划/,
    5: "先用 4 分钟把汇报写成三句话，分别说进展、难点和下一步。最后 1 分钟读一遍。",
    10: "先花 3 分钟翻翻工作记录，5 分钟写出汇报最重要的三点，最后 2 分钟核对数字。" },
  { match: /分心|走神|拖延|静不下心|没动力|难以开始|注意力不集中|不想开始/, minutes: 5,
    5: "先用 1 分钟关掉无关的窗口，剩下 4 分钟只做一小步，比如写出第一句话。",
    10: "给自己 1 分钟选一件小事，接下来 8 分钟只做它。最后 1 分钟记下停在哪儿，方便下次接着做。" },
];

export function planReply(query, previous, platform) {
  const normalized = query.replace(/十分钟|10min(?:utes?)?/g, "10分钟").replace(/五分钟|5min(?:utes?)?/g, "5分钟");
  const length = normalized.match(/(?:^|[^\d])(10|5)分钟/);
  const follow = previous?.plan && /^(?:那|换成|改成|如果是|只有|再来个|再给个)?(?:5分钟|10分钟|阅读|读书|写作|备考|复习|编程|背单词|写代码)(?:的呢|呢|怎么安排|怎么办|怎么做)?$/.test(normalized);
  const activity = activities.find(item => item.match.test(normalized));
  const asksForPlan = /(?:想用|只有|只剩|就剩|有空|只好|给我|先来|抽出|利用|安排|怎么|如何|做什么|干什么|做点啥|做啥|干啥|举个例子|能做|先做|帮我|建议|计划|练习|试试|适合)/.test(normalized);
  const shortTopic = /^(?:我想|我要|我在|帮我|我总是|总是|容易|老是|经常|我|想|有点)?(?:阅读|读书|写作|备考|复习|刷题|背单词|分心|走神|拖延|注意力不集中|静不下心|没动力|编程)(?:怎么开始|怎么办|呢|了)?$/.test(normalized);
  const simpleBudget = /^(?:我|现在|我现在|我今天|今天|我手上|帮我|给我)?(?:有|只有|就|还剩|剩|只剩|只想专注|有空|规划|安排)?(?:5|10)分钟(?:的时间)?(?:(?:可以|能)?(?:做|干)(?:点)?(?:什么|嘛|啥)|怎么用|怎么安排|怎么专注|够吗|可以吗)?$/.test(normalized);
  const namedSession = activity && (length || (asksForPlan && /专注|番茄钟|安排|时间分配/.test(normalized)));
  if (!follow && !simpleBudget && !shortTopic && !namedSession) return null;
  if (/一组|周期|时长设置|调整|统计|计时器|怎么添加任务|怎么删除任务|怎么设置|怎么改|暂停|提醒|为什么|怎么用这个/.test(normalized)) return null;
  const selected = activity ?? (follow ? previous.plan : activities[0]);
  const recommended = selected.minutes ?? 10;
  const minutes = length ? Number(length[1]) : follow ? previous.minutes : recommended;
  const path = platform === "app" ? "在 App 的「设置 → 计时器」里调到 " + minutes + " 分钟。" :
    (follow ? "那就选 " : "在模拟器选 ") + minutes + " 分钟。";
  const next = platform === "app" ? "回到「计时」，点「开始」就行。" : "点「开始专注」就能计时。做完这轮再看「统计」，就知道用了多久。";
  return { platform, plan: selected, minutes, answer: path + selected[minutes], next };
}
