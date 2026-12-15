import { defaults, settings } from "./focus-cycles.mjs";
import { periodStats } from "./simulator.mjs";

const periods = { today: "today", yesterday: "yesterday", week: "this week", month: "this month", year: "this year" };
const nativePersonal = {
  status: "Open Timer in the app to see how much time is left. I can only read the timer in this tab.",
  task: "You’ll find your selected task at the top of Timer in the app. Your phone’s tasks stay on your device.",
  stats: "Open Stats in the app to see your totals and the past seven days. I can only check sessions completed in this tab.",
};

function personal(intent, range, platform, state) {
  const reply = { personal: intent, range, platform };
  if (platform === "app" || !state) return { ...reply, answer: nativePersonal[intent] };
  const preview = state.sample ? "This is a preview, so it won’t count. " : "";
  let answer;
  if (intent === "task") {
    const task = state.tasks.find(t => t.active) ?? state.tasks[0];
    answer = task ? 'You’ve selected “' + task.name + '” (' + task.done + '/' + task.total + ').' :
      "You haven’t picked a task yet. Tap + in Tasks to add one, or start the timer on its own.";
  } else if (intent === "stats") {
    const { rounds, minutes } = periodStats(state.records, range);
    const count = rounds === 1 ? "1 session" : rounds + " sessions";
    const hint = range === "yesterday" ? "" : state.sample ? "Previews don’t count." :
      state.mode === "paused" ? "Tap Resume to finish this one." :
      state.mode === "running" ? "The one in progress will count when it ends." : "Tap Start focus to try a session.";
    answer = rounds ? "You finished " + count + " " + periods[range] + " in this tab, for " + minutes + " minutes of focus." :
      ("No completed sessions " + periods[range] + " in this tab yet. " + hint).trim();
  } else {
    const round = "Session " + state.round + " of " + state.totalRounds;
    const time = Math.floor(state.remaining / 60) + ":" + String(state.remaining % 60).padStart(2, "0");
    const messages = {
      idle: round + " hasn’t started yet. You’ve picked " + state.minutes + " minutes. Tap Start focus when you’re ready.",
      running: round + " has " + time + " left.",
      paused: round + " is paused with " + time + " left. Tap Resume to keep going.",
      complete: round + " is complete. You can view your stats, take a break or start the next session.",
      shortBreak: "You have " + time + " left on your short break.",
      longBreak: "You have " + time + " left on your long break.",
    };
    answer = preview + (state.confirmingSkip ? "You have " + time + " left. Tap Keep focusing to cancel the skip." : messages[state.mode]);
  }
  return { ...reply, answer };
}

// Work within the same time budget when the user changes activities, and vice versa.
const activities = [
  [/\bread(?:ing)?\b|\bchapter\b|\b(?:my|this|the) book\b/, "Read two pages in four minutes. Close the book and recall one idea in the last minute.",
    "Read one section for seven minutes. Spend the last three writing a one-sentence summary and a question."],
  [/writ|essay|draft|report/, "Take a minute to choose your point. Use the next four to draft three sentences.",
    "Outline for two minutes, draft the opening for seven and jot down what comes next in the last minute."],
  [/\b(?:stud|exam|revis|review|practic)/, "Retry a missed question for three minutes. Take two minutes to find where you went wrong.",
    "Try one practice question for six minutes. Use the last four to check the answer and note the tricky step."],
  [/cod(e|ing)|debug|programming/, "Reproduce one bug in three minutes. Spend two minutes writing down what you expected and what happened.",
    "Spend three minutes reproducing one bug and five narrowing it down. Use two minutes to plan your next check."],
  [/distract|procrastinat|can t focus|overwhelm|motivat/, "Take one minute to close distractions. Spend four on the smallest step, like writing the first sentence.",
    "Pick one small step in a minute. Give it eight minutes, then write down where to resume."],
];

