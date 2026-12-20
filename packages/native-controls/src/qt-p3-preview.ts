// Display P3 and sRGB use the same transfer curve and D65 white point.
// Decode before applying the primary matrix. Clip only at the output gamut.
function linear(value: number) {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function byte(value: number) {
  const x = Math.max(0, Math.min(1, value));
  return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
}

/** HSV in Display P3 primaries to an 8-bit preview for an sRGB-only host. */
export function previewP3(degrees: number, saturation: number, value: number) {
  const channel = (offset: number) => {
    const k = (degrees / 60 + offset) % 6;
    return linear(value * (1 - saturation * Math.max(0, Math.min(k, 4 - k, 1))));
  };
  const r = channel(5), g = channel(3), b = channel(1);
  // inverse(sRGB -> XYZ) * (Display P3 -> XYZ), derived from the primaries
  // in CSS Color 4. No chromatic adaptation is needed between D65 spaces.
  const red = byte(1.224940176281 * r - 0.224940176281 * g);
  const green = byte(-0.042056954710 * r + 1.042056954710 * g);
  const blue = byte(-0.019637554590 * r - 0.078636045551 * g + 1.098273600141 * b);
  return `rgb(${red},${green},${blue})`;
}
