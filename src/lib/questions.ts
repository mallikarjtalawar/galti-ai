/** Speaking topics, grouped so you can pick what you feel like talking about. */
export const TOPIC_GROUPS = [
  {
    name: "Work",
    topics: [
      "Give your daily standup update: what you did yesterday, what you'll do today, any blockers.",
      "Explain what you are working on right now to a new teammate.",
      "Your task will be late by two days. Explain why to your manager.",
      "Describe a bug you fixed recently and how you found it.",
      "A client asks why the feature isn't ready. Reply politely.",
      "Ask your manager for leave next Friday, and explain why.",
      "Disagree politely with a teammate's idea in a meeting.",
      "Give feedback to a junior developer about their code, kindly.",
      "Convince your team to try a new tool you like.",
      "Thank a colleague who helped you this week.",
      "Explain a technical concept you know well in simple words.",
    ],
  },
  {
    name: "Interview",
    topics: [
      "Tell me about yourself.",
      "Why did you choose your career?",
      "What are your strengths, and one weakness?",
      "Describe a difficult situation at work and how you handled it.",
      "Where do you see yourself in three years?",
      "Why do you want to leave your current job?",
      "Explain your current project to someone who isn't from tech.",
    ],
  },
  {
    name: "Daily life",
    topics: [
      "Describe your morning routine.",
      "What did you do last weekend?",
      "Describe your hometown to someone who has never been to India.",
      "Explain how to make your favourite dish, step by step.",
      "Order food at a restaurant and ask for changes to a dish.",
      "Talk about a habit you want to build and how you'll do it.",
      "What is one thing you learned this month?",
    ],
  },
  {
    name: "Fun",
    topics: [
      "Describe your favourite movie without telling the ending.",
      "Explain the rules of cricket to someone who has never watched it.",
      "Describe a trip you enjoyed.",
      "What would you do if you had one free month?",
      "Talk about the last book, show or podcast you liked and why.",
      "If you could have dinner with anyone, who would it be and why?",
    ],
  },
] as const;

export const ALL_TOPICS: string[] = TOPIC_GROUPS.flatMap((g) => g.topics);

/** Same suggestion all day, a new one tomorrow. */
export function topicOfTheDay(date = new Date()): string {
  const days = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / (24 * 60 * 60 * 1000));
  return ALL_TOPICS[days % ALL_TOPICS.length];
}