function plan(index, minutes, platform) {
  const intro = platform === "app" ? "In Settings → Timer, set focus to " + minutes + " minutes. " :
    "Choose " + minutes + " min in the simulator. ";
  return { plan: index, minutes, platform, answer: intro + activities[index][minutes === 5 ? 1 : 2],
    next: platform === "web" ? "Tap Start focus. When the timer ends, open Stats to see your progress." : "Open Timer, pick a task and tap Start." };
}

const cycleInputs = {
  focus: [/\bfocus(?: sessions?)?(?: for| to| of)? (\d+(?:\.\d+)?)/, /(\d+(?:\.\d+)?) min(?:ute)?s? (?:of )?(?:focus|sessions?)/],
  short: [/short breaks?(?: of| to| for)? (\d+(?:\.\d+)?)/, /(\d+(?:\.\d+)?) min(?:ute)?s? short breaks?/],
  long: [/long breaks?(?: of| to| for)? (\d+(?:\.\d+)?)/, /(\d+(?:\.\d+)?) min(?:ute)?s? long breaks?/],
  interval: [/(?:every |after |for )?(\d+) (?:sessions?|rounds?|pomodoros?)\b/],
};

function cycleReply(q, previous, explicit, platform, switching) {
  const changes = {};
  for (const [name, patterns] of Object.entries(cycleInputs)) {
    for (const pattern of patterns) {
      const match = pattern.exec(q);
      if (match) { changes[name] = Number(match[1]); break; }
    }
  }
  const count = Object.keys(changes).length;
  const custom = changes.short != null || changes.long != null || changes.interval != null;
  if (!/\b(?:cycle|full set|until (?:a |the )?long break)\b/.test(q) && count < 2 &&
      !(previous?.cycle && (switching || count)) && !(custom && /every|long break after/.test(q))) return null;
  const target = explicit ?? (custom ? "app" : platform);
  const cycle = { ...(/default/.test(q) ? defaults : previous?.cycle ?? defaults), ...changes };
  if (target === "web") return { platform: "web", cycle,
    answer: "A four-session web cycle takes 28 minutes with 5-minute sessions or 48 minutes with 10-minute sessions. That includes three 1-minute breaks and a final 5-minute break." };
  for (const [key, { min, max }] of Object.entries(settings)) {
    if (!Number.isInteger(cycle[key]) || cycle[key] < min || cycle[key] > max) {
      const label = {focus:"focus time",short:"short break",long:"long break",interval:"long break interval"}[key];
      return { platform: "app", cycle: previous?.cycle, answer: "Set the " + label + " to a whole number from " + min + " to " + max + (key === "interval" ? " sessions." : " minutes.") };
    }
  }
  return { platform: "app", cycle, lookup: true, language: "en" };
}

