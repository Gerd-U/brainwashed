import type { Deck } from '../deck';

export const socialMediaDeck: Deck = {
  id: 'social-media',
  title: 'Social Media Brainwash',
  rounds: [
    {
      title: 'Welcome to the Feed',
      pairs: [
        { term: 'Influencer', definition: 'Someone paid to promote products online' },
        { term: 'Notification', definition: 'A ping that pulls you back to the app' },
        { term: 'Infinite scroll', definition: 'A feed that never ends' },
        { term: 'Go viral', definition: 'To spread very fast online' },
        { term: 'FOMO', definition: 'Fear of missing out' },
        { term: 'Screen time', definition: 'Hours you spend looking at a screen' },
      ],
    },
    {
      title: 'The Algorithm',
      pairs: [
        { term: 'Algorithm', definition: 'It decides what you see next' },
        { term: 'Echo chamber', definition: 'You only hear opinions like yours' },
        { term: 'Filter bubble', definition: 'The app hides ideas different from yours' },
        { term: 'Clickbait', definition: 'A title made to trick you into clicking' },
        { term: 'Targeted ads', definition: 'Ads chosen using your personal data' },
        { term: 'Personal data', definition: 'What apps collect about you' },
      ],
    },
    {
      title: 'Fake News',
      pairs: [
        { term: 'Fake news', definition: 'False information that looks real' },
        { term: 'Fact-check it!', definition: 'Find out if it is really true' },
        { term: 'Fall for it', definition: 'To believe a lie or a trick' },
        { term: 'Brainwash', definition: 'To make someone believe something without thinking' },
        { term: 'Deepfake', definition: 'A fake video made with AI' },
        { term: 'Reliable source', definition: 'A place you can trust for information' },
      ],
    },
    {
      title: 'Hooked',
      pairs: [
        { term: 'Doomscrolling', definition: 'Reading bad news for hours' },
        { term: 'Hooked on your phone', definition: "You can't stop using it" },
        { term: 'Dopamine', definition: 'The brain chemical that makes likes feel good' },
        { term: 'Peer pressure', definition: 'Doing something because your friends do it' },
        {
          term: 'How much time do you spend on social media?',
          definition: 'About three hours a day',
        },
        {
          term: 'Why are apps so addictive?',
          definition: 'They are designed to keep us scrolling',
        },
      ],
    },
    {
      title: 'Log Off',
      pairs: [
        { term: 'Digital detox', definition: 'Taking a break from your devices' },
        { term: 'Log off', definition: 'To stop using an app or website' },
        { term: 'Set limits', definition: 'Decide how much time you will use something' },
        { term: 'Unfollow', definition: "Stop seeing someone's posts" },
        {
          term: 'Do you believe everything you see online?',
          definition: 'No, I always check the source',
        },
        {
          term: 'What would you do without your phone for a week?',
          definition: 'I would read more and talk to people',
        },
      ],
    },
  ],
  questions: [
    {
      prompt: 'Why do apps send you so many notifications?',
      options: [
        'To keep you informed',
        'To bring you back to the app',
        'Because the law says so',
        'To save battery',
      ],
      correctIndex: 1,
      followUp: 'How many notifications did you get today?',
    },
    {
      prompt: 'What does an echo chamber do to your opinions?',
      options: [
        'It shows you all sides',
        'It makes them stronger because everyone agrees with you',
        'It deletes them',
        'Nothing',
      ],
      correctIndex: 1,
      followUp: 'Do you follow people who think differently from you?',
    },
    {
      prompt: 'You see a shocking post with no source. What should you do first?',
      options: [
        'Share it fast',
        'Leave a comment',
        'Check if a reliable source reports it',
        'Like it',
      ],
      correctIndex: 2,
      followUp: 'Have you ever fallen for fake news?',
    },
    {
      prompt: 'Which one is a healthy habit?',
      options: [
        'Checking your phone as soon as you wake up',
        'Turning off notifications at night',
        'Scrolling in bed before sleeping',
        'Keeping your phone on the table while you eat',
      ],
      correctIndex: 1,
      followUp: 'What is one habit you want to change?',
    },
  ],
};
