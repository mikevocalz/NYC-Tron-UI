// Compose moves the modal window independently of the RN content root.
// Locate its centered Material drag handle in the actual emulator capture.
export function handleY({ width, height, data }) {
  const center = Math.floor(width / 2);
  const pixel = (x, y) => (y * width + x) * 4;
  const matches = [];
  for (let y = Math.floor(height * .04); y < height * .75; y++) {
    const bg = pixel(center - Math.round(width * .09), y);
    const contrast = x => Math.max(...[0,1,2].map(c => Math.abs(data[pixel(x,y)+c] - data[bg+c])));
    let valid = true;
    for (let dx = -Math.round(width * .09); dx <= width * .09; dx++) {
      const distance = Math.abs(dx) / width;
      if ((distance <= .038 && contrast(center + dx) < 55) ||
          (distance >= .06 && contrast(center + dx) > 12)) {
        valid = false;
        break;
      }
    }
    if (valid) matches.push(y);
  }
  if (matches.length < 2 || matches.at(-1) - matches[0] > width * .025) {
    throw new Error('Missing or ambiguous Android sheet drag handle');
  }
  return matches[0];
}

export function verifySheetPositions(images) {
  if (images.length !== 4 || images.some(i => i.width !== images[0].width || i.height !== images[0].height)) {
    throw new Error('Expected four sheet captures at the same resolution');
  }
  const [half, full, halfAgain, fullAgain] = images.map(handleY);
  if (half - full < 40 || halfAgain - fullAgain < 40 ||
      Math.abs(half - halfAgain) > 12 || Math.abs(full - fullAgain) > 12) {
    throw new Error('Invalid Android sheet positions: ' + [half, full, halfAgain, fullAgain]);
  }
  return { half, full, halfAgain, fullAgain };
}
