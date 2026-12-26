// RENT'S DUE: the city map. Each building stands on a lot from -56 to 56 in x and y, drawn back to front.

const BUILDINGS = {
  hospital: () => shadow(-46, -48, 84, 60, 84) + cube(-46, -48, 0, 46, 60, 88, '#EFF4FA', { left: () => windows(7, 34, 3, 3, 9, 11, 13, 17), right: () => windows(8, 34, 4, 3, 9, 11, 13, 17) + board(8, 6, 44, 20, 'HOSPITAL', 9, CORAL) })
    + decal(onTop(-46, -48, 88), () => `<circle cx="23" cy="30" r="17" fill="${CORAL}"/><circle cx="23" cy="30" r="13.500" fill="none" stroke="#fff" stroke-width="2"/>${words(23, 37, 'H', 20, WHITE)}`)
    + cube(0, -48, 0, 44, 60, 46, '#CBE9EA', { left: () => windows(6, 8, 3, 2, 9, 10, 13, 17), right: () => windows(8, 8, 4, 2, 9, 10, 13, 17) })
    + cube(4, -40, 46, 14, 12, 7, GREY) + cube(24, -36, 46, 10, 10, 9, GREY)
    + cube(-40, 12, 20, 34, 16, 4, CORAL) + cube(-38, 24, 0, 3, 3, 20, WHITE) + cube(-12, 24, 0, 3, 3, 20, WHITE)
    + quad([[14, 49, 0], [46, 49, 0], [52, 26, 0], [20, 26, 0]], INK, 'opacity=".2"') + cube(14, 32, 3, 32, 15, 16, WHITE, { left: () => rect(0, 7, 32, 3, CORAL) + rect(22, 2, 8, 5, 'url(#glass)'), right: () => rect(2, 2, 11, 6, 'url(#glass)') }) + cube(26, 37, 19, 6, 5, 3, '#4F8BFF') + bush(-48, 48) + bush(50, 6, .9),
  jobs: () => shadow(-44, -36, 88, 58, 48) + cube(-44, -36, 0, 88, 58, 44, '#8FD1C1', { left: () => pane(6, 12, 20, 20) + pane(62, 12, 20, 20) + door(34, 44, 9, 25, TEAL) + door(45, 44, 9, 25, TEAL), right: () => windows(6, 12, 3, 1, 12, 18, 17, 0) })
    + cube(-48, -40, 44, 96, 66, 5, TEAL) + cube(-28, 10, 49, 3, 3, 12, GREY) + cube(24, 10, 49, 3, 3, 12, GREY)
    + cube(-38, 8, 58, 76, 5, 26, WHITE, { left: () => board(2, 2, 72, 22, 'NOW HIRING-ISH', 9.5, APRICOT, INK) })
    + standing(-34, 46, 'office', '#6D7FA8', 'smart', 27) + standing(-20, 47, 'kam', CORAL, 'casual', 27) + standing(-6, 48, 'bill', '#7A9C5C', 'casual', 27) + bush(48, 34) + tree(52, -10, .6),
  campus: () => shadow(-52, -34, 104, 46, 60) + cube(-52, -34, 0, 104, 46, 46, BRICK, { left: () => windows(6, 9, 2, 1, 10, 24, 15, 0) + windows(72, 9, 2, 1, 10, 24, 15, 0), right: () => windows(7, 9, 2, 1, 11, 24, 19, 0) })
    + gable(-52, -34, 46, 104, 46, 20, '#5B6C8F', 'x', BRICK) + cube(-20, 4, 0, 40, 18, 46, SAND, { left: () => [4, 13, 24, 33].map(x => rect(x, 3, 4, 43, WHITE)).join('') + rect(17, 18, 7, 28, '#6B4327') })
    + gable(-22, 2, 46, 44, 22, 16, '#5B6C8F', 'y', SAND) + cube(-9, -20, 60, 18, 18, 30, SAND, { left: () => dot(9, 12, 6.5, WHITE) + line('M9 12V7.500M9 12H12', 1.3), right: () => dot(9, 12, 6.5, WHITE) + line('M9 12V7.500M9 12H12', 1.3) })
    + pyramid(-11, -22, 90, 22, 24, TEAL) + cube(-24, 22, 0, 48, 7, 4, '#DDE3EC') + cube(-28, 29, 0, 56, 7, 2, '#DDE3EC') + tree(-42, 40, .7) + tree(44, 34, .8, 3) + standing(22, 47, 'paige', APRICOT, 'casual', 26),
  clothes: () => shadow(-42, -36, 84, 62, 56) + cube(-42, -36, 0, 84, 62, 56, '#F7C9DB', { left: () => pane(6, 26, 28, 26) + pane(50, 26, 28, 26) + door(37, 56, 10, 28, '#A8326B') + shape('M14 52l2-14 3-3h3l3 3 2 14z', '#D64F8C') + dot(20.5, 32, 2.5, '#5A3A28') + shape('M58 52l2-14 3-3h3l3 3 2 14z', '#33416E') + dot(64.5, 32, 2.5, '#5A3A28'), right: () => pane(8, 26, 46, 24) + shape('M18 50l2-13 3-3h3l3 3 2 13z', APRICOT) + shape('M34 50l2-13 3-3h3l3 3 2 13z', TEAL) })
    + decal(onLeft(-42, 27, 34), () => awning(0, 0, 84, 7, '#D64F8C', WHITE, 9)) + decal(onRight(43, 26, 34), () => awning(0, 0, 62, 7, '#D64F8C', WHITE, 7))
    + cube(-45, -39, 56, 90, 68, 4, '#A8326B') + cube(-36, 16, 60, 72, 6, 22, '#A8326B', { left: () => board(3, 3, 66, 16, 'DRESS CODE', 11, WHITE, '#A8326B') })
    + decal(onLeft(-16, 16, 110), () => line('M16 8c0-6 8-6 8 0 0 3-4 3-4 7M20 15L2 26H38Z', 3.2, GOLD)) + bush(-46, 46, .9, '#E58BB0') + bush(46, 40, .9, '#E58BB0'),
  office: () => shadow(-48, -48, 96, 90, 110) + cube(-14, -48, 0, 46, 44, 134, '#3E7FB8', { left: () => windows(5, 7, 4, 9, 7, 9, 10, 13.500, '#9CCBEA'), right: () => windows(4, 7, 4, 9, 7, 9, 10, 13.500, '#6FA6CF') })
    + cube(-4, -38, 134, 22, 20, 8, '#5B94C6') + line(`M${P(6, -28, 142).join(' ')}V${P(6, -28, 172)[1]}`, 2.5, '#5B6C8F') + lamp(dot(...P(6, -28, 172), 3.5, CORAL)) + dot(...P(6, -28, 172), 2.6, CORAL)
    + cube(-48, -30, 0, 34, 52, 78, SAND, { left: () => windows(5, 8, 2, 5, 9, 9, 14, 13.5), right: () => windows(6, 8, 3, 5, 9, 9, 15, 13.5) }) + cube(-42, -20, 78, 12, 12, 7, GREY)
    + cube(-14, -4, 0, 58, 40, 36, '#DDE6F0', { left: () => pane(5, 8, 14, 20) + pane(39, 8, 14, 20) + rect(23, 8, 12, 28, NAVY) + rect(28.500, 8, 1.2, 28, WHITE), right: () => windows(5, 8, 2, 1, 12, 20, 17, 0) }) + cube(-2, 36, 28, 34, 8, 3, APRICOT) + cube(4, 6, 36, 26, 5, 14, NAVY, { left: () => board(1, 1, 24, 12, 'SYNERGY', 5.5, NAVY) }) + tree(-38, 44, .65) + bush(50, 46),
  bank: () => shadow(-46, -38, 92, 66, 62) + cube(-50, -42, 0, 100, 80, 5, '#CBD3DF') + cube(-46, -38, 5, 92, 72, 4, '#DAE0EA') + cube(-38, -34, 9, 76, 52, 40, '#E9EDF4', { left: () => rect(31, 12, 14, 28, '#7A5230') + rect(37.500, 12, 1.2, 28, INK), right: () => windows(8, 10, 3, 1, 9, 20, 15, 0) })
    + [-38, -20, 14, 32].map(x => cube(x, 22, 9, 6, 6, 40, WHITE)).join('') + cube(-44, -38, 49, 88, 70, 6, '#CBD3DF') + gable(-44, -38, 55, 88, 70, 26, '#3F8D62', 'y', '#E9EDF4')
    + decal(onLeft(-44, 32, 81), () => dot(44, 15, 9, GOLD) + words(44, 20, '$', 14, '#8A5A00')) + decal(onLeft(-44, 33, 55), () => { const s = words(44, 5, 'BANK', 7); return s; }) + bush(-48, 48) + bush(48, 48),
  rec: () => shadow(-50, -46, 60, 84, 50) + cube(-50, -46, 0, 58, 86, 30, '#FFB65C', { left: () => door(22, 30, 13, 20, TEAL) + pane(5, 9, 11, 12) + pane(42, 9, 11, 12), right: () => windows(8, 8, 4, 1, 13, 13, 19, 0) })
    + `<g>${[0, 1, 2, 3, 4, 5].map(i => { const a = i * 9.7, b = a + 9.7, h = t => 26 * Math.sin(Math.PI * t / 58); return quad([[-50 + a, -48, 30 + h(a)], [-50 + b, -48, 30 + h(b)], [-50 + b, 42, 30 + h(b)], [-50 + a, 42, 30 + h(a)]], tint(TEAL, 0.32 - i * 0.1)); }).join('')}${shape(`M${P(-50, 41, 30).join(' ')}${[1, 2, 3, 4, 5, 6].map(i => `L${P(-50 + i * 9.7, 41, 30 + 26 * Math.sin(Math.PI * i / 6)).join(' ')}`).join('')}Z`, '#E9F6F6')}</g>`
    + decal(onLeft(-50, 42, 54), () => board(17, 6, 24, 13, 'REC', 9, CORAL))
    + quad([[14, -44, 0], [54, -44, 0], [54, 30, 0], [14, 30, 0]], '#E8EDF3') + quad([[19, -39, 0], [49, -39, 0], [49, 25, 0], [19, 25, 0]], 'url(#water)') + [26.500, 34, 41.500].map(x => line(`M${P(x, -37).join(' ')}L${P(x, 23).join(' ')}`, 1.3, WHITE, 'stroke-dasharray="5 4"')).join('')
    + dot(...P(31, -8, 2), 3.2, '#8E5B3D') + dot(...P(44, 10, 2), 3.2, '#F6CBA5') + `<ellipse cx="${P(44, 10)[0]}" cy="${P(44, 10)[1]}" rx="7" ry="3.500" fill="none" stroke="${CORAL}" stroke-width="2.500"/>` + cube(18, 36, 0, 26, 9, 3, CORAL) + tree(-40, 50, .6),
  home: () => shadow(-46, -46, 60, 78, 96) + cube(-46, -46, 0, 58, 78, 92, BRICK, { left: () => windows(6, 9, 3, 4, 11, 13, 17.500, 20.5) + rect(21.500, 68, 16, 24, BRICK) + door(23, 92, 13, 22, TEAL) + rect(19, 65, 21, 4, WHITE), right: () => windows(8, 9, 4, 4, 11, 13, 17.500, 20.5) })
    + cube(-49, -49, 92, 64, 84, 5, '#8E3B2B') + cylinder(-24, -22, 97, 9, 18, WOOD) + `<g>${shape(`M${P(-24, -22, 128).join(' ')}L${P(-24, -22, 115)[0] - 14} ${P(-24, -22, 115)[1] + 1}Q${P(-24, -22)[0]} ${P(-24, -22, 107)[1]} ${P(-24, -22, 115)[0] + 14} ${P(-24, -22, 115)[1] + 1}Z`, '#5B6C8F')}</g>`
    + [30, 51, 71].map(z => cube(12, -8, z - 6, 9, 26, 8, '#5B6C8F')).join('') + line(`M${P(-6, 10, 97).join(' ')}V${P(-6, 10, 112)[1]}M${P(6, -26, 97).join(' ')}V${P(6, -26, 112)[1]}M${P(-6, 10, 111).join(' ')}L${P(6, -26, 111).join(' ')}`, 1.5, '#E8EDF3') + [[-4, 4, CORAL], [-1, -5, WHITE], [2, -14, SKY]].map(([x, y, c]) => quad([[x, y, 110], [x + 2, y - 6, 110], [x + 2, y - 6, 100], [x, y, 100]], c)).join('')
    + cube(16, -44, 0, 36, 40, 34, '#F4E3C6', { left: () => door(5, 34, 10, 22, CORAL) + pane(21, 11, 10, 12), right: () => windows(6, 11, 2, 1, 10, 12, 17, 0) }) + gable(16, -44, 34, 36, 40, 22, TEAL, 'x', '#F4E3C6') + cube(18, 34, 0, 12, 8, 14, '#5B6C8F', { left: () => rect(2, 3, 8, 2, WHITE) }) + tree(-36, 48, .7) + bush(44, 14) + bush(48, 28, .8),
  walmart: () => shadow(-52, -50, 104, 62, 42) + cube(-52, -50, 0, 104, 62, 38, '#D9E2EC', { left: () => rect(0, 0, 104, 9, '#2F7FC4') + pane(8, 17, 20, 14) + pane(76, 17, 20, 14), right: () => rect(0, 0, 62, 9, '#2F7FC4') + windows(8, 17, 3, 1, 12, 12, 18, 0) })
    + cube(-26, 6, 0, 52, 14, 52, '#2F7FC4', { left: () => board(2, 4, 48, 15, 'Walmart', 11.5, '#2F7FC4') + pane(9, 27, 16, 25) + pane(27, 27, 16, 25) + rect(25, 27, 2, 25, WHITE) }) + cube(-40, -40, 38, 18, 14, 7, GREY) + cube(14, -36, 38, 18, 14, 7, GREY)
    + decal(onTop(-54, 24, 0), () => rect(0, 0, 108, 30, '#8792A6') + [4, 23, 42, 61, 80, 99].map(x => rect(x, 3, 1.6, 24, WHITE)).join('')) + car(-46, 27, CORAL, 'y') + car(-8, 27, GOLD, 'y') + car(30, 27, '#8FD1C1', 'y'),
  tims: () => shadow(-44, -36, 80, 54, 60) + cube(-44, -36, 0, 80, 54, 38, '#F0DFC4', { left: () => pane(6, 15, 24, 17) + pane(52, 15, 22, 17) + door(36, 38, 11, 24, '#8A3B2E'), right: () => pane(8, 15, 16, 15) + pane(31, 15, 16, 15) })
    + cube(-47, -39, 38, 86, 60, 15, '#B23A32', { left: () => board(8, 1, 70, 13, 'Tim Hortons', 11, '#B23A32') })
    + cylinder(-2, -12, 53, 12, 40, WHITE, '#8A3B2E', 16) + cylinder(-2, -12, 65, 14.200, 14, '#B23A32', '#B23A32', 15) + cylinder(-2, -12, 93, 17, 5, '#8A3B2E')
    + line('M-6 -119c-6-7 5-9 0-17M6 -121c-6-7 5-9 0-17', 3, WHITE, 'opacity=".75" class="steam"') + cube(-36, 34, 0, 14, 10, 7, WOOD) + cube(0, 34, 0, 14, 10, 7, WOOD) + standing(-12, 48, 'bill', '#7A9C5C', 'casual', 26) + car(38, 12, SKY, 'y') + tree(50, -30, .6, 3),
  casino: () => shadow(-48, -46, 96, 72, 66) + cube(-48, -46, 0, 96, 70, 52, PLUM, { left: () => [6, 24, 64, 82].map(x => pane(x, 12, 9, 30, true, GOLD)).join('') + rect(40, 22, 16, 30, '#C22F4B') + rect(47.500, 22, 1.2, 30, GOLD), right: () => [8, 26, 44].map(x => pane(x, 12, 11, 30, true, GOLD)).join('') })
    + cube(-52, -50, 52, 104, 78, 6, GOLD) + cube(-16, 24, 28, 38, 16, 9, '#C22F4B', { left: () => [4, 11, 18, 25, 32].map(x => { lamp(dot(x + 1, 4.5, 2.6, '#FFF3C4')); return dot(x + 1, 4.5, 2, '#FFE9A8'); }).join('') }) + cube(-14, 36, 0, 3, 3, 28, GOLD) + cube(17, 36, 0, 3, 3, 28, GOLD)
    + cube(-44, 12, 58, 88, 7, 24, '#C22F4B', { left: () => board(3, 3, 82, 18, 'LUCKY LOONIE', 11.5, '#3A1D66', GOLD) })
    + `<g transform="translate(${P(4, -18, 104).join(' ')})">${dot(4, 1, 25, '#B57F12')}${dot(0, 0, 25, GOLD)}${dot(0, 0, 20, '#FFDB70')}${shape('M-13 5C-9 -3 -2 -4 4 -3C7 -9 11 -10 13 -7L17 -6L13 -4C13 2 9 8 1 8H-8Z', '#8A5A00')}</g>` + lamp(`<g transform="translate(${P(4, -18, 104).join(' ')})">${dot(0, 0, 40, 'url(#lamp)')}${dot(0, 0, 25, GOLD, 'opacity=".75"')}</g>`)
    + cylinder(-40, 40, 0, 5, 5, WOOD) + tree(-40, 40, .55, 2) + cylinder(44, 40, 0, 5, 5, WOOD) + tree(44, 40, .55, 2),
};

