// What each result says, and its drill.
//
// TO FILL IN: paste each drill's video link into `reelUrl`. A YouTube Shorts link is best: it
// plays in the page with one tap and the play is counted. An Instagram reel or post link also
// embeds, but its plays can't be counted. An .mp4 link works too. While a `reelUrl` is empty
// the page shows the written drill on its own, so nothing looks broken.
//
// DRAFT COPY: the explanations, drills and plans below are first drafts. Josh and Christine
// should read them and change anything they'd say differently.
import type { Fault, Level } from './rules';

export type FaultContent = {
  // Short name: email subject, Ledge, Resend.
  name: string;
  // The headline on the result page.
  title: string;
  // Why it happens (one short paragraph each).
  why: string[];
  drill: {
    name: string;
    reelUrl: string;
    steps: string[];
  };
};

export const FAULTS: Record<Fault, FaultContent> = {
  slice: {
    name: 'Slice',
    title: 'A slice: the clubface is open',
    why: [
      'At impact your clubface points to the right of the direction the club is swinging (for a right-hander), so the ball starts fairly straight, then curves away and loses distance.',
      'Most golfers react by aiming further left. That makes the club cut across the ball even more, and the slice gets bigger.',
    ],
    drill: {
      name: 'Grip check and the swing-path gate',
      reelUrl: '',
      steps: [
        'Check your grip first: looking down, you should see two to three knuckles on your lead hand.',
        'Put a headcover on the ground just outside the ball and a grip-length behind it.',
        'Hit half-swing 7-irons without touching the headcover. To miss it, the club has to come from the inside.',
        'Aim for a shot that starts a little right of the target. Ten balls, then take the headcover away and repeat the feel.',
      ],
    },
  },
  hook: {
    name: 'Hook',
    title: 'A hook: the clubface is closing too fast',
    why: [
      'At impact your clubface is closed to the direction the club is swinging, so the ball dives left (for a right-hander) and runs into trouble.',
      'It usually comes from a grip turned too far over, or from the club swinging too much from the inside so the hands have to flip it shut.',
    ],
    drill: {
      name: 'Grip check and the inside gate',
      reelUrl: '',
      steps: [
        'Check your grip: if you can see all four knuckles on your lead hand, turn it back until you see two or three.',
        'Put a headcover on the ground a grip-length behind the ball and just inside it, on the side nearer your feet.',
        'Hit half-swing 7-irons without touching the headcover. To miss it, the club can\'t come too far from the inside.',
        'Keep your chest turning through the shot. Ten balls, then take the headcover away and repeat the feel.',
      ],
    },
  },
  top: {
    name: 'Topping it',
    title: "Topping it: you're coming up out of the shot",
    why: [
      'A topped shot means the bottom of the swing is too high: the club reaches the ball on the way up and catches its top half.',
      'The usual causes are straightening up before impact and trying to lift the ball into the air. The loft on the club does the lifting; your job is to stay in your posture and swing down to the ball.',
    ],
    drill: {
      name: 'Brush the grass',
      reelUrl: '',
      steps: [
        'Push a tee into the ground until only the top shows. No ball yet.',
        'Make half swings with a 9-iron and clip the tee out of the ground, brushing the grass.',
        'Keep your chest pointing down at the tee until the club has passed it.',
        'Once you clip it five times in a row, put a ball just behind the tee and do the same thing.',
      ],
    },
  },
  fat: {
    name: 'Hitting it fat',
    title: 'Hitting it fat: the club reaches the ground too early',
    why: [
      'A fat shot means the club reaches the bottom of its swing behind the ball, so it hits the ground first and loses its speed.',
      'This almost always comes from weight staying on the back foot through impact.',
    ],
    drill: {
      name: 'Towel behind the ball',
      reelUrl: '',
      steps: [
        'Fold a towel and lay it flat on the ground a hand-width behind the ball.',
        'Hit half-swing 8-irons. The club has to miss the towel and reach the ball first.',
        'Feel most of your pressure in your lead foot as the club comes down.',
        'When you miss the towel five times in a row, move it a little closer to the ball.',
      ],
    },
  },
  short_game: {
    name: 'Short game',
    title: 'Your short game: distance control around the green',
    why: [
      'Most shots lost near the green come from distance, not direction: the chip that finishes 20 feet away, the first putt that leaves a tricky second.',
      'Distance control is a skill of its own, and most golfers only practise line.',
    ],
    drill: {
      name: 'The landing-spot ladder',
      reelUrl: '',
      steps: [
        'Lay three towels on the practice green at three, six and nine steps from where you stand.',
        'Chip one ball to land on the first towel, then the second, then the third. Miss one and you start again.',
        'Watch how far each ball rolls after it lands. That roll is what you are learning.',
        'For putting, do the same with tees at 10, 20 and 30 feet: each ball should stop within a putter-length past its tee.',
      ],
    },
  },
  fundamentals: {
    name: 'Fundamentals',
    title: 'Your fundamentals: grip, stance and posture',
    why: [
      "When you're new to the game, or when your miss is different every time, the cause is nearly always in place before the swing starts: how you hold the club, how you stand and how you bend to the ball.",
      'If those three change from one shot to the next, the same swing gives a different result each time. Getting them the same every time is the quickest way to more solid shots.',
    ],
    drill: {
      name: 'The setup check',
      reelUrl: '',
      steps: [
        'Grip: hold the club in the fingers of your lead hand so that, looking down, you see two to three knuckles. Your trail hand covers your lead thumb.',
        'Stance: feet shoulder-width apart for a 7-iron, ball in the middle, weight even.',
        'Posture: bend forward from your hips, soften your knees and let your arms hang straight down.',
        'Set up from scratch ten times without hitting a ball. Then hit ten balls, stepping away and setting up again before each one.',
      ],
    },
  },
};

// "A plan for your level": picked from the typical score.
export const LEVEL_PLANS: Record<Level, { name: string; steps: string[] }> = {
  building: {
    name: 'Building solid contact',
    steps: [
      'Make the drill above the first ten minutes of every practice.',
      'Stick to half swings with a short iron until solid contact feels normal, then lengthen the swing.',
      'Finish each session with ten minutes of chipping and putting.',
    ],
  },
  improving: {
    name: 'Turning good days into normal days',
    steps: [
      'Start every range session with the drill above, before you hit anything else.',
      'Split the rest of your practice in half: full swings, then shots inside 50 yards.',
      'On the course, count two things each round: tee shots you could play from, and three-putts.',
    ],
  },
  scoring: {
    name: 'Finding the last few shots',
    steps: [
      'Use the drill above as a check at the start of each session.',
      'Practise the way you play: one ball, a new target every shot, full routine.',
      'Track where your dropped shots come from over five rounds, and spend most of your practice there.',
    ],
  },
};

// One line that fits how often they said they practise.
export const PRACTICE_NOTES: Record<string, string> = {
  rarely: "You said you rarely practise. Even 20 focused minutes on this one drill before a round will do more than a large bucket hit without a plan.",
  monthly: 'You practise once or twice a month, so make each session count: the drill first, then everything else.',
  weekly: 'A session a week is enough to change a habit, as long as the drill comes first every time.',
  often: 'You practise often, so the risk is doing too many different things. Stay with this one drill for two weeks before adding another.',
};
