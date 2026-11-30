// Original flat illustrations for around.chennai cards. Canvas 1080x1350; art sits below y=640.
(() => {
  const D = "#230A42", N = "#2A0D4F", V = "#3B146B", P = "#7B208F", M = "#C9349B",
        K = "#F36A78", O = "#FF9B55", Y = "#FFB458", L = "#FFD27A";
  const n = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join("");
  const rect = (x, y, w, h, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
  const circle = (x, y, r, fill, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
  const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
  const line = (d, color, width, extra = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
  const sun = (x, y, r = 150) => circle(x, y, r, L, 'opacity=".95"');
  const ground = (y, fill = D) => rect(0, y, 1080, 1350 - y, fill);
  const palm = (x, base, h, color = D) => {
    const t = base - h;
    return line(`M${x} ${base} Q${x - 12} ${base - h * .6} ${x + 6} ${t}`, color, 9) +
      line(`M${x + 6} ${t} q-45-22-78 8 M${x + 6} ${t} q-24-46-66-40 M${x + 6} ${t} q10-48 52-48 M${x + 6} ${t} q44-24 78 6 M${x + 6} ${t} q34 4 48 42`, color, 9);
  };
  // row of buildings with lit windows; list items are [x, width, height]
  const towers = (base, list, fill = D, lit = L) => list.map(([x, w, h]) =>
    rect(x, base - h, w, h, fill) +
    n(Math.floor((h - 24) / 34), r => n(Math.floor((w - 14) / 26), c =>
      (x + r * 7 + c * 3) % 4 === 0 ? rect(x + 12 + c * 26, base - h + 18 + r * 34, 11, 15, lit, 'opacity=".75"') : ""))).join("");
  const reflection = (x, y, w, color, op = .7) =>
    n(4, i => line(`M${x - w / 2 + i * w * .13} ${y + i * 25}h${w - i * w * .26}`, color, 7, `opacity="${op}"`));
  const water = y => rect(0, y, 1080, 1350 - y, "url(#water)");
  const cloud = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}">` +
    circle(0, 0, 52, fill) + circle(62, -28, 68, fill) + circle(138, -4, 56, fill) + rect(-52, -4, 246, 60, fill, 'rx="30"') + "</g>";
  const wheel = (x, y, r) => circle(x, y, r, D) + circle(x, y, r * .42, P);
  const auto = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">` +
    path("M0 0 V-70 Q8-150 80-158 H190 Q250-150 268-70 L282-36 V0Z", Y) +
    path("M0-70 Q8-150 80-158 H190 Q244-152 262-92 H12Z", D) +
    rect(34, -92, 70, 62, N, 'rx="8"') + rect(122, -92, 76, 62, N, 'rx="8"') +
    path("M214-92 H258 L270-52 H214Z", V) + circle(274, -24, 10, "#fff") + wheel(58, 4, 34) + wheel(232, 4, 34) + "</g>";
  const flag = (x, top, color) => line(`M${x} ${top + 190}V${top}`, D, 7) + path(`M${x} ${top} q40-18 80 0 t80 0 v70 q-40 18-80 0 t-80 0Z`, color);

  window.SCENES = {
    chennai: () => sun(780, 900, 135) + water(1050) + reflection(780, 1072, 230, L) +
      rect(0, 1030, 640, 40, V) + path("M0 1052 Q300 1030 700 1062 L720 1350 H0Z", D) +
      // lighthouse
      path("M205 1045 L228 760 H282 L305 1045Z", N) + n(3, i => rect(226 - i * 6, 805 + i * 78, 58 + i * 12, 30, K)) +
      rect(214, 738, 82, 24, D) + rect(230, 695, 50, 44, L) + path("M222 697 Q255 645 288 697Z", D) +
      path("M280 705 L540 665 V765 L280 728Z", L, 'opacity=".28"') +
      palm(95, 1052, 190) + palm(390, 1052, 130) + palm(1000, 1180, 230) +
      // fishing boats
      [[765, 1150, .9], [925, 1198, .6]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">` +
        path("M0 0 H190 L158 40 H34Z", N) + line("M95 0V-95", N, 7) + path("M100-92 L160-14 H100Z", M) + "</g>").join(""),

    politics: () => sun(540, 840, 170) + ground(1070) +
      flag(95, 850, M) + flag(870, 850, O) +
      rect(245, 925, 590, 145, V) + rect(225, 905, 630, 26, D) +
      path("M440 905 V850 H640 V905Z", V) + path("M450 852 Q458 735 540 722 Q622 735 630 852Z", D) +
      rect(526, 690, 28, 38, D) + line("M540 692V650", D, 6) +
      n(9, i => rect(268 + i * 66, 945, 24, 118, N)) + rect(205, 1062, 670, 20, N) + rect(180, 1082, 720, 20, V) +
      // podium with microphones
      path("M430 1105 H650 L625 1230 H455Z", N) + rect(414, 1090, 252, 22, M, 'rx="6"') +
      [[490, -26], [540, 0], [590, 26]].map(([x, dx]) => line(`M${x} 1090 Q${x} 1050 ${x + dx} 1030`, D, 8) + circle(x + dx, 1022, 19, D) + circle(x + dx, 1022, 8, K)).join(""),

    weather: () => `<linearGradient id="storm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${N}" stop-opacity="0"/><stop offset=".45" stop-color="${N}" stop-opacity=".5"/><stop offset="1" stop-color="${N}" stop-opacity=".3"/></linearGradient>` + rect(0, 540, 1080, 600, "url(#storm)") +
      cloud(110, 760, 1.15, V) + cloud(690, 735, 1.35, V) + cloud(420, 800, .95, D) +
      path("M610 800 L545 925 H600 L555 1040 L690 880 H625 L672 800Z", L) +
      n(70, i => line(`M${(i * 157) % 1100} ${845 + (i * 71) % 330} l-16 42`, "#F6E7FF", 4, 'opacity=".5"')) +
      water(1130) + towers(1135, [[0, 90, 130], [96, 70, 90], [880, 96, 150], [985, 95, 105]]) +
      auto(330, 1142, 1.05) + reflection(480, 1196, 330, Y, .45) +
      // person with umbrella
      path("M700 995 Q790 900 885 995Z", M) + line("M792 990V1070", D, 8) + circle(765, 1030, 22, D) + path("M735 1135 Q735 1060 765 1060 Q800 1060 800 1135Z", D),

    cricket: () => sun(540, 930, 150) +
      [150, 930].map(x => line(`M${x} 1080V780`, D, 12) + rect(x - 75, 720, 150, 70, D, 'rx="10"') +
        n(2, r => n(4, c => circle(x - 48 + c * 32, 740 + r * 30, 10, "#fff")))).join("") +
      path("M0 1080 V965 Q540 855 1080 965 V1080Z", V) + line("M30 990 Q540 890 1050 990 M60 1022 Q540 930 1020 1022", L, 6, 'stroke-dasharray="3 22" opacity=".8"') +
      ground(1075, P) + path("M0 1075 Q540 1030 1080 1075 V1350 H0Z", P) + path("M430 1082 H650 L760 1350 H320Z", M, 'opacity=".7"') +
      n(3, i => rect(488 + i * 44, 960, 17, 220, D, 'rx="5"')) + rect(484, 948, 62, 12, L, 'rx="5"') + rect(552, 948, 62, 12, L, 'rx="5"') +
      `<g transform="translate(800 1150) rotate(34)">` + rect(-34, -170, 68, 190, Y, 'rx="16"') + rect(-12, -262, 24, 96, D, 'rx="10"') + "</g>" +
      circle(280, 1120, 52, K) + line("M244 1084 Q292 1120 280 1171", "#fff", 5, 'stroke-dasharray="7 9"'),

    cinema: () => path("M150 1100 L0 660 H190Z M930 1100 L1080 660 H890Z M240 1100 L330 700 H450Z", L, 'opacity=".28"') +
      ground(1095) +
      // film reel
      circle(300, 945, 160, N) + circle(300, 945, 132, V) + n(6, i => circle((300 + 82 * Math.cos(i * Math.PI / 3)).toFixed(1), (945 + 82 * Math.sin(i * Math.PI / 3)).toFixed(1), 34, L)) + circle(300, 945, 24, D) +
      line("M300 1105 Q460 1140 620 1108", N, 40) + line("M300 1105 Q460 1140 620 1108", L, 8, 'stroke-dasharray="14 16"') +
      // clapperboard
      rect(580, 895, 350, 210, D, 'rx="14"') + `<g transform="rotate(-12 580 880)">` + rect(580, 825, 350, 58, "#fff", 'rx="8"') + n(5, i => path(`M${600 + i * 70} 825 h34 l-28 58 h-34Z`, D)) + "</g>" +
      rect(580, 895, 350, 38, "#fff") + n(5, i => path(`M${600 + i * 70} 895 h34 l-20 38 h-34Z`, D)) +
      line("M615 985h280 M615 1030h280", M, 8) + line("M755 1030v50", M, 8) +
      n(12, i => circle(45 + i * 90, 1190, 24, V) + rect(10 + i * 90, 1196, 70, 90, V, 'rx="30"')),

    traffic: () => sun(540, 900, 140) + towers(975, [[0, 120, 190], [130, 90, 140], [230, 110, 220], [750, 100, 170], [860, 120, 230], [990, 90, 150]], V) +
      ground(970) + path("M450 970 H630 L1080 1300 V1350 H0 V1300Z", N) +
      n(5, i => path(`M${537 - i} ${990 + i * i * 15 + i * 22} h${6 + i * 2} l${2 + i} ${18 + i * 9} h-${10 + i * 4}Z`, L)) +
      // bus
      rect(640, 940, 270, 190, M, 'rx="24"') + rect(662, 965, 226, 74, D, 'rx="10"') + line("M775 965v74", M, 8) +
      rect(662, 1062, 226, 14, Y) + circle(678, 1102, 13, L) + circle(872, 1102, 13, L) + rect(668, 1128, 50, 34, D, 'rx="10"') + rect(832, 1128, 50, 34, D, 'rx="10"') +
      auto(165, 1170, 1.15) +
      // signal
      line("M70 1190V800", D, 16) + rect(30, 690, 80, 200, D, 'rx="20"') + circle(70, 730, 24, K) + circle(70, 790, 24, Y) + circle(70, 850, 24, V),

    business: () => sun(800, 830, 120) + towers(1110, [[0, 100, 260], [110, 80, 190], [890, 90, 220], [990, 90, 300]], V) + ground(1105) +
      [[250, 110], [370, 175], [490, 150], [610, 270], [730, 350]].map(([x, h], i) => rect(x, 1105 - h, 86, h, [V, P, P, M, K][i], 'rx="10"')).join("") +
      line("M235 925 L405 855 L530 880 L650 765 L790 680", "#fff", 14, 'stroke-linejoin="round"') + path("M825 655 L752 668 L800 725Z", "#fff") +
      [[170, 4], [900, 6]].map(([x, c]) => n(c, i => `<ellipse cx="${x}" cy="${1185 - i * 24}" rx="62" ry="20" fill="${Y}" stroke="${D}" stroke-width="4"/>`)).join(""),

    national: () => sun(540, 905, 190) + ground(1095) +
      // memorial arch
      path("M370 1095 V790 H710 V1095 H615 V945 Q540 850 465 945 V1095Z", N) +
      rect(345, 765, 390, 30, D) + rect(385, 718, 310, 50, N) + rect(420, 690, 240, 30, D) + path("M485 692 Q540 645 595 692Z", N) +
      line("M395 830h50 M635 830h50", P, 9) +
      path("M0 1100 Q180 1060 360 1100Z M720 1100 Q900 1060 1080 1100Z", V) +
      [[80, 1095, 150], [215, 1095, 105], [865, 1095, 105], [1000, 1095, 150]].map(([x, y, h]) => palm(x, y, h)).join("") +
      path("M470 1095 H610 L760 1350 H320Z", V) +
      line("M300 690 q18-18 36 0 q18-18 36 0 M760 735 q14-14 28 0 q14-14 28 0", D, 5),

    general: () => sun(540, 880, 140) +
      towers(1110, [[0, 90, 180], [100, 120, 250], [230, 80, 150], [320, 100, 105], [660, 90, 115], [760, 110, 220], [880, 80, 160], [970, 110, 260]], V) +
      ground(1105) + line("M470 1105 L540 760 L610 1105 M492 995h96 M510 905h60 M492 995 L570 905 M588 995 L510 905", D, 11) + circle(540, 752, 20, "#fff") +
      n(3, i => { const r = 62 + i * 52; return line(`M${540 - r * .8} ${752 - r * .6} Q${540 - r * 1.25} 752 ${540 - r * .8} ${752 + r * .6} M${540 + r * .8} ${752 - r * .6} Q${540 + r * 1.25} 752 ${540 + r * .8} ${752 + r * .6}`, "#fff", 8, `opacity="${.85 - i * .23}"`); }) +
      water(1150) + reflection(540, 1172, 260, L),

    rockfort: () => sun(300, 930) + path("M0 1010 Q130 955 250 995 T520 990 T800 975 T1080 990 V1060 H0Z", "#A92D93", 'opacity=".7"') +
      path("M365 1060 C420 1035 430 975 485 945 C520 925 522 870 575 842 C605 826 612 800 655 792 L770 790 C812 800 820 835 855 852 C905 878 900 935 945 965 C985 992 990 1035 1050 1060Z", V) +
      line("M575 842 C600 880 560 930 585 975 M770 790 C745 850 800 900 770 960 M855 852 C835 905 880 950 860 1010", "#5E2390", 7) +
      `<g fill="${N}">` + [[652, 760, 122, 34], [668, 732, 90, 30], [684, 708, 58, 26], [711, 656, 4, 30], [612, 780, 36, 22], [778, 778, 40, 24]].map(r => rect(...r, N)).join("") +
      path("M692 710 Q713 668 734 710Z M614 782 Q630 756 646 782Z M780 780 Q798 750 816 780Z", N) + "</g>" +
      path("M0 1060 V1015 h50 v-22 h34 v34 h46 q8-34 38-32 q30 0 34 32 h30 v-48 l24-34 24 34 v52 h42 q10-40 46-36 q34 2 38 36 h34 v-20 h58 v30 h70 q10-30 36-30 t34 30 h120 v-18 h52 v26 h90 q10-38 44-36 q32 2 36 36 h46 v-24 h60 v-14 h40 v68Z", D) +
      palm(118, 1050, 145) + palm(985, 1050, 110) + water(1058) + reflection(300, 1076, 220, L, .75) + reflection(715, 1078, 250, N, .55)
  };
})();