// Smaller things that fill the other lots.
const houseRow = (a, b, c) => [[-50, a, CORAL], [-12, b, TEAL], [26, c, '#5B6C8F']].map(([x, wall, roof], i) => shadow(x, -34, 28, 34, 28) + cube(x, -34, 0, 28, 34, 24, wall, { left: () => door(4, 24, 7, 15, roof) + pane(16, 8, 7, 9), right: () => windows(6, 8, 2, 1, 8, 9, 14, 0) }) + gable(x, -34, 24, 28, 34, 16, roof, 'y', wall) + bush(x + 24, 14, .7) + (i % 2 ? '' : tree(x + 8, 40, .55))).join('');
const FILLERS = {
  houses: () => houseRow('#F4E3C6', '#CFE6F5', '#F7C9DB'),
  houses2: () => houseRow('#D8ECD2', '#F9D7A8', '#E9EDF4'),
  trees: () => [[-36, -34, .9, 0], [6, -40, 1, 2], [40, -28, .8, 1], [-10, -4, 1, 1], [-42, 14, .9, 2], [30, 14, 1, 0], [-8, 40, .8, 3], [44, 44, .8, 1]].map(t => tree(...t)).join(''),
  flats: () => shadow(-40, -40, 74, 60, 58) + cube(-40, -40, 0, 74, 60, 60, '#E9C7A0', { left: () => windows(7, 8, 4, 3, 10, 11, 17, 17), right: () => windows(7, 8, 3, 3, 10, 11, 18, 17) }) + cube(-43, -43, 60, 80, 66, 4, '#A56B4A') + cube(-20, -26, 64, 14, 14, 8, GREY) + tree(-36, 44, .7) + tree(36, 40, .7, 1),
  goose: () => quad([[-46, -8, 0], [-8, -46, 0], [46, 8, 0], [8, 46, 0]], '#E6D9B8', 'opacity=".0"') + quad([[-6, -56, 0], [6, -56, 0], [6, 56, 0], [-6, 56, 0]], '#EADFC2') + quad([[-56, -6, 0], [56, -6, 0], [56, 6, 0], [-56, 6, 0]], '#EADFC2') + tree(-34, -34, 1, 0) + tree(34, -32, .95, 3) + tree(-36, 32, .8, 1) + cube(18, 20, 0, 24, 8, 8, WOOD) + `<g transform="translate(-4 10) scale(1.250)"><ellipse cx="6" cy="1" rx="18" ry="5" fill="${INK}" opacity=".2"/>${line('M-2 -6V0M6 -6V0', 2, APRICOT)}${shape('M-16 -14C-10 -24 4 -24 12 -16C12 -26 10 -38 17 -40C25 -41 27 -33 23 -31C25 -18 22 -4 6 -4C-4 -4 -12 -6 -16 -14Z', '#F4F7FC')}${shape('M-16 -14C-10 -22 0 -22 6 -14C0 -8 -8 -7 -16 -14Z', '#A08D78')}${shape('M11 -22C12 -32 11 -40 17 -40C25 -41 27 -33 23 -31L22 -18Q16 -16 11 -22Z', '#2B2B38')}${shape('M24 -37L33 -34L24 -32Z', APRICOT)}${shape('M15 -33q4 3 7 0l-1 5h-5z', WHITE)}${dot(20, -37, 1.2, WHITE)}</g>`,
  square: () => quad([[-56, -56, 0], [56, -56, 0], [56, 56, 0], [-56, 56, 0]], '#E5DECF') + `<ellipse cx="0" cy="2" rx="50" ry="25" fill="#C9BFA8"/>` + cylinder(0, 0, 0, 30, 7, '#D7DEE8', 'url(#water)') + cylinder(0, 0, 4, 7, 16, '#D7DEE8') + cylinder(0, 0, 20, 15, 4, '#D7DEE8', 'url(#water)') + line('M0 -26V-40M-2 -40c-9 0-12 6-13 14M2 -40c9 0 12 6 13 14', 2.6, '#BFEBF8') + bush(-44, 40) + bush(44, -40) + bush(-44, -44) + bush(44, 44),
  court: () => quad([[-46, -40, 0], [46, -40, 0], [46, 40, 0], [-46, 40, 0]], '#3E86B8') + line(`M${P(-42, -36).join(' ')}L${P(42, -36).join(' ')}L${P(42, 36).join(' ')}L${P(-42, 36).join(' ')}ZM${P(0, -36).join(' ')}L${P(0, 36).join(' ')}M${P(-14, -36).join(' ')}L${P(-14, 36).join(' ')}M${P(14, -36).join(' ')}L${P(14, 36).join(' ')}`, 1.6, WHITE) + quad([[0, -40, 12], [0, 40, 12], [0, 40, 1], [0, -40, 1]], WHITE, 'opacity=".55"') + line(`M${P(0, -40, 12).join(' ')}L${P(0, 40, 12).join(' ')}`, 2, WHITE) + standing(-28, 6, 'home', CORAL, 'casual', 27) + standing(26, -4, 'campus', TEAL, 'casual', 27) + dot(6, -30, 2.4, GOLD) + tree(-52, 50, .55) + tree(52, -50, .6, 2),
  pond: () => `<ellipse cx="2" cy="2" rx="88" ry="42" fill="#D9CBA0"/><ellipse cx="0" cy="0" rx="82" ry="38" fill="url(#water)"/>` + line('M-44 -8q6-4 12 0t12 0M10 14q6-4 12 0t12 0M24 -12q6-4 12 0t12 0M-30 18q6-4 12 0t12 0', 2, WHITE, 'opacity=".7"') + `<g class="boat"><ellipse cx="4" cy="1" rx="22" ry="5" fill="${INK}" opacity=".15"/>${shape('M-20 -8H22L14 2H-12Z', CORAL)}${shape('M2 -12V-46L26 -14Z', WHITE)}${shape('M-2 -14V-38L-16 -14Z', '#FFDB70')}${line('M0 -8V-48', 2, '#6B4327')}</g>` + tree(-52, 44, .7, 2) + tree(-50, -46, .7, 1) + bush(48, 48),
};
// Lots by column and row. Everything else gets a filler picked from the list below.
const LOT_FILL = { '6,0': 'flats', '0,2': 'houses', '2,2': 'court', '4,2': 'houses2', '6,2': 'pond', '1,3': 'trees', '3,3': 'square', '5,3': 'trees', '6,4': 'houses', '1,5': 'goose', '-1,1': 'trees', '-1,3': 'houses2', '-1,5': 'houses', '7,1': 'houses2', '7,3': 'trees', '7,5': 'flats' };
const LOT_CYCLE = ['trees', 'houses', 'flats', 'trees', 'houses2'];

