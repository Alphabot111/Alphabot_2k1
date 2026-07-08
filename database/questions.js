// Central definition of the questionnaire shown to the non-admin user.
// Each question has a unique key, the section it belongs to, and its text.
// The final question is a multiple-choice ("options") question.

const QUESTIONS = [
  // About You
  { key: 'about_name', section: 'About You', text: 'What should I call you?', type: 'text' },
  { key: 'about_color', section: 'About You', text: "What's your favorite color?", type: 'text' },
  { key: 'about_food', section: 'About You', text: "What's your favorite food?", type: 'text' },
  { key: 'about_drink', section: 'About You', text: "What's your favorite drink?", type: 'text' },
  { key: 'about_movie', section: 'About You', text: "What's your favorite movie?", type: 'text' },
  { key: 'about_song', section: 'About You', text: "What's your favorite song?", type: 'text' },
  { key: 'about_vacation', section: 'About You', text: "What's your dream vacation?", type: 'text' },
  { key: 'about_smile', section: 'About You', text: 'What\'s something that always makes you smile?', type: 'text' },

  // Things You Like
  { key: 'like_freetime', section: 'Things You Like', text: "What's your favorite way to spend your free time?", type: 'text' },
  { key: 'like_dayBetter', section: 'Things You Like', text: "What's something that instantly makes your day better?", type: 'text' },
  { key: 'like_surprises', section: 'Things You Like', text: 'What kind of surprises make you happy?', type: 'text' },
  { key: 'like_appreciate', section: 'Things You Like', text: "What's something you always appreciate?", type: 'text' },

  // Things You Don't Like
  { key: 'dislike_annoys', section: "Things You Don't Like", text: "What's something that annoys you?", type: 'text' },
  { key: 'dislike_habit', section: "Things You Don't Like", text: "What's a habit you dislike?", type: 'text' },
  { key: 'dislike_turnoff', section: "Things You Don't Like", text: "What's your biggest turn-off?", type: 'text' },
  { key: 'dislike_tolerate', section: "Things You Don't Like", text: "What's something you never tolerate?", type: 'text' },

  // About Guys
  { key: 'guys_qualities', section: 'About Guys', text: 'What qualities do you admire most in a guy?', type: 'text' },
  { key: 'guys_personality', section: 'About Guys', text: 'What personality attracts you?', type: 'text' },
  { key: 'guys_trust', section: 'About Guys', text: 'What makes you trust someone?', type: 'text' },
  { key: 'guys_appreciated', section: 'About Guys', text: 'What makes you feel appreciated?', type: 'text' },
  { key: 'guys_firstdate', section: 'About Guys', text: "What's your ideal first date?", type: 'text' },
  { key: 'guys_communication', section: 'About Guys', text: 'What kind of communication do you like?', type: 'text' },
  { key: 'guys_never', section: 'About Guys', text: "What's something a guy should never do?", type: 'text' },
  { key: 'guys_attractive', section: 'About Guys', text: "What's something that makes a guy attractive to you?", type: 'text' },

  // About Me
  { key: 'me_firstImpression', section: 'About Me', text: 'What was your first impression of me?', type: 'text' },
  { key: 'me_opinionChanged', section: 'About Me', text: 'Has your opinion of me changed?', type: 'text' },
  { key: 'me_like', section: 'About Me', text: 'What do you like about me?', type: 'text' },
  { key: 'me_laugh', section: 'About Me', text: 'Do I make you laugh?', type: 'text' },
  { key: 'me_wantToKnow', section: 'About Me', text: "What's something you'd like to know about me?", type: 'text' },
  { key: 'me_spendDay', section: 'About Me', text: 'Would you enjoy spending a day together?', type: 'text' },

  // One Honest Question
  {
    key: 'honest_relationship',
    section: 'One Honest Question',
    text: 'How do you currently see our relationship?',
    type: 'options',
    options: [
      { value: 'friends', label: "😊 We're good friends" },
      { value: 'open', label: "🌱 I'm open to getting to know you better" },
      { value: 'something_more', label: '❤️ I think there could be something more' },
      { value: 'not_sure', label: "🤍 I'm not sure yet" },
      { value: 'stay_friends', label: "🙏 I'd rather stay friends" },
    ],
  },
];

const SECTIONS = [...new Set(QUESTIONS.map((q) => q.section))];

function getQuestionByKey(key) {
  return QUESTIONS.find((q) => q.key === key);
}

module.exports = { QUESTIONS, SECTIONS, getQuestionByKey };