const guides = [
  [/^(?:hi|hello|hey|help|what can you do|who are you)$/, "I can help you plan a session, check the timer or look up your stats in this tab. What are you working on?"],
  [/^(?:ok|okay|thanks|thank you|got it|cheers)(?: so much)?$/, "You’re welcome. Enjoy your next session!"],
  [/what is (?:this|focuspom|focustime|a pomodoro)|what s (?:this|focuspom)|what does (?:it|focuspom) do|how does (?:it|this|focuspom) work|^focuspom$|is it (?:good|useful)|features/,
    "FocusPom is a Pomodoro timer. Pick one task, work on it for a short stretch, then take a break. Stats shows how much time you spent focusing."],
  [/privacy|private|upload|personal data|what (?:data |information )?can you (?:see|access)|chat history|save my (?:chat|questions)|chat saved/,
    "I only check the simulator in this tab. Your questions and tasks stay in your browser, and I can’t see trial contact details. Refreshing clears this chat."],
  [/trial.*(?:mail|invit|sent|save|contact|when)|(?:invite|email|hear back|testflight)/,
    "The trial form saves your interest in this browser only. It won’t send an email or an invitation."],
  [/^(?:(?:please |can i |how (?:do|can) i |i want to |i d like to )?(?:request|join|sign up for|register for|try|get|book) (?:an? |the )?)?(?:app trial|trial|beta|early access)$/,
    "Use App trial below to save your interest in this browser. No email is sent.", null, "reserve"],
  [/download|install|app store|release date|available yet/, "There’s no download link or release date on the site yet. You can try a full session in the simulator now."],
  [/android|ipad|ios|devices|compatib|system requirements|operating system|(?:support|work on|run on).*iphone/, "The app runs on iPhone and iPad with iOS or iPadOS 26.5 or later. The web timer also works in a desktop or mobile browser."],
  [/free|price|pricing|cost|subscription|how much is/, "The web demo is free to use. Pricing for the app hasn’t been announced."],
  [/account|log in|sign in|register|offline/, "You don’t need an account. Once this page has loaded, the timer and local session history work offline."],
  [/sync|storage|stored|export|backup|back up|another tab|another device|refresh|reload|lose my|saved|data gone/,
    "This tab keeps your tasks, timer and completed sessions through a refresh if browser storage is enabled. The app keeps its own records.",
    "The app saves completed sessions, tasks and settings on your device. Restarting the app resets the active timer."],
  [/dark|light mode|appearance|background|animation|motion/, "Open the top menu. Dark mode switches the theme, and Motion pauses or resumes the background. It follows your system preference by default."],
  [/color|colour|palette|accent/, "Open Explore timer states below the app screens, then choose Coral, Leaf or Lake under Accent color."],
  [/island|live activit|lock screen/, "Turn on Live Activity in Settings, then start a session. The simulated Dynamic Island shows your remaining time.",
    "The Dynamic Island on the website is a preview. Check the timer inside the app for the time remaining."],
  [/alert|notification|sound|vibrat|remind/, "Turn on End alert in Settings. The completion panel appears when time runs out. Vibration depends on browser support.",
    "Open Settings → Notifications to switch sound and vibration on or off. They apply when a focus session ends."],
  [/1 ?\/ ?1|progress.*(?:stuck|not|won t)|task.*(?:full|stuck)/, "1/1 means you’ve met the task’s goal. Finish another session and its time still appears in Stats, even though the task stays at 1/1."],
  [/preview|trends|sample|why.*(?:stats|count|record)|stats.*(?:empty|wrong|missing|match)|not (?:counted|recorded)/,
    "Open Stats inside the simulator for your own sessions. Focus trends uses sample data. Previews, breaks and skipped sessions don’t count."],
  [/(?:switch|change|swap).*task|which task.*(?:get|count)/, "The task selected when time runs out gets the whole session. To keep it on the original task, wait until the timer ends before switching."],
  [/without (?:a )?task|need (?:a )?task|no task/, "You can start without a task. A completed session still adds to Stats.",
    "Pick Free focus in Timer and tap Start. The session counts toward your stats."],
  [/(?:delete|remove|undo|restore).*task|task.*(?:delete|remove)|^undo$/, "In Tasks, tap Delete next to the task. Tap Undo to bring back the last one you removed. Past sessions stay in Stats.",
    "Tap the circle next to a task to mark it complete. Tap it again under Completed to bring it back."],
  [/(?:task|name).*(?:long|limit|character|blank)|rename|edit|category|categories|estimate/,
    "Web task names can be up to 18 characters. Each new task has a one-session goal. Use the app to edit names, categories or goals.",
    "Tap the menu beside a task to edit its name, category or goal. Choose 1–20 sessions. New tasks default to 4."],
  [/\b(?:task|tasks|to do|todo)\b/, "Open Tasks and tap +. Enter a name, tap Add, then select your new task. Go back to Focus to start.",
    "Open Tasks, tap + and save a name and an estimated number of sessions. Select the task in Timer before you start."],
  [/break.*(?:stop|pause|skip|end)|(?:stop|pause|skip|end).*break/, "Tap End break to return to the timer. Only focus sessions can be paused here.",
    "You can pause a break and tap play to resume. Tap the square stop button to end it early."],
  [/pause|interrupted|interrupt|resume/, "Tap Pause to hold your place. Tap Resume to continue from the same second.", "Tap pause in Timer, then the play button to resume. Breaks can also be paused."],
  [/skip|reset|stop|cancel|restart/, "Tap Skip, then Skip session to reset without adding a record. Choose Keep focusing if you changed your mind.",
    "Tap the square stop button to reset the timer. A stopped session won’t count. Use pause to keep your place."],
  [/auto.*(?:next|start|break)|next (?:session|round)|what (?:happens )?(?:next|when)|after.*(?:session|finish)/,
    "When the timer ends, you can take a break, start the next session or view your stats. Tap Focus to return from Stats.",
    "Breaks start automatically by default. In Settings, you can also turn on automatic starts for the next focus session."],
  [/\bbreaks?\b|\brest\b|how long.*(?:session|round)|default|pomodoro (?:method|technique)/, "Pick 5 or 10 minutes. Take a 1-minute break between sessions, then a 5-minute break after the fourth.",
    "The app starts with 25 minutes of focus, a 5-minute short break and a 15-minute long break every four sessions. You can set the long break interval to 2–8 sessions."],
  [/duration|length|change.*(?:time|min)|adjust|custom|set.*(?:timer|time|min)|25 min|5 or 10|how (?:long|many minutes)/, "On the Focus tab, choose 5 or 10 minutes. While the timer is running, Settings changes the next session only.",
    "Open Settings → Timer. Choose 1–60 minutes of focus, 1–30 for short breaks and 5–60 for long breaks."],
  [/\bstats\b|statistics|history|streak|chart|records?|progress|track|week/, "Tap Stats in the simulator. Pick Week, Month or Year to see sessions and focus time. The bars show sessions, and the week starts on Monday.",
    "Open Stats for total minutes, sessions, streak and categories. The chart shows the last seven days in minutes."],
  [/^how (?:can|do) i use|how to use|start|begin|try (?:it|this)|use the timer|timer|new here|get going|how do i focus/,
    "Choose 5 or 10 minutes in the simulator and tap Start focus. Try reading two pages for your first session.",
    "Open Timer and tap Start. If you want to track a particular task, select it before you begin."],
];

