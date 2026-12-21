// Hand-made pages for the reading tests: words with boxes [x, y, width, height], y growing upward,
// as the app gives them. Synthetic only.
export const word = (text, x, y, width = 40, height = 10) => ({ text, box: [x, y, width, height] });

/** A line of words starting at x, each 6 points wide per letter and 4 points apart. */
export function line(x, y, ...texts) {
  let at = x;
  return texts.map((text) => {
    const made = word(text, at, y, text.length * 6);
    at += text.length * 6 + 4;
    return made;
  });
}

/** A level grid page of a W-2: box 1's and box 3's captions one above the other, far apart, each with an amount under it. */
export function gridPage({ box1 = '1234.56', box3 = '5000.00' } = {}) {
  return [
    ...line(50, 700, '1', 'Wages,', 'tips,', 'other', 'compensation'),
    word(box1, 100, 680, 50),
    ...line(50, 600, '3', 'Social', 'security', 'wages'),
    word(box3, 100, 580, 50),
    ...line(50, 500, 'alpha', 'beta', 'gamma', 'delta'),
  ];
}

/** A page whose captions stand one under the other at one left edge, the amounts far to the right. */
export function listPage({ box1 = '1234.56', box3 = '1234.56' } = {}) {
  return [
    ...line(50, 700, '1', 'Wages,', 'tips,', 'other'),
    word(box1, 400, 700, 50),
    ...line(50, 670, '3', 'Social', 'security', 'wages'),
    word(box3, 400, 670, 50),
    ...line(50, 640, '5', 'Medicare', 'wages', 'and'),
    word('9.00', 400, 640, 30),
  ];
}

/** The page turned by `degrees` about the origin: each box's centre moves, its size stays. */
export function tilted(words, degrees) {
  const radians = (degrees * Math.PI) / 180;
  const [sine, cosine] = [Math.sin(radians), Math.cos(radians)];
  return words.map(({ text, box: [x, y, width, height] }) => {
    const [cx, cy] = [x + width / 2, y + height / 2];
    return { text, box: [cx * cosine - cy * sine - width / 2, cx * sine + cy * cosine - height / 2, width, height] };
  });
}
