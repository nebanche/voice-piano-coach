export const lessons = [
  {
    symbols: ["Cmaj7", "Am7", "Fmaj7", "G6"],
    id: "beautiful",
    title: "Something Beautiful",
    vibe: "Warm Cinematic",
    steps: [
      [60, 64, 67, 71],
      [60, 64, 67, 69],
      [60, 64, 65, 69],
      [59, 62, 64, 67],
    ],
    tips: [
      "Start with your thumb on middle C.",
      "Keep C, E and G. Move B down to A.",
      "Keep C, E and A. Slide G down to F.",
      "Keep E. Move C, F and A down to B, D and G.",
    ],
  },
  {
    symbols: ["C", "Am", "F", "G"],
    id: "pop",
    title: "Classic Pop",
    vibe: "Warm & Uplifting",
    steps: [
      [60, 64, 67],
      [60, 64, 69],
      [60, 65, 69],
      [59, 62, 67],
    ],
    tips: [
      "Start with your thumb on middle C.",
      "Shift your G up to A.",
      "Keep C and A. Move E up to F.",
      "Move C down to B, F to D and A to G.",
    ],
  },
  {
    symbols: ["Dm7", "G7", "Cmaj7", "Am7"],
    id: "lofi",
    title: "Late-Night Lo-Fi",
    vibe: "Gentle Jazz",
    steps: [
      [62, 65, 69, 72],
      [62, 65, 67, 71],
      [60, 64, 67, 71],
      [60, 64, 67, 69],
    ],
    tips: [
      "Place your thumb above middle C on D.",
      "Hold D and F. Lower A to G and C to B.",
      "Keep G and B. Drop D to C and F to E.",
      "Keep the lower three notes. Lower B to A.",
    ],
  },
  {
    symbols: ["Am", "F", "C", "G"],
    id: "autumn",
    title: "Autumn Melancholy",
    vibe: "Expressive Ballad",
    steps: [
      [57, 60, 64],
      [57, 60, 65],
      [55, 60, 64],
      [55, 59, 62],
    ],
    tips: [
      "Start on the A below middle C.",
      "Hold A and C. Lift E up to F.",
      "Keep C. Lower A to G and F to E.",
      "Keep G. Lower C to B and E to D.",
    ],
  },
].map((lesson) => ({
  ...lesson,
  fingers: lesson.steps.map((step) =>
    step.length === 3 ? [1, 3, 5] : [1, 2, 3, 5],
  ),
}));
