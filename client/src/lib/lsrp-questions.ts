// LSRP Questions from the PHP file
export const lsrpQuestions = [
  // Primary Psychopathy (PP)
  { id: "q1PP", text: "Success is based on survival of the fittest; I am not concerned about the losers.", reverse: false },
  { id: "q2PP", text: "For me, what's right is whatever I can get away with.", reverse: false },
  { id: "q3PP", text: "In today's world, I feel justified in doing anything I can get away with to succeed.", reverse: false },
  { id: "q4PP", text: "My main purpose in life is getting as many goodies as I can.", reverse: false },
  { id: "q5PP", text: "Making a lot of money is my most important goal.", reverse: false },
  { id: "q6PP", text: "I let others worry about higher values; my main concern is with the bottom line.", reverse: false },
  { id: "q7PP", text: "People who are stupid enough to get ripped off usually deserve it.", reverse: false },
  { id: "q8PP", text: "Looking out for myself is my top priority.", reverse: false },
  { id: "q9PP", text: "I tell other people what they want to hear so that they will do what I want them to do.", reverse: false },
  { id: "q10RPP", text: "I would be upset if my success came at someone else's expense.", reverse: true },
  { id: "q11PP", text: "I often admire a really clever scam.", reverse: false },
  { id: "q12RPP", text: "I make a point of trying not to hurt others in pursuit of my goals.", reverse: true },
  { id: "q13PP", text: "I enjoy manipulating other people's feelings.", reverse: false },
  { id: "q14RPP", text: "I feel bad if my words or actions cause someone else to feel emotional pain.", reverse: true },
  { id: "q15RPP", text: "Even if I were trying very hard to sell something, I wouldn't lie about it.", reverse: true },
  { id: "q16RPP", text: "Cheating is not justified because it is unfair to others.", reverse: true },
  // Secondary Psychopathy (SP)
  { id: "q17SP", text: "I find myself in the same kinds of trouble, time after time.", reverse: false },
  { id: "q18SP", text: "I am often bored.", reverse: false },
  { id: "q19RSP", text: "I find that I am able to pursue one goal for a long time.", reverse: true },
  { id: "q20SP", text: "I don't plan anything very far in advance.", reverse: false },
  { id: "q21SP", text: "I quickly lose interest in tasks I start.", reverse: false },
  { id: "q22SP", text: "Most of my problems are due to the fact that other people just don't understand me.", reverse: false },
  { id: "q23RSP", text: "Before I do anything, I carefully consider the possible consequences.", reverse: true },
  { id: "q24SP", text: "I have been in a lot of shouting matches with other people.", reverse: false },
  { id: "q25SP", text: "When I get frustrated, I often 'let off steam' by blowing my top.", reverse: false },
  { id: "q26SP", text: "Love is overrated.", reverse: false },
];

// Survey pages (matching original structure)
export const surveyPages = [
  ["q1PP", "q2PP", "q3PP"],
  ["q4PP", "q5PP", "q6PP"],
  ["q7PP", "q8PP", "q9PP"],
  ["q10RPP", "q11PP", "q12RPP"],
  ["q13PP", "q14RPP", "q15RPP"],
  ["q16RPP", "q17SP", "q18SP"],
  ["q19RSP", "q20SP", "q21SP"],
  ["q22SP", "q23RSP", "q24SP"],
  ["q25SP", "q26SP"],
];