function mapSVG() {
  const lots = [];
  for (let row = -3; row <= 9; row++) for (let col = -3; col <= 10; col++) if ((row + col) % 2 === 0) lots.push({ col, row, x: 140 + 160 * col, y: 150 + 80 * row });
  const placeAt = lot => Object.keys(LOCATIONS).find(id => LOCATIONS[id].x === lot.x && LOCATIONS[id].y === lot.y);
  const PAVED = ['jobs', 'clothes', 'office', 'bank', 'walmart', 'tims', 'casino', 'hospital'];
  const ground = lots.map(l => {
    const id = placeAt(l);
    return `<g transform="translate(${l.x} ${l.y})">${quad([[-65, 65, 0], [65, 65, 0], [65, 65, -4], [-65, 65, -4]], '#AEB8C8')}${quad([[65, 65, 0], [65, -65, 0], [65, -65, -4], [65, 65, -4]], '#97A3B6')}${quad([[-65, -65, 0], [65, -65, 0], [65, 65, 0], [-65, 65, 0]], '#E3E8EF')}${quad([[-56, -56, 0], [56, -56, 0], [56, 56, 0], [-56, 56, 0]], PAVED.includes(id) ? '#CBD5DF' : '#A5D586')}</g>`;
  }).join('');
  // Dashed centre lines, one per street in each direction.
  const dashes = Array.from({ length: 16 }, (_, k) => k - 5).map(k => { const X = 300 + 160 * k, Y = 160 * k; return line(`M${P(X, -1200).join(' ')}L${P(X, 2200).join(' ')}M${P(-1200, Y).join(' ')}L${P(2400, Y).join(' ')}`, 2.4, '#F7F9FC', 'stroke-dasharray="13 14" opacity=".75"'); }).join('');
  const traffic = [['x', 160, 0, 26, CORAL], ['x', 320, -9, 34, '#F4F7FC'], ['x', 0, -4, 30, GOLD], ['y', 460, -3, 32, SKY], ['y', 620, -14, 27, '#8FD1C1'], ['y', 780, -7, 36, PLUM]]
    .map(([along, at, delay, secs, c]) => { const [x1, y1] = along === 'x' ? P(-500, at + 3) : P(at + 3, 1500); const [x2, y2] = along === 'x' ? P(1900, at + 3) : P(at + 3, -900); return `<g class="car" style="--x1:${x1}px;--y1:${y1}px;--x2:${x2}px;--y2:${y2}px;animation-duration:${secs}s;animation-delay:${delay}s">${car(0, 0, c, along)}</g>`; }).join('');
  let night = '';
  const fillOf = l => LOT_FILL[`${l.col},${l.row}`] || LOT_CYCLE[Math.abs(l.col * 3 + l.row * 5) % LOT_CYCLE.length];
  // Street lights, except where the building in front would hide them.
  const streetLight = l => { const front = { col: l.col, row: l.row + 2, x: l.x, y: l.y + 160 }; return placeAt(front) || fillOf(front) === 'flats' ? '' : '<circle cx="0" cy="66" r="40" fill="url(#lamp)"/>'; };
  const drawLot = l => {
    const id = placeAt(l);
    lights = [];
    const art = id ? BUILDINGS[id]() : FILLERS[fillOf(l)]();
    night += `<g transform="translate(${l.x} ${l.y})">${lights.join('')}${streetLight(l)}</g>`;
    lights = [];
    return id ? `<g class="place" data-loc="${id}" transform="translate(${l.x} ${l.y})">${quad([[-64, -64, 0], [64, -64, 0], [64, 64, 0], [-64, 64, 0]], 'transparent')}<g class="building">${art}</g></g>` : `<g transform="translate(${l.x} ${l.y})">${art}</g>`;
  };
  const city = lots.map(drawLot).join('');
  const labels = Object.entries(LOCATIONS).map(([id, l]) => `
    <g class="place label" data-loc="${id}" role="button" tabindex="0" transform="translate(${l.x} ${l.y + 52})"><g class="plate">
      <rect class="back" height="41" rx="10"/><text class="sign name" y="18" font-size="17.500">${l.name}</text><text class="does" y="34" font-size="13.500">${l.does}</text>
      <g class="chip"><rect y="5" width="40" height="31" rx="7"/><text class="sign hours" x="20" y="26" font-size="16.500" text-anchor="middle"></text></g>
      <g class="work"><rect x="-14" y="-14" width="28" height="25" rx="8"/><svg x="-9" y="-11" width="18" height="18" viewBox="0 0 24 24">${ICONS.career}</svg></g>
      <g class="arrow"><path d="M-13 -30H13V-20H24L0 2L-24 -20H-13Z"/></g></g></g>`).join('');
  return `<svg viewBox="0 -22 1240 684" class="town" preserveAspectRatio="xMidYMid meet" aria-label="City map">
    <rect x="-900" y="-700" width="3040" height="2100" fill="#6C778D"/>${dashes}${ground}<g class="traffic">${traffic}</g>${city}
    <rect class="dusk" x="-900" y="-700" width="3040" height="2100" fill="#FF8A3C"/><rect class="dark" x="-900" y="-700" width="3040" height="2100" fill="#10174A"/><g class="lights">${night}</g>
    ${labels}<g id="tokens"></g></svg>`;
}

// Fits each label's box to its text, once the text is on the page.
function fitLabels() {
  document.querySelectorAll('.label').forEach(el => {
    const wide = Math.max(el.querySelector('.name').getComputedTextLength(), el.querySelector('.does').getComputedTextLength());
    const total = wide + 11 + 10 + 40 + 6, x = -total / 2;
    el.querySelector('.back').setAttribute('x', x);
    el.querySelector('.back').setAttribute('width', total);
    el.querySelectorAll('.name, .does').forEach(t => t.setAttribute('x', x + 11));
    el.querySelector('.chip').setAttribute('transform', `translate(${x + total - 46} 0)`);
    el.querySelector('.work').setAttribute('transform', `translate(${x - 9} 22)`);
    el.querySelector('.arrow').setAttribute('transform', 'translate(0 -4)');
  });
}
