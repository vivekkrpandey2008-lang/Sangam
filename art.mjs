import { writeFileSync } from "node:fs";
let seed = 431;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
[
  "ffb16d ffe5a1 e98748 b05431 632d28 361a20",
  "68bfc3 fbe9ac 639ea0 367881 164751 092d37",
  "433795 f2a6d8 8869c3 514499 2b2764 151639",
  "ed817a ffd79c dc6554 b5384b 72233c 36172b",
  "37367e f6a4bd 836fa9 4f467e 30295c 161530",
].forEach((palette, i) => {
  let p = palette.split(" ").map((x) => "#" + x);
  const path = (d, c) => '<path d="' + d + '" fill="' + c + '"/>';
  let s =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 300"><linearGradient id="sky" x2="0" y2="1"><stop stop-color="' +
    p[0] +
    '"/><stop offset=".68" stop-color="' +
    p[1] +
    '"/></linearGradient><rect width="600" height="300" fill="url(#sky)"/>';
  if (i === 2 || i === 4)
    s += many(
      110,
      () =>
        '<circle cx="' +
        rnd() * 600 +
        '" cy="' +
        rnd() * 136 +
        '" r="' +
        rnd() * 1.7 +
        '" fill="#fff"/>',
    );
  s += '<circle cx="430" cy="93" r="49" fill="#fff6cd"/>';
  if (i === 2) s += '<circle cx="450" cy="77" r="47" fill="#6550a4"/>';
  s += many(4, (j) => {
    let y = 120 + j * 36;
    let d = "M0 300";
    for (let x = 0; x <= 600; x += 5)
      d +=
        "L" +
        x +
        " " +
        (y +
          24 * Math.sin(x / 65 + j * 4) +
          15 * Math.sin(x / 29 + j) +
          rnd() * 6);
    return path(d + "V300", p[j + 2]);
  });
  if (i === 1 || i === 2 || i === 4)
    s += many(130, (k) => {
      let x = rnd() * 600,
        h = ((rnd() * 125 + 10) * Math.abs(x - 410)) / 200,
        y = 215 + 40 * Math.cos(x / 70);
      return (
        '<g transform="translate(' +
        x +
        " " +
        y +
        ") scale(" +
        h / 100 +
        ')">' +
        path(
          "M0 -100L-10 -65H-6L-16 -39H-10L-22 0H22L10 -39H16L6 -65H10Z M-22 -5H22V180H-22Z",
          p[5],
        ) +
        "</g>"
      );
    });
  if (i === 1)
    s +=
      path(
        "M400 180C525 211 239 196 521 300H349C221 196 515 211 400 180",
        "#e1c58e",
      ) +
      path(
        "M400 180C521 211 235 196 507 300H366C223 196 514 211 400 180",
        "#243c44",
      ) +
      '<path d="M400 180C518 211 228 196 433 300" fill="none" stroke="#ffdd93" stroke-width="3" stroke-dasharray="12 10"/>';
  if (!i)
    s +=
      '<ellipse cx="433" cy="247" rx="105" ry="12" fill="#d98651"/><circle cx="509" cy="194" r="30" fill="none" stroke="#512423" stroke-width="13"/>' +
      path("M354 156Q353 245 433 245Q509 245 511 156", "#662925") +
      path("M354 156Q363 237 428 242Q387 223 397 156", "#c4582d") +
      '<ellipse cx="432" cy="156" rx="78" ry="13" fill="#9a421c" stroke="#ffdc99" stroke-width="5"/><path d="M420 134Q392 119 416 91T416 41 M446 128Q427 115 449 92T447 58" fill="none" stroke="#fff6dc" stroke-width="5" opacity=".8"/>';
  if (i === 3)
    s +=
      '<g transform="rotate(-10 436 175)"><rect x="323" y="110" width="230" height="144" rx="17" fill="#421c30" stroke="#f5c390" stroke-width="5"/><rect x="336" y="126" width="204" height="90" rx="8" fill="#ffda99"/><path d="M336 179H540V211H336Z" fill="#e35940"/><rect x="363" y="153" width="149" height="50" rx="25" fill="#421c30"/>' +
      [389, 486]
        .map(
          (x) =>
            '<circle cx="' +
            x +
            '" cy="178" r="17" stroke="#ffe5ab" stroke-width="8" stroke-dasharray="7 2"/>',
        )
        .join("") +
      path("M366 252L381 224H497L511 252", "#863947") +
      "</g>";
  s += many(
    5,
    (k) =>
      '<path transform="translate(' +
      (240 + rnd() * 110) +
      " " +
      (30 + rnd() * 60) +
      ')" d="M0 0Q10 1 12 7Q14 0 23 -3" stroke="' +
      p[5] +
      '" fill="none" stroke-width="2"/>',
  );
  writeFileSync("public/art" + i + ".svg", s + "</svg>");
});
