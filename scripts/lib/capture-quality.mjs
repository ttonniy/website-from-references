// Measure before discarding blank sections. A dark editorial page may still be useful.
export function captureQuality({ bands, droppedBlank = 0 }) {
  const total = bands.length + droppedBlank;
  const flat = droppedBlank + bands.filter(b => b.palette?.[0]?.share > 85).length;
  return { total, flat, usable: total - flat, retry: !total || flat / total > 0.25 };
}

export function chooseCapture(first, second) {
  if (second.img.ownScroll?.mode !== 'steps') return first;
  const a = captureQuality(first.img), b = captureQuality(second.img);
  if (!second.img.bands.length) return first;
  if (!first.img.bands.length || b.usable > a.usable) return second;
  if (b.usable === a.usable && b.flat < a.flat) return second;
  return first;
}