function guideReply(guide, platform) {
  const [, web, app, action] = guide;
  return { guide, platform, answer: platform === "app" && app ? app : web, action };
}

export function getEnglishReply(question, previous = null, state = null) {
  const q = question.normalize("NFKC").toLowerCase().replace(/[^a-z0-9./]+/g, " ").replace(/\.(?!\d)/g, "").trim()
    .replace(/^(?:hey |hi |please |can you |could you )/, "")
    .replace(/\bfive\b/g, "5").replace(/\bten\b/g, "10").replace(/\bthree\b/g, "3").replace(/\bfour\b/g, "4");
  const fallback = { unmatched: true, answer: "I can help with FocusPom. Try asking how to start a session, add a task or check your focus time." };
  if (!q || question.length > 500) return fallback;
  const switching = /^(?:what about |how about |and )?(?:on |in )?(?:my |the )?(?:web|website|browser|simulator|app|mobile app|phone|iphone|ios)(?: version)?$/.test(q);
  const explicit = /\b(?:web|website|browser|simulator)\b/.test(q) ? "web" : /\b(?:app|phone|iphone|ios|mobile)\b/.test(q) ? "app" : null;
  const platform = explicit ?? "web";
  if (/how many (?:users|browsers)|how many people (?:are (?:focusing|online|using)|use|used|have used)|active users|user count|live count/.test(q)) {
    if (platform === "app" || /registered|downloads|total users/.test(q)) {
      return { answer: "I don’t have an app user count. The number at the top covers web timers in the last minute." };
    }
    const count = state?.webCount;
    const result = Number.isInteger(count) ? `${count} ${count === 1 ? "browser" : "browsers"} ran a focus timer in the last minute.` : "I don’t have a fresh count. Try the top of the page.";
    return { answer: result + " Each browser counts once. Breaks, previews and app sessions are excluded." };
  }
  if (/what (?:tasks|use cases) (?:can i (?:choose|pick)|are there|do you support)/.test(q)) {
    return { answer: "Use cases has plans for reading, writing, exam prep, coding, meetings and design. Try Meetings to prepare an agenda in five minutes." };
  }
  if (switching && previous?.personal) return personal(previous.personal, previous.range, platform, state);
  if (switching && previous?.guide) return { ...guideReply(previous.guide, platform), action: undefined };
  if (switching && previous?.plan != null) return plan(previous.plan, previous.minutes, platform);

  const period = Object.keys(periods).find(key => q.includes(periods[key]));
  const followStats = previous?.personal === "stats" && /^(?:(?:what|how) about |and )?(today|yesterday|this (?:week|month|year))$/.test(q);
  if (followStats || (!/how (?:do|can) i (?:check|see|view)|why/.test(q) && (/how (?:many|long|much).*(?:sessions?|rounds?|pomodoros?|focused|did i focus|have i focused|time.*(?:spent|focus))/.test(q) && /today|week|month|year|yesterday|\bi\b/.test(q) ||
      /(?:my|today|yesterday|this week|this month|this year).*(?:stats|progress|records|history|focus time)|(?:stats|focus time|sessions|rounds).*(?:today|yesterday|this week|this month|this year)/.test(q)))) {
    return personal("stats", period ?? "today", explicit ?? (followStats ? previous.platform : "web"), state);
  }
  if (/time (?:is )?(?:left|remaining)|remaining time|how (?:long|much).*left|when (?:does|will).*(?:end|finish)|which (?:round|session)|current (?:session|round|progress|status)|am i (?:focusing|paused)|how much longer/.test(q))
    return personal("status", "today", platform, state);
  if (/what am i (?:working|focusing|doing)|(?:what|which) task (?:am |did |have |is )|(?:current|active|selected) task|my task$/.test(q))
    return personal("task", "today", platform, state);

  const cycle = cycleReply(q, previous, explicit, platform, switching);
  if (cycle) return cycle;
  if (/mid session|midway|while.*(?:running|paused)|(?:change|adjust).*(?:during|while|halfway|midway|this session)|next session length/.test(q)) {
    const web = state?.total && !state.sample && ["running","paused"].includes(state.mode) ?
      "This session will count as " + state.total / 60 + " minutes. The next one is set to " + state.minutes + " minutes." :
      "Changing the duration here only affects the next session. This one keeps its original length.";
    return guideReply([null, web, "The app keeps the countdown running but logs the duration set at the end. Wait until this session ends to change it."], platform);
  }
  const budget = q.match(/\b(5|10)\s*min(?:ute)?s?\b/);
  const activity = activities.findIndex(([pattern]) => pattern.test(q));
  const follow = previous?.plan != null && /^(?:(?:how|what) about |and |try |instead )?(?:5|10)\s*min(?:ute)?s?(?: instead)?$/.test(q);
  if (follow || (activity >= 0 && !/settings?|timer|duration|stats|trial|tasks?/.test(q)) ||
      (budget && /^(?:how (?:can|should) i (?:use|spend)|what can i do (?:in|with)|plan|i (?:only )?have|give me|only)? ?(?:a )?(5|10) ?min(?:ute)?s?(?: plan| session)?$/.test(q))) {
    return plan(activity >= 0 ? activity : follow ? previous.plan : 0, budget ? +budget[1] : activity <= 0 || activity === 4 ? 5 : 10,
      explicit ?? (follow ? previous.platform : "web"));
  }
  if (/^(?:what next|then what|next|example|tell me more|give me an example)$/.test(q) && previous) {
    return { ...previous, answer: previous.next ?? "For example, select Reading under Use cases, tap Use this task, then Start focus. After five minutes, check Stats.", action: undefined };
  }
  const guide = guides.find(([match]) => match.test(q));
  return guide ? guideReply(guide, platform) : fallback;
}
