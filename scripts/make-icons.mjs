// Regenerates the PWA icons. sharp ships with Next.
import sharp from "sharp";

const svg = (pad, radius) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
<rect width="512" height="512" rx="${radius}" fill="#09090b"/>
<g transform="translate(256 256) scale(${pad})" fill="none" stroke-linecap="round" stroke-width="44">
<circle r="170" stroke="#34d399" stroke-dasharray="850 1068" transform="rotate(-90)"/>
<circle r="112" stroke="#fb923c" stroke-dasharray="470 704" transform="rotate(-90)"/>
<circle r="54" stroke="#22d3ee" stroke-dasharray="250 339" transform="rotate(-90)"/>
</g></svg>`;

for (const [name, size, pad, radius] of [
  ["icon-192", 192, 1, 112],
  ["icon-512", 512, 1, 112],
  ["maskable-512", 512, 0.8, 0],
  ["apple-touch-icon", 180, 0.92, 0],
]) {
  await sharp(Buffer.from(svg(pad, radius))).resize(size, size).png().toFile(`public/icons/${name}.png`);
}
