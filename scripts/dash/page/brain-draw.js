/* Dash Knit, tab "Bộ não AI": Bộ não tự vẽ họa tiết khi kho chưa có (bản thử chạy trong trình duyệt).
   Nguồn trong repo: scripts/dash/page/brain-draw.js. Bản code thật: backend/engine/motif_draw.py (tự sửa, bộ kiểm),
   backend/app/ai/draw.py (thứ tự kho → model → hình dựng sẵn), API POST /api/motifs/draw và /api/motifs/draw/save.
   Danh sách hình dựng sẵn sinh từ backend/engine/pictograms.py: python scripts/dash/page/gen_brain_draw.py.

   Dùng từ tab:  KnitDraw.draw(chữ gõ, {gauge, colors}) → Promise<kết quả>;  KnitDraw.mount(phần tử, chữ gõ, opts)
   vẽ cả khung (lưới, bộ kiểm, nhãn, nút thợ duyệt). brain.js tự nạp file này khi Tìm kho báo kho chưa có; file
   cũng gắn một thẻ "Tự vẽ khi kho chưa có" vào #brain (xem các bước tự sửa, nhờ Claude vẽ lại). Model: Claude qua quyền "sample" của trang (chỉ khi trang được cấp);
   không có thì dùng hình dựng sẵn và ghi rõ. */
(() => {
  'use strict';
  /*PICTO*/const PICTO = [{"id":"rua","name":"con rùa","aliases":["con rùa","rùa","ba ba","turtle","tortoise"],"rows":[".......####.......",".....########.....","....##+##+##+#....","...#+##+##+##+#.##","..##############+#",".################.",".##...######...#..",".##...##..##...##."]},{"id":"ca","name":"con cá","aliases":["con cá","cá","cá vàng","fish"],"rows":["....#.............","...###.....#......","..######..##......",".##+######.##.....","########+####.....",".#########.##.....","..######..##......","...###.....#......","....#............."]},{"id":"meo","name":"con mèo","aliases":["con mèo","mèo","mèo con","cat","kitten"],"rows":[".#.....#.....",".##...##.....",".#######.....","##+###+##....","#########..#.",".##+#+##...#.","..#####....#.","..######..#..",".#########...",".#########...",".##.###.##..."]},{"id":"cho","name":"con chó","aliases":["con chó","chó","cún","chó con","dog","puppy"],"rows":["...........##...","..........####..","..........#+###.","#.........######",".#.......####...","..###########...","..##########....","..##########....","..#.#....#.#....","..#.#....#.#...."]},{"id":"chim","name":"con chim","aliases":["con chim","chim","chim sẻ","bird","sparrow"],"rows":[".......###......","......#+####....","......#####.....","#.....####......","##...######.....",".###########....","..##########....","...########.....","....######......","......#..#......",".....##.##......"]},{"id":"tho","name":"con thỏ","aliases":["con thỏ","thỏ","bunny","rabbit"],"rows":["..#..#.....","..#..#.....","..#..#.....","..##.##....",".######....",".#+##+#....",".######....","..####.....",".######.##.","########.#.","########...",".##..##...."]},{"id":"voi","name":"con voi","aliases":["con voi","voi","elephant"],"rows":["....#######.....","...#########....","..###########...",".##+##########..",".#############..",".#############..",".##.##########..",".##.###...###...",".#..###...###...",".#..###...###..."]},{"id":"buom","name":"con bướm","aliases":["con bướm","bướm","butterfly"],"rows":[".#.........#.",".##.#...#.##.","####.#.#.####","#+###.#.###+#","######.######",".#####.#####.","...##.#.##...","..####.####..","..#+##.##+#..","...##...##..."]},{"id":"ga","name":"con gà","aliases":["con gà","gà","gà trống","gà mái","chicken","rooster","hen"],"rows":["....##..........","...###..........","...#+##.........","..#####.........","...###....#.#...","...####..####...","...##########...","....########....",".....######.....","......#..#......",".....##.##......"]},{"id":"vit","name":"con vịt","aliases":["con vịt","vịt","vịt con","duck","duckling"],"rows":["...###.......","..#+###......",".####.#......","...###.......","...###.......","..#######..#.",".##########..",".##########..","..########...","...######...."]},{"id":"cu","name":"con cú","aliases":["con cú","cú","cú mèo","owl"],"rows":[".#.......#.",".##.....##.",".#########.","##+..#..+##","##...#...##",".####+####.",".#########.",".###.#.###.",".#########.","..#######..","..#.....#.."]},{"id":"gau","name":"con gấu","aliases":["con gấu","gấu","gấu bông","gấu trúc","bear","teddy"],"rows":[".##.....##.","####...####",".#########.",".#+##.##+#.",".####+####.","..###.###..","...#####...",".#########.","##.#####.##","...#####...","..##...##.."]},{"id":"ngua","name":"con ngựa","aliases":["con ngựa","ngựa","horse","pony"],"rows":["..........##....",".........####...","........##+##...",".......######...","......####..#...","#....####.......",".#########......","..########......","..########......","..##....##......","..#.#...#.#....."]},{"id":"tuanloc","name":"tuần lộc","aliases":["tuần lộc","con tuần lộc","hươu","con hươu","nai","con nai","reindeer","deer"],"rows":[".#.#.......","..#..#.#...","..##..#....","...####....","...#+###...","....####...","....###....","#..####....",".########..",".########..",".#.#..#.#..",".#.#..#.#.."]},{"id":"nam","name":"cây nấm","aliases":["cây nấm","nấm","mushroom"],"rows":["....#####....","..#########..",".##+###+####.","#############","#+#########+#",".....###.....",".....###.....","....#####...."]},{"id":"tao","name":"quả táo","aliases":["quả táo","táo","apple"],"rows":["......#....",".....#.....","..##.#.##..",".#########.","###########","#+#########","###########","###########",".#########.","..###.###.."]},{"id":"trang","name":"mặt trăng","aliases":["mặt trăng","trăng","trăng khuyết","moon","crescent"],"rows":["...####...","..###.....",".###......",".##.......","###.......","###.......",".##.......",".###......","..###.....","...####..."]},{"id":"mattroi","name":"mặt trời","aliases":["mặt trời","ông mặt trời","sun","sunshine"],"rows":[".....#.....",".#...#...#.","..#.....#..","....###....","...#####...","##.#####.##","...#####...","....###....","..#.....#..",".#...#...#.",".....#....."]},{"id":"nha","name":"ngôi nhà","aliases":["ngôi nhà","nhà","căn nhà","house","home"],"rows":[".....#.......","....###..##..","...#####.##..","..#########..",".###########.","#############",".##+##.##+##.",".##+##.##+##.",".#####.#####.",".#####...###.",".#####...###."]},{"id":"thuyen","name":"con thuyền","aliases":["con thuyền","thuyền","chiếc thuyền","ghe","boat","sailboat","ship"],"rows":["......#.......","......##......","......###.....","......####....","......#####...","......######..","......#.......","##############",".############.","..##########.."]},{"id":"o","name":"cái ô","aliases":["cái ô","dù","cái dù","umbrella"],"rows":[".....#.....","...#####...",".#########.","###########","#.#.#.#.#.#",".....#.....",".....#.....",".....#.....","...#.#.....","....#......"]},{"id":"chuong","name":"cái chuông","aliases":["cái chuông","chuông","chuông noel","bell","jingle bell"],"rows":["....##....","...####...","..######..","..######..","..######..",".########.",".########.","##########","..........","....##...."]},{"id":"qua","name":"hộp quà","aliases":["hộp quà","quà","món quà","quà tặng","gift","present"],"rows":["..##..##..","...#..#...","....##....","##########","####+#####","####+#####","##########","####+#####","####+#####","##########"]},{"id":"keo","name":"kẹo gậy","aliases":["kẹo gậy","kẹo noel","gậy kẹo","candy cane","candy"],"rows":[".####.","##++##","#+..+#","##..##","....+#","....##","....#+","....##","....+#","....##"]}];/*/PICTO*/
  /* Hình dựng sẵn vẽ lại bằng khối (cách mới). id trùng PICTO thì lấy tên và từ gọi của PICTO; id mới có tên riêng.
     Khi đưa vào engine thì danh sách này chuyển sang backend/engine/pictograms.py. */
  const SHAPES = [
    {"id":"rua","shapes":[["c",[12,60,14,44,28,30,46,26,64,31,76,46,78,60]],["p",[10,56,80,56,78,66,12,66]],["e",91,44,10,10],["p",[72,66,82,44,92,52,86,66]],["p",[16,64,32,64,29,82,14,82]],["p",[58,64,74,64,76,82,61,82]],["p",[13,58,1,68,14,66]],["-e",92,41,3.6,3.6],["-l",4,[12,57,77,57]],["-l",4,[37,44,30,33]],["-l",4,[55,44,62,33]],["-l",4,[37,44,55,44]],["-l",4,[37,44,32,55]],["-l",4,[55,44,60,55]]]},
    {"id":"ca","shapes":[["e",42,50,38,25],["p",[70,50,98,24,90,50,98,76]],["p",[28,32,54,12,62,34]],["p",[38,68,54,86,58,66]],["-e",19,43,4.4,4.4],["-s",4.5,[34,30,41,50,34,70]],["-s",4.5,[54,32,60,50,54,68]],["-l",4,[78,50,98,50]]]},
    {"id":"meo","shapes":[["p",[10,4,30,18,50,18,70,4,72,42,8,42]],["e",40,34,32,21],["c",[22,50,16,74,14,96,40,98,66,96,64,74,56,50]],["s",9,[62,92,84,90,90,72,84,54,92,40]],["-e",26,31,4.5,5],["-e",54,31,4.5,5],["-p",[33,41,47,41,40,48]],["-l",4,[8,53,72,53]],["-l",4.2,[40,82,40,99]]]},
    {"id":"cho","shapes":[["c",[16,46,40,46,60,46,68,56,66,70,40,70,20,74,12,60]],["p",[12,54,28,54,25,97,12,97]],["p",[56,60,69,54,69,97,57,97]],["p",[52,54,60,26,80,40,70,64]],["e",70,28,17,15],["p",[74,22,99,28,99,41,76,44]],["s",7,[16,54,4,44,3,24]],["-e",76,24,4.2,4.2],["c",[58,14,50,20,46,38,50,48,58,42,62,24]],["-s",4.2,[63,18,62,34,55,48]]]},
    {"id":"chim","shapes":[["c",[28,34,44,20,60,30,70,48,78,62,62,76,40,76,26,58]],["e",37,26,19,17],["p",[22,20,0,29,22,35]],["p",[62,52,99,54,96,68,64,75]],["l",4,[44,72,44,94,35,94]],["l",4,[57,72,57,94,48,94]],["-e",33,22,4.2,4.2],["-s",4.2,[40,44,46,60,66,64,88,61]]]},
    {"id":"tho","sym":1,"shapes":[["e",36,22,8,22,-4],["e",50,50,28,19],["p",[42,34,58,34,58,50,42,50]],["e",50,82,24,17],["e",34,95,12,5],["-e",36,20,2.4,13,-4],["-e",38,47,4.4,4.6],["-p",[45,55,55,55,50,61]],["-l",4,[24,67,76,67]],["-e",50,86,11,10]]},
    {"id":"voi","shapes":[["c",[36,24,58,18,82,24,94,44,92,66,60,70,36,60]],["e",28,34,20,20],["s",11,[14,38,8,58,10,78,20,82]],["p",[40,58,56,58,56,92,40,92]],["p",[74,58,92,54,92,92,76,92]],["s",4,[92,36,99,48,98,62]],["-e",18,29,4.2,4.2],["-s",4,[32,18,28,34,34,48,46,46,50,30,46,20]]]},
    {"id":"buom","sym":1,"shapes":[["e",50,52,4,28],["s",4,[50,28,44,14,34,8]],["c",[46,46,34,22,12,14,3,26,8,46,24,56,46,54]],["c",[46,56,26,58,14,70,20,88,34,90,46,70]],["-e",21,34,7,8],["-e",28,73,5,6]]},
    {"id":"ga","shapes":[["c",[14,46,30,40,42,54,60,56,74,50,84,56,78,74,58,84,34,80,16,64]],["c",[14,24,26,15,38,24,44,46,40,62,14,60]],["p",[16,22,0,31,16,37]],["p",[14,18,14,3,22,10,28,0,33,10,42,6,36,24]],["e",14,44,5,8],["c",[62,60,64,36,76,14,92,10,99,24,92,34,96,46,86,64]],["l",4,[44,80,44,98,34,98]],["l",4,[58,80,58,98,48,98]],["-e",25,25,4,4],["-s",4.2,[40,58,50,70,70,66]],["-s",4.2,[74,54,78,36,90,24]]]},
    {"id":"vit","shapes":[["e",30,22,19,17],["p",[16,17,-3,25,-3,31,16,33]],["c",[22,32,42,32,46,46,66,50,97,34,94,64,74,86,36,86,14,70,16,50]],["-e",25,18,4.2,4.2],["-s",4.2,[42,58,54,72,80,56]]]},
    {"id":"cu","sym":1,"shapes":[["c",[56,14,32,14,16,2,13,34,11,64,24,88,40,95,56,95]],["p",[32,90,46,90,46,99,32,99]],["-e",32,33,13,12],["e",34,34,5.5,5.5],["-p",[44,44,56,44,50,56]],["-s",4.2,[23,56,24,74,34,86]],["-l",4,[38,64,46,70]],["-l",4,[38,76,46,82]]]},
    {"id":"gau","sym":1,"shapes":[["e",24,14,13,12],["e",50,28,33,25],["c",[56,46,28,52,22,74,32,94,56,96]],["e",18,62,9,15,35],["e",28,92,15,9],["-e",24,13,4.5,4.5],["-e",37,23,4.4,4.6],["-e",50,38,13,8],["e",50,35,5.5,3.5],["-l",4,[24,53,76,53]],["-e",50,74,12,12]]},
    {"id":"ngua","shapes":[["c",[14,44,34,42,56,44,66,56,60,68,36,66,16,68,10,56]],["c",[50,50,58,28,66,14,76,18,74,36,68,62]],["c",[66,10,78,14,96,30,92,38,76,32,68,28]],["p",[66,16,68,2,76,14]],["l",7,[16,60,20,78,13,96]],["l",7,[26,62,30,80,28,96]],["l",7,[52,62,50,80,54,96]],["l",7,[61,56,66,78,74,94]],["s",8,[14,48,4,58,2,80]],["-e",78,20,3.4,3],["-s",4,[60,20,54,34,46,42]]]},
    {"id":"tuanloc","shapes":[["c",[16,58,34,54,54,56,64,66,58,76,34,74,18,78,12,68]],["p",[48,62,58,38,70,42,66,70]],["c",[56,32,68,30,88,42,86,48,70,48,58,46]],["p",[60,36,48,34,56,42]],["s",4,[62,32,58,18,46,4]],["s",4,[66,32,74,20,72,2]],["l",4,[58,19,44,20]],["l",4,[74,18,88,8]],["l",5,[17,72,19,98]],["l",5,[27,72,29,98]],["l",5,[50,72,49,98]],["l",5,[60,70,60,98]],["p",[14,60,4,52,12,68]],["-e",70,37,3.4,3],["-e",28,64,2.4,2.2],["-e",42,64,2.4,2.2]]},
    {"id":"nam","sym":1,"shapes":[["c",[58,7,26,11,8,28,4,50,24,57,58,57]],["p",[38,54,62,54,66,97,34,97]],["-e",30,28,7.5,7.5],["-e",50,44,8,7],["-e",50,16,5,4],["-e",14,46,4.4,4],["-l",4,[32,60,68,60]]]},
    {"id":"tao","shapes":[["c",[50,30,34,22,14,30,8,52,18,80,36,94,50,90,64,94,82,80,92,52,86,30,66,22]],["s",5,[50,32,50,18,56,6]],["e",70,12,14,6,-20],["-s",5,[22,58,22,46,30,38]],["-l",4,[44,28,56,28]]]},
    {"id":"trang","shapes":[["e",46,50,44,46],["-e",66,44,37,38],["p",[76,28,80,40,92,40,82,48,86,60,76,53,66,60,70,48,60,40,72,40]]]},
    {"id":"mattroi","sym":1,"shapes":[["e",50,50,27,27],["l",8,[50,0,50,17]],["l",8,[50,83,50,100]],["l",8,[0,50,17,50]],["l",8,[14,14,26,26]],["l",8,[14,86,26,74]],["-e",40,44,4.3,5],["-s",4.5,[35,57,42,66,50,67]]]},
    {"id":"nha","shapes":[["p",[50,6,99,46,1,46]],["p",[12,44,88,44,88,96,12,96]],["p",[70,4,84,4,84,36,70,26]],["-l",4,[10,48,90,48]],["-p",[41,64,59,64,59,97,41,97]],["-p",[20,58,33,58,33,76,20,76]],["-p",[67,58,80,58,80,76,67,76]],["-e",50,30,6,7]]},
    {"id":"thuyen","shapes":[["p",[48,4,48,66,12,66]],["p",[56,16,56,66,90,66]],["l",4,[52,2,52,74]],["p",[2,72,98,72,84,94,18,94]],["-l",4,[14,82,86,82]]]},
    {"id":"o","shapes":[["c",[50,10,26,16,8,34,3,52,16,47,27,53,38,47,50,53,62,47,73,53,84,47,97,52,92,34,74,16]],["l",5,[50,2,50,92]],["s",5,[50,86,45,96,36,95,33,86]],["-s",4,[50,14,34,28,28,50]],["-s",4,[50,14,66,28,72,50]]]},
    {"id":"chuong","sym":1,"shapes":[["c",[58,13,34,16,25,38,23,58,8,76,30,80,58,80]],["e",50,9,8,7],["e",50,89,9,8],["-l",4.2,[18,66,82,66]],["-s",4.5,[38,28,34,42,33,54]]]},
    {"id":"qua","sym":1,"shapes":[["p",[4,34,96,34,96,52,4,52]],["p",[10,56,90,56,90,98,10,98]],["c",[50,32,36,30,20,24,24,8,38,10]],["-e",34,20,5,5],["-l",7,[50,36,50,98]],["-l",4,[10,54,90,54]]]},
    {"id":"keo","shapes":[["s",20,[72,98,72,60,72,34,58,15,38,15,26,30,26,44]],["-l",4.5,[58,90,86,78]],["-l",4.5,[58,72,86,60]],["-l",4.5,[58,54,86,42]],["-l",4.5,[56,34,84,16]],["-l",4.5,[47,30,45,0]],["-l",4.5,[40,30,14,14]]]},
    {"id":"khunglong","name":"khủng long","aliases":["khủng long","con khủng long","dinosaur"],"shapes":[["c",[54,18,60,5,82,3,98,10,98,24,82,30,72,34]],["c",[52,16,70,22,74,40,72,60,60,76,40,78,30,66,40,48,50,34]],["c",[36,54,24,66,12,66,0,52,2,72,16,86,36,82,50,72]],["p",[36,68,56,72,50,92,56,98,36,98,38,86]],["p",[54,68,72,56,70,82,66,92,74,98,56,98]],["s",5,[70,42,84,44,86,52]],["-e",72,12,4.4,4],["-l",4.2,[80,21,100,21]]]},
    {"id":"cavoi","name":"cá voi","aliases":["cá voi","con cá voi","whale"],"shapes":[["c",[2,54,14,36,38,30,62,38,78,54,90,50,88,66,72,82,40,88,12,80]],["c",[82,58,74,36,80,30,88,40,99,28,99,42,92,60]],["s",4.5,[32,30,32,14,22,4,12,14]],["s",4.5,[32,14,42,4,52,14]],["-e",18,52,4.4,4.4],["-s",4.2,[0,68,22,72,44,66]],["-s",4.2,[48,60,56,72,70,64]]]},
    {"id":"xuongrong","name":"cây xương rồng","aliases":["xương rồng","cây xương rồng","cactus"],"shapes":[["l",24,[50,14,50,78]],["e",50,14,12,12],["s",13,[46,58,24,56,18,44,18,30]],["s",13,[54,48,78,46,83,34,83,18]],["p",[26,76,74,76,68,98,32,98]],["-l",4,[22,78,78,78]],["-l",4.2,[50,10,50,24]],["-l",4.2,[50,32,50,46]],["-l",4.2,[50,54,50,68]]]},
    {"id":"caythong","name":"cây thông","aliases":["cây thông","thông noel","pine tree","christmas tree"],"sym":1,"shapes":[["p",[50,2,28,34,50,34]],["p",[50,22,18,58,50,58]],["p",[50,44,8,84,50,84]],["p",[43,82,57,82,57,98,43,98]],["-e",42,50,2.4,2.4],["-e",34,72,2.4,2.4],["-e",50,64,2.4,2.4],["-e",50,28,2.4,2.4]]},
    {"id":"chimcanhcut","name":"chim cánh cụt","aliases":["chim cánh cụt","con chim cánh cụt","cánh cụt","penguin"],"sym":1,"shapes":[["c",[56,2,32,7,26,28,18,52,24,84,38,95,56,95]],["s",10,[26,40,14,54,10,72]],["e",36,96,13,5],["-c",[54,24,40,15,33,27,42,38,31,56,34,78,46,87,54,87]],["e",42,25,4.2,4.4],["p",[42,33,58,33,50,43]]]},
    {"id":"cao","name":"con cáo","aliases":["cáo","con cáo","fox"],"sym":1,"shapes":[["c",[58,20,32,22,10,40,2,60,18,72,36,86,44,95,58,97]],["p",[6,0,38,22,8,50]],["-p",[14,14,27,25,14,34]],["-c",[8,63,22,60,33,66,42,80,30,76]],["-e",32,46,4.5,4.6],["e",50,91,8,7]]},
    {"id":"cua","name":"con cua","aliases":["cua","con cua","crab"],"sym":1,"shapes":[["e",50,62,30,20],["s",7,[26,54,13,48,13,34]],["c",[14,40,2,32,3,10,12,8,14,24,22,8,30,20,26,34]],["s",5,[26,68,12,70,4,80]],["s",5,[32,76,20,84,16,96]],["l",4,[40,46,40,34]],["e",40,31,5,5],["-e",39,56,4.3,4],["-s",4.2,[40,68,50,71]]]},
    {"id":"hoa","name":"bông hoa","aliases":["bông hoa","hoa cúc","flower","daisy"],"sym":1,"shapes":[["e",50,14,13,14],["e",24,30,15,13],["e",34,54,14,13],["e",50,36,16,16],["-e",50,36,11,11],["e",50,36,5,5],["l",5,[50,60,50,99]],["e",32,84,17,7,28]]},
    {"id":"oto","name":"ô tô","aliases":["ô tô","xe hơi","xe ô tô","car"],"shapes":[["c",[1,60,6,48,24,44,36,22,68,22,82,44,97,50,99,68,90,72,8,72]],["-e",24,72,14,14],["-e",76,72,14,14],["e",24,74,10.5,10.5],["e",76,74,10.5,10.5],["-e",24,74,4,4],["-e",76,74,4,4],["-p",[31,42,39,29,49,29,49,42]],["-p",[55,42,55,29,65,29,74,42]]]},
  ].map((s) => ({...(PICTO.find((p) => p.id === s.id) || {}), ...s}));

  const PROFILE = {'7G': {lmax: 4, colors: 3, min: 8, max: 14}, '12G': {lmax: 6, colors: 3, min: 12, max: 24}}; // presets/machines.json, số tạm chờ xưởng
  const MARGIN = [1, 2];
  const LBL = {external_unverified: 'Phỏng đoán, chưa duyệt · khóa xuất .DAT', synthetic_draft: 'Thợ đã duyệt, qua bộ kiểm, chưa dệt thử'};
  const MEMKEY = 'dashknit.brain.drawn';
  const PROTECTED = ['mickey', 'minnie', 'donald', 'pikachu', 'pokemon', 'hello kitty', 'doraemon', 'nobita', 'sonic', 'mario', 'elsa',
    'spiderman', 'spider man', 'batman', 'superman', 'snoopy', 'minion', 'totoro', 'nike', 'adidas', 'puma', 'gucci', 'louis vuitton', 'chanel', 'disney', 'marvel', 'logo'];
  const COLORS = [['xanh navy', '#1f3a5f'], ['xanh dương', '#1d4e89'], ['xanh biển', '#1d4e89'], ['xanh lá', '#2f6b3a'], ['xanh rêu', '#2f5d50'], ['đỏ đô', '#8a1f2b'], ['đỏ', '#b3362f'],
    ['trắng', '#f6f5ef'], ['đen', '#1d1d1f'], ['vàng', '#d9a441'], ['kem', '#efe6d2'], ['hồng', '#e9b8c8'], ['xám', '#8a8f98'], ['nâu đất', '#6b4226'], ['nâu', '#6b4226'],
    ['cam', '#e07b39'], ['tím', '#9b7fcf'], ['be', '#d8c3a5'], ['navy', '#1f3a5f'], ['xanh', '#1d4e89']];
  /* Từ không phải chủ thể: mảnh áo, cỡ kim, từ báo họa tiết, từ nối (đã bỏ dấu). */
  const NOISE = ['bo cổ polo', 'bo cổ', 'cổ polo', 'polo', 'bo tay', 'cổ tay', 'sát nách', 'ba lỗ', 'gi lê', 'cổ v', 'thân trước', 'thân sau', 'tay áo', 'bo gấu', 'khăn',
    'thân áo', 'áo len', 'áo', 'len', 'thân', 'mảnh', 'họa tiết', 'hoạ tiết', 'hoa văn', 'hình', 'màu', 'nền', 'viền', 'kim', 'in', 'có', 'với', 'và', 'cho', 'trên', 'một', 'là',
    'theo kiểu', 'kiểu', 'vẽ', 'motif', 'pattern', 'cái', 'chiếc'];

  const fold = (s) => String(s || '').normalize('NFC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^0-9a-z]+/g, ' ').trim();
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const clone = (g) => g.map((r) => r.slice());

  /* ---------- 1. Nhận diện chủ thể ---------- */
  function recognize(raw) {
    let s = String(raw || '').normalize('NFC').toLowerCase().replace(/["“”'‘’«»].*?["“”'‘’«»]/g, ' ');
    s = s.replace(/(^|\s)(7|12)\s*g(?![\p{L}])/gu, ' ').replace(/kim\s*(7|12)/g, ' ').replace(/\d+/g, ' ');
    const words = s.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const acc = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/.test(s);
    const key = (w) => (acc ? String(w).normalize('NFC').toLowerCase().trim() : fold(w)); // câu có dấu thì so có dấu ("cho" ≠ "chó")
    const f = words.map(key);
    const keep = words.map(() => true);
    const drop = (list) => {
      const sorted = list.map(key).sort((a, b) => b.length - a.length);
      for (let i = 0; i < words.length; i++) {
        if (!keep[i] || (i > 0 && f[i - 1] === 'con')) continue; // chữ ngay sau "con" là chủ thể ("con voi" không phải từ nối "với")
        for (const w of sorted) { const n = w.split(' ').length; if (f.slice(i, i + n).join(' ') === w && keep.slice(i, i + n).every(Boolean)) { for (let j = i; j < i + n; j++) keep[j] = false; break; } }
      }
    };
    const colors = [];
    const sortedC = COLORS.slice().sort((a, b) => b[0].length - a[0].length);
    for (let i = 0; i < words.length; i++) {
      for (const [w, hex] of sortedC) {
        const fw = key(w); const n = fw.split(' ').length;
        if (keep[i] && f.slice(i, i + n).join(' ') === fw) { colors.push({hex, bg: i > 0 && fold(f[i - 1]) === 'nen'}); for (let j = i; j < i + n; j++) keep[j] = false; break; }
      }
    }
    drop(NOISE);
    const left = words.filter((_, i) => keep[i]);
    const conIdx = words.findIndex((w, i) => fold(w) === 'con' && keep[i + 1]);
    let subject = left.join(' ');
    if (conIdx >= 0) { const rest = []; for (let j = conIdx + 1; j < words.length && keep[j]; j++) rest.push(words[j]); subject = 'con ' + rest.join(' '); }
    if (subject.length === 1) { const i = words.indexOf(subject); if (i > 0 && fold(words[i - 1]) === 'cai') subject = 'cái ' + subject; } // "cái ô"
    subject = subject.replace(/^con\s+con\s+/, 'con ').trim().slice(0, 40);
    const core = /^(con|cai|chiec)\s/.test(fold(subject)) ? subject.split(' ').slice(1).join(' ') : subject;
    return {subject, core, colors};
  }
  const isProtected = (t) => { const s = ' ' + fold(t) + ' '; return PROTECTED.some((p) => s.includes(' ' + fold(p) + ' ')); };
  function findPicto(text, list) {
    const s = ' ' + fold(text) + ' '; let best = null;
    for (const p of list || PICTO) for (const a of p.aliases) { const fa = fold(a); if (fa.replace(/ /g, '').length >= 2 && s.includes(' ' + fa + ' ') && (!best || fa.length > best[0])) best = [fa.length, p, fa]; }
    return best ? {p: best[1], alias: best[2]} : null;
  }

  /* ---------- 2. Kho đã học (thợ duyệt trên máy này) ---------- */
  const loadMem = () => { try { return JSON.parse(localStorage.getItem(MEMKEY) || '[]'); } catch (e) { return []; } };
  const saveMem = (m) => { try { localStorage.setItem(MEMKEY, JSON.stringify(m.slice(-60))); } catch (e) { /* bỏ qua */ } };
  function lookup(text) {
    const r = recognize(text); const keys = [r.subject, r.core].map(fold).filter(Boolean);
    return loadMem().slice().reverse().find((m) => m.aliases.some((a) => keys.includes(fold(a)))) || null;
  }

  /* ---------- 3. Lưới ---------- */
  function parseRows(rows) {
    const clean = rows.map((r) => String(r).replace(/\s+$/, '')).filter((r) => r.trim());
    if (!clean.length) throw new Error('Lưới rỗng');
    const w = Math.max(...clean.map((r) => r.length));
    return trim(clean.map((r) => Array.from({length: w}, (_, x) => { const ch = r[x] || '.'; return ch === '#' || ch === '1' ? 1 : ch === '+' || ch === '2' ? 2 : 0; })));
  }
  function trim(g) {
    let y0 = g.length, y1 = -1, x0 = Infinity, x1 = -1;
    g.forEach((row, y) => row.forEach((v, x) => { if (v) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); } }));
    if (y1 < 0) throw new Error('Lưới không có mũi họa tiết nào');
    return g.slice(y0, y1 + 1).map((r) => r.slice(x0, x1 + 1));
  }

  /* ---------- 4. Tự sửa (bản JS của engine/motif_draw.py) ---------- */
  function fit(g, P) {
    const h = g.length, w = g[0].length; if (Math.max(h, w) <= P.max) return [g, null];
    const k = P.max / Math.max(h, w); const nh = Math.max(3, Math.round(h * k)), nw = Math.max(3, Math.round(w * k));
    const out = Array.from({length: nh}, (_, y) => Array.from({length: nw}, (_, x) => g[Math.min(h - 1, Math.floor((y + 0.5) * h / nh))][Math.min(w - 1, Math.floor((x + 0.5) * w / nw))]));
    return [out, 'Thu hình ' + w + '×' + h + ' về ' + nw + '×' + nh + ' mũi'];
  }
  function cleanSpecks(g) {
    const a = clone(g); let n = 0; const H = g.length, W = g[0].length;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!g[y][x]) continue; let c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const v = (g[y + dy] || [])[x + dx]; if (v) c++; }
      if (c === 1) { a[y][x] = 0; n++; }
    }
    return [a, n];
  }
  function limitRowColors(g, k) {
    const a = clone(g); let n = 0;
    a.forEach((row) => {
      for (;;) {
        const cnt = new Map(); row.forEach((v) => cnt.set(v, (cnt.get(v) || 0) + 1));
        if (cnt.size <= k) break;
        const drop = [...cnt.entries()].filter(([v]) => v !== 0).sort((p, q) => p[1] - q[1] || p[0] - q[0])[0][0];
        const to = drop !== 1 && cnt.has(1) ? 1 : 0;
        row.forEach((v, x) => { if (v === drop) { row[x] = to; n++; } });
      }
    });
    return [a, n];
  }
  const pad = (g) => { const W = g[0].length + 2 * MARGIN[1]; const z = () => Array(W).fill(0); return [...Array.from({length: MARGIN[0]}, z), ...g.map((r) => [...Array(MARGIN[1]).fill(0), ...r, ...Array(MARGIN[1]).fill(0)]), ...Array.from({length: MARGIN[0]}, z)]; };
  function rowGaps(row, c, lim) {
    const w = row.length; const pos = []; row.forEach((v, x) => { if (v === c) pos.push(x); });
    const out = []; pos.forEach((p, i) => { const nx = i === pos.length - 1 ? pos[0] + w : pos[i + 1]; const gap = nx - p - 1; if (gap > lim) out.push([p + 1, gap]); });
    return out;
  }
  function tieDown(g, lim) {
    const a = clone(g); let added = 0; const W = a[0].length;
    const safe = (row, x, c) => { const old = row[x]; if (old === c) return true; const b = rowGaps(row, old, lim).length; row[x] = c; const ok = rowGaps(row, old, lim).length <= b; row[x] = old; return ok; };
    a.forEach((row, y) => {
      for (let guard = 0; guard < 4 * W; guard++) {
        let gp = null; for (const c of [...new Set(row)].sort()) { const gs = rowGaps(row, c, lim); if (gs.length) { gp = [c, gs[0]]; break; } }
        if (!gp) break;
        const [c, [start, gap]] = gp; let prev = start - 1; const end = start + gap;
        while (end - prev - 1 > lim) {
          let far = Math.min(prev + lim + 1, end - 1) - (lim > 1 ? y % 2 : 0); far = Math.max(far, prev + 1);
          let pick = null;
          for (let x = far; x > prev; x--) if ((c < 2 || row[x % W] !== 0) && safe(row, x % W, c)) { pick = x; break; }
          if (pick == null) for (let x = far; x > prev; x--) if (safe(row, x % W, c)) { pick = x; break; }
          if (pick == null) pick = far;
          row[pick % W] = c; added++; prev = pick;
        }
      }
    });
    return [a, added];
  }
  function maxFloat(g) { let m = 0; g.forEach((row) => new Set(row).forEach((c) => rowGaps(row, c, -1).forEach(([, gap]) => { m = Math.max(m, gap); }))); return m; }
  function checks(g, gauge, style) {
    const P = PROFILE[gauge]; const mf = maxFloat(g); const worst = Math.max(...g.map((r) => new Set(r).size));
    const items = [
      {k: 'Float ≤ ' + P.lmax + ' mũi', ok: mf <= P.lmax, v: 'dài nhất ' + mf + ', ngưỡng tạm chờ xưởng'},
      {k: '≤ ' + P.colors + ' màu mỗi hàng', ok: worst <= P.colors, v: 'nhiều nhất ' + worst},
      {k: 'Khổ hợp ' + gauge, ok: style === 'cu' ? Math.max(g.length, g[0].length) <= P.max + 2 * MARGIN[1] : g[0].length <= P.max + 2 * MARGIN[1] && g.length <= Math.round(P.max * ASPECT[gauge]) + 2 * MARGIN[0], v: g[0].length + ' kim × ' + g.length + ' hàng'},
    ];
    return {ok: items.every((i) => i.ok), items, maxFloat: mf};
  }
  function repair(cells, gauge, nColors) {
    const P = PROFILE[gauge] || PROFILE['12G']; const fixes = [];
    let g = trim(cells); let n; let note;
    if ((nColors || 2) <= 2 && g.some((r) => r.includes(2))) { g = g.map((r) => r.map((v) => (v === 2 ? 0 : v))); fixes.push('Sợi phụ thành lỗ nền (khối 2 màu)'); }
    [g, note] = fit(g, P); if (note) fixes.push(note);
    [g, n] = cleanSpecks(g); if (n) fixes.push('Bỏ ' + n + ' mũi lẻ');
    [g, n] = limitRowColors(g, P.colors); if (n) fixes.push('Đổi ' + n + ' mũi cho đủ ≤ ' + P.colors + ' màu mỗi hàng');
    g = pad(trim(g));
    [g, n] = tieDown(g, P.lmax); if (n) fixes.push('Thêm ' + n + ' mũi đỡ sợi cho float ≤ ' + P.lmax + ' mũi');
    return {cells: g, fixes, checks: checks(g, gauge, 'cu')};
  }
  /** Tự sửa cho lưới đổ từ khối: khổ và tỉ lệ đã đúng, chỉ bỏ mũi lẻ, thêm nền, rải mũi đỡ. */
  function finish(cells, gauge) {
    const P = PROFILE[gauge] || PROFILE['12G']; const fixes = ['Vẽ theo tỉ lệ vải: ' + cells[0].length + ' kim × ' + cells.length + ' hàng']; let g = cells; let n; let extra;
    [g, n] = cleanSpecks(g); if (n) fixes.push('Bỏ ' + n + ' mũi lẻ');
    g = pad(trim(g));
    [g, n] = tieEven(g, P.lmax); [g, extra] = tieDown(g, P.lmax); // tieDown là lưới an toàn, thường không phải thêm gì
    if (n + extra) fixes.push('Rải đều ' + (n + extra) + ' mũi đỡ sợi, tránh mép hình, cho float ≤ ' + P.lmax + ' mũi');
    return {cells: g, fixes, checks: checks(g, gauge)};
  }

  /* ---------- 4b. Vẽ bằng hình khối (cách mới, đang thử) ----------
     Hình tả bằng khối trên khung vuông 100 x 100 theo kích thước THẬT của vải (y đi xuống), rồi mới đổ ra lưới mũi:
       ['e',cx,cy,rx,ry,góc]  bầu dục      ['p',[x,y,...]]  đa giác      ['c',[x,y,...]]  khối cong kín qua các điểm
       ['l',dày,[x,y,...]]    nét gấp khúc  ['s',dày,[x,y,...]]  nét cong
     Thêm '-' trước tên khối ('-e', '-l'...) là khoét thành nền (mắt, vân, khe). sym: tự soi gương qua x = 50.
     Một mũi dệt rộng hơn cao (mật độ hàng / mật độ kim = 1,43), nên lưới cần nhiều hàng hơn kim để hình không bị bẹt. */
  const ASPECT = {'7G': 40 / 28, '12G': 67 / 47}; // density_per_10cm trong presets/machines.json, số tạm chờ xưởng
  const OPS = ['e', 'p', 'c', 'l', 's'];
  function curve(pts, closed) { // Catmull-Rom qua các điểm
    const n = pts.length; const at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]); const out = [];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      for (let k = 0; k < 8; k++) {
        const t = k / 8; const f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
        out.push([f(0), f(1)]);
      }
    }
    if (!closed) out.push(pts[n - 1]);
    return out;
  }
  /** Khối thô (từ model hoặc danh sách dựng sẵn) thành [{cut, line, inside(x,y,minW), box}]; sai khuôn thì ném lỗi. */
  function readShapes(shapes, sym) {
    if (!Array.isArray(shapes) || !shapes.length || shapes.length > 60) throw new Error('Danh sách khối không hợp lệ');
    const num = (v) => { if (typeof v !== 'number' || !Number.isFinite(v) || Math.abs(v) > 400) throw new Error('Tọa độ khối không hợp lệ'); return v; };
    const pairs = (a, min) => { if (!Array.isArray(a) || a.length < 2 * min || a.length % 2 || a.length > 160) throw new Error('Điểm của khối không hợp lệ'); const o = []; for (let i = 0; i < a.length; i += 2) o.push([num(a[i]), num(a[i + 1])]); return o; };
    const one = (s, mir) => {
      const op = String(s[0]); const cut = op[0] === '-'; const k = cut ? op.slice(1) : op; const mx = (x) => (mir ? 100 - x : x);
      if (!OPS.includes(k)) throw new Error('Khối lạ: ' + op.slice(0, 12));
      if (k === 'e') {
        const cx = mx(num(s[1])), cy = num(s[2]), rx = num(s[3]), ry = num(s[4]), r = (s[5] ? num(s[5]) : 0) * Math.PI / 180 * (mir ? -1 : 1);
        if (rx <= 0 || ry <= 0) throw new Error('Bầu dục không hợp lệ');
        const c = Math.cos(r), n = Math.sin(r); const ex = Math.hypot(rx * c, ry * n), ey = Math.hypot(rx * n, ry * c);
        return {cut, line: false, box: [cx - ex, cy - ey, cx + ex, cy + ey], inside: (x, y) => { const u = (x - cx) * c + (y - cy) * n, v = -(x - cx) * n + (y - cy) * c; return (u / rx) ** 2 + (v / ry) ** 2 <= 1; }};
      }
      const line = k === 'l' || k === 's'; let pts = pairs(line ? s[2] : s[1], line ? 2 : 3).map(([x, y]) => [mx(x), y]);
      if (k === 'c' || k === 's') pts = curve(pts, k === 'c');
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); const h = line ? Math.abs(num(s[1])) / 2 : 0;
      const box = [Math.min(...xs) - h, Math.min(...ys) - h, Math.max(...xs) + h, Math.max(...ys) + h];
      if (!line) return {cut, line, box, inside: (x, y) => { let r = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) r = !r; } return r; }};
      return {cut, line, box, inside: (x, y, minW) => { const lim = Math.max(h, minW / 2) ** 2; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; const dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); if ((ax + t * dx - x) ** 2 + (ay + t * dy - y) ** 2 <= lim) return true; } return false; }};
    };
    return shapes.flatMap((s) => { if (!Array.isArray(s)) throw new Error('Khối không hợp lệ'); return sym ? [one(s, false), one(s, true)] : [one(s, false)]; });
  }
  /** Đổ khối ra lưới mũi vừa khổ cỡ kim, đúng tỉ lệ vải. */
  function rasterize(shapes, sym, gauge, scale) {
    const P = PROFILE[gauge] || PROFILE['12G'], A = ASPECT[gauge] || ASPECT['12G']; const S = readShapes(shapes, sym); const add = S.filter((s) => !s.cut);
    if (!add.length) throw new Error('Hình không có khối nào');
    const bx = [0, 1].map((i) => Math.min(...add.map((s) => s.box[i]))).concat([2, 3].map((i) => Math.max(...add.map((s) => s.box[i]))));
    const bw = bx[2] - bx[0], bh = bx[3] - bx[1]; if (bw < 2 || bh < 2) throw new Error('Hình quá nhỏ');
    const u = Math.max(bw, bh) / (P.max * (scale || 1)); // bề rộng một mũi tính theo đơn vị khung
    let W = Math.max(3, Math.round(bw / u)); if (sym && W % 2 === 0) W += W < P.max ? 1 : -1;
    const v = u / A; const H = Math.max(3, Math.round(bh / v));
    const x0 = (bx[0] + bx[2]) / 2 - W * u / 2, y0 = (bx[1] + bx[3]) / 2 - H * v / 2; const N = 5;
    const sub = new Uint8Array(W * H * N * N);
    S.forEach((s) => {
      const snap = s.cut || s.line; let best = [0, -1]; let hit = false;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const cx = x0 + x * u, cy = y0 + y * v; if (cx > s.box[2] + u || cx + u < s.box[0] - u || cy > s.box[3] + u || cy + v < s.box[1] - u) continue;
        const o = (y * W + x) * N * N; let n = 0; const on = [];
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (s.inside(cx + (i + 0.5) / N * u, cy + (j + 0.5) / N * v, u)) { n++; on.push(o + j * N + i); }
        if (!snap) { on.forEach((q) => { sub[q] = 1; }); continue; }
        if (n > best[0]) best = [n, o];
        if (n >= N * N / 2) { hit = true; sub.fill(s.cut ? 0 : 1, o, o + N * N); }
      }
      if (snap && !hit && best[1] >= 0) sub.fill(s.cut ? 0 : 1, best[1], best[1] + N * N); // chi tiết nhỏ (mắt) luôn còn ít nhất một mũi
    });
    return trim(Array.from({length: H}, (_, y) => Array.from({length: W}, (_, x) => { let n = 0; const o = (y * W + x) * N * N; for (let i = 0; i < N * N; i++) n += sub[o + i]; return n >= N * N / 2 ? 1 : 0; })));
  }
  /** Mũi đỡ sợi rải đều: vẫn ≤ lim mỗi đoạn trôi, nhưng chấm tránh mép hình và tránh dính nhau, hình đối xứng thì chấm đối xứng. */
  function tieEven(g, lim) {
    const H = g.length, W = g[0].length, a = clone(g); const at = (m, y, x) => (y < 0 || y >= H ? 0 : m[y][((x % W) + W) % W]);
    const symAll = g.every((r) => r.every((v, x) => v === r[W - 1 - x]));
    const tie = g.map((r) => r.map(() => 0));
    const runs = []; g.forEach((r, y) => {
      if (new Set(r).size < 2) return; const st = r.findIndex((v, x) => v !== r[(x - 1 + W) % W]);
      for (let i = 0; i < W;) { const s = (st + i) % W; let n = 1; while (i + n < W && r[(s + n) % W] === r[s]) n++; if (n > lim) runs.push({y, s, n, v: r[s]}); i += n; }
    });
    const seam = (R) => R.s + R.n > W; // nền giữa hai hình cạnh nhau: rải so le tự do
    const mid = (R) => !seam(R) && 2 * R.s + R.n === W; // đoạn nằm giữa trục: tự nó đối xứng
    const cost = (R, k) => { // k: 1..n trong đoạn
      const x = R.s + k - 1; let c = 10;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (!dy && !dx) continue; const near = Math.max(Math.abs(dy), Math.abs(dx)) === 1; const yy = R.y + dy;
        if (yy >= 0 && yy < H && at(g, yy, x + dx) !== R.v) c += near ? 14 : 5; // sát mép hình: làm méo nét
        if (at(tie, yy, x + dx)) c += near ? 16 : (dx === 0 ? 7 : 2); // dính chấm khác
      }
      return c;
    };
    const solve = (R) => {
      const n = R.n, half = symAll && mid(R); const last = half ? Math.floor((n + 1) / 2) : n;
      const D = Array(last + 1).fill(Infinity), from = Array(last + 1).fill(0); D[0] = 0; let end = [Infinity, 0];
      for (let k = 1; k <= last; k++) {
        const own = half && 2 * k !== n + 1 ? 2 * cost(R, k) : cost(R, k);
        for (let p = Math.max(0, k - lim - 1); p < k; p++) { const c = D[p] + own + (p && k - p < 4 ? 12 : 0); if (c < D[k]) { D[k] = c; from[k] = p; } }
        const gap = half ? n + 1 - 2 * k : n + 1 - k; if (gap <= lim + 1 && D[k] + (half && gap > 0 && gap < 4 ? 12 : 0) < end[0]) end = [D[k], k];
      }
      const out = []; for (let k = end[1]; k > 0; k = from[k]) { out.push(k); if (half && 2 * k !== n + 1) out.push(n + 1 - k); }
      return out;
    };
    for (let it = 0; it < 4; it++) runs.forEach((R) => {
      if (symAll && !seam(R) && R.s + (R.n - 1) / 2 > (W - 1) / 2) return; // nửa phải lấy gương của nửa trái
      const put = (val, ks) => ks.forEach((k) => { const x = (R.s + k - 1) % W; tie[R.y][x] = val; if (symAll && !seam(R)) tie[R.y][W - 1 - x] = val; });
      put(0, Array.from({length: R.n}, (_, i) => i + 1)); put(1, solve(R));
    });
    let added = 0; tie.forEach((r, y) => r.forEach((t, x) => { if (t) { a[y][x] = g[y][x] ? 0 : 1; added++; } }));
    return [a, added];
  }

  /* ---------- 5. Vẽ bằng model (Claude qua quyền sample của trang) ---------- */
  let samplerP = null;
  const sampler = () => { if (!samplerP) samplerP = (window.claude && typeof window.claude.use === 'function') ? window.claude.use('sample').catch(() => null) : Promise.resolve(null); return samplerP; };
  async function fromModel(subject, gauge, signal) {
    const sample = await sampler(); if (!sample) return {skip: 'Trang chưa được gọi model'};
    const P = PROFILE[gauge];
    const prompt = 'Bạn thiết kế họa tiết cho áo len dệt kim phẳng 2 màu. Chủ thể: "' + subject + '".\n' +
      'Tả hình bằng các khối trên khung vuông 100 x 100 (x sang phải, y đi XUỐNG), hình chiếm gần hết khung.\n' +
      'Trả về DUY NHẤT một JSON: {"refuse": bool, "reason": "", "name_vi": "tên tiếng Việt có dấu", "name_en": "tên tiếng Anh", "sym": bool, "shapes": [...]}.\n' +
      'Mỗi khối là một mảng: ["e",cx,cy,rx,ry,góc] bầu dục; ["p",[x,y,...]] đa giác; ["c",[x,y,...]] khối cong kín qua các điểm; ["l",dày,[x,y,...]] nét gấp khúc; ["s",dày,[x,y,...]] nét cong. ' +
      'Thêm "-" trước tên khối ("-e", "-l", "-s"...) để khoét thành nền. Khối sau đè khối trước.\n' +
      'Lưới dệt chỉ rộng ' + P.max + ' mũi, một mũi rộng khoảng ' + Math.round(100 / P.max) + ' đơn vị: nét và khe dày ít nhất ' + Math.round(110 / P.max) + ', mắt bán kính ít nhất ' + Math.round(105 / P.max) + '.\n' +
      'Cách vẽ: chọn dáng dễ nhận nhất (con vật bốn chân nhìn nghiêng; mặt, côn trùng, đồ vật cân đối nhìn thẳng và đặt sym=true, khi đó chỉ tả nửa trái, máy tự soi gương qua x=50). ' +
      'Phóng to nét đặc trưng (tai thỏ, vòi voi, mai rùa). Các phần dính liền nhau thành một bóng khối. Thân lớn thì khoét 1 đến 4 vân hoặc khe theo đúng cấu tạo thật. 5 đến 16 khối. Không chữ.\n' +
      'Ví dụ con cá: {"refuse":false,"reason":"","name_vi":"con cá","name_en":"fish","sym":false,"shapes":' + JSON.stringify(SHAPES.find((x) => x.id === 'ca').shapes) + '}\n' +
      'Nếu chủ thể là nhân vật hoạt hình, logo hay thương hiệu có bản quyền thì refuse=true và shapes rỗng.';
    let v;
    try { v = await sample.json(prompt, {modelTier: 'default', signal}); } catch (e) {
      if (e && e.code === 'not_granted') return {skip: 'Chưa cho phép trang gọi Claude'};
      if (e && e.code === 'rate_limited') return {skip: 'Claude báo hết lượt, thử lại sau'};
      return {skip: 'Model không trả lời'};
    }
    if (!v || typeof v !== 'object') return {skip: 'Model trả sai định dạng'};
    if (v.refuse) return {refused: String(v.reason || 'Model từ chối vẽ chủ thể này')};
    let cells; try { cells = rasterize(v.shapes, v.sym === true, gauge); } catch (e) { return {skip: 'Hình model trả về chưa đúng khuôn (' + e.message + ')'}; }
    const fill = cells.flat().filter(Boolean).length / (cells.length * cells[0].length);
    if (cells.length < 4 || cells[0].length < 4 || fill < 0.12 || fill > 0.9) return {skip: 'Hình model vẽ quá nhỏ hoặc gần kín ô'};
    return {cells, name_vi: String(v.name_vi || ''), name_en: String(v.name_en || '')};
  }

  /* ---------- Vẽ: kho → model → hình dựng sẵn ---------- */
  async function drawFull(raw, opts) {
    const o = opts || {}; const gauge = PROFILE[o.gauge] ? o.gauge : '12G';
    const rec = recognize(raw); const steps = []; const old = o.style === 'cu'; const lib = old ? PICTO : SHAPES; // 'cu': cách vẽ trước 22/12, giữ để so
    const bg = (rec.colors.find((c) => c.bg) || {}).hex; const fg = (rec.colors.find((c) => !c.bg) || {}).hex;
    const colors = (o.colors && o.colors.length ? o.colors.slice() : [bg || '#efe6d2', fg || '#1f3a5f']).concat(['#efe6d2', '#1f3a5f', '#b3362f']).slice(0, 3);
    const make = (p) => (old ? parseRows(p.rows) : rasterize(p.shapes, p.sym, gauge));
    const out = {style: old ? 'cu' : 'moi', subject: rec.subject, core: rec.core, gauge, colors, via: null, steps, fixes: [], notes: []};
    steps.push({k: 'Nhận diện', v: rec.subject ? 'chủ thể "' + rec.subject + '"' : 'chưa thấy chủ thể'});
    if (!rec.subject) { out.message = 'Chưa thấy chủ thể để vẽ (ví dụ: con rùa, quả táo).'; return out; }
    if (isProtected(rec.subject)) { out.refused = true; out.message = 'Không tự vẽ nhân vật, logo hay thương hiệu có bản quyền. Dùng hình khách có giấy phép (tải ảnh lên).'; return out; }
    const mem = old ? null : lookup(raw);
    steps.push({k: 'Tìm kho', v: mem ? 'có "' + mem.name + '" (thợ đã duyệt)' : 'kho chưa có'});
    if (mem) { Object.assign(out, {via: 'kho', cells: mem.cells, colors: mem.colors, label: 'synthetic_draft', checks: checks(mem.cells, gauge), aliases: mem.aliases, message: 'Kho đã có "' + mem.name + '", không vẽ lại.'}); return out; }
    let cells = null; let meta = {};
    const hit = findPicto(rec.subject, lib) || findPicto(rec.core, lib);
    const full = hit && [fold(rec.subject), fold(rec.core)].includes(hit.alias);
    if (full && !o.preferModel) { cells = make(hit.p); meta = {name_vi: hit.p.name}; out.via = 'dung_san'; }
    if (!cells && !old && o.useModel !== false) {
      if (o.onStage) o.onStage('Đang nhờ Claude vẽ…');
      const m = await fromModel(rec.subject, gauge, o.signal);
      if (m.refused) { out.refused = true; out.message = 'Model không vẽ: ' + m.refused; steps.push({k: 'Vẽ', v: 'model từ chối'}); return out; }
      if (m.cells) { cells = m.cells; meta = m; out.via = 'claude'; } else if (m.skip) out.notes.push(m.skip);
    }
    if (!cells && hit) {
      cells = make(hit.p); meta = {name_vi: hit.p.name}; out.via = 'dung_san';
      if (!full) { out.partial = hit.p.name; out.notes.push('Chưa có hình "' + rec.core + '", dùng tạm hình "' + hit.p.name + '"'); }
    }
    steps.push({k: 'Vẽ', v: out.via === 'claude' ? 'Claude vẽ lưới ' + cells[0].length + '×' + cells.length : out.via === 'dung_san' ? 'hình dựng sẵn (offline)' : 'không vẽ được'});
    if (!cells) { out.message = 'Chưa vẽ được "' + rec.subject + '": hình dựng sẵn chưa có' + (out.notes.length ? ' và ' + out.notes[0].toLowerCase() : '') + '. Bật model (Ollama, Gemini) hoặc tải ảnh lên.'; return out; }
    const r = old ? repair(cells, gauge, o.nColors || 2) : finish(cells, gauge);
    Object.assign(out, {cells: r.cells, fixes: r.fixes, checks: r.checks, label: 'external_unverified',
      aliases: [...new Set(out.partial ? [rec.subject, rec.core] : [rec.subject, rec.core, meta.name_vi, meta.name_en].filter(Boolean))],
      message: (out.via === 'claude' ? 'Bộ não tự vẽ' : 'Hình dựng sẵn') + ' "' + rec.subject + '": chưa dệt thử, thợ duyệt thì vào kho.'});
    steps.push({k: 'Tự sửa', v: r.fixes.length ? r.fixes.length + ' bước' : 'không cần'});
    steps.push({k: 'Bộ kiểm', v: r.checks.ok ? 'đạt' : 'chưa đạt'});
    return out;
  }
  function approve(res, extra) {
    if (!res || !res.cells || res.via === 'kho') return null;
    const c = {cells: res.cells, checks: checks(res.cells, res.gauge, res.style)}; if (!c.checks.ok) return null; // kiểm lại, lưu đúng lưới thợ vừa xem
    const entry = {name: res.subject, aliases: [...new Set([...(res.aliases || []), ...(extra || [])])], cells: c.cells, colors: res.colors, gauge: res.gauge, via: res.via, label: 'synthetic_draft', at: new Date().toISOString()};
    const m = loadMem().filter((x) => fold(x.name) !== fold(entry.name)); m.push(entry); saveMem(m); return entry;
  }

  /* ---------- Hiển thị ---------- */
  function paint(cv, cells, colors, rep, gauge) {
    const A = ASPECT[gauge] || ASPECT['12G']; // vẽ ô theo tỉ lệ mũi thật: rộng hơn cao
    const R = rep || [3, 2]; const H = cells.length * R[1], W = cells[0].length * R[0];
    const cs = Math.max(3, Math.floor(Math.min(460 / W, 340 * A / H))); const ch = cs / A; cv.width = W * cs; cv.height = Math.round(H * ch); const ctx = cv.getContext('2d');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      ctx.fillStyle = colors[cells[y % cells.length][x % cells[0].length]] || colors[1];
      ctx.fillRect(x * cs, Math.round(y * ch), cs, Math.ceil(ch));
      if (cs >= 5) { ctx.strokeStyle = 'rgba(0,0,0,.07)'; ctx.strokeRect(x * cs + 0.5, Math.round(y * ch) + 0.5, cs - 1, Math.max(1, Math.round(ch) - 1)); }
    }
    ctx.strokeStyle = 'rgba(179,54,47,.55)'; ctx.setLineDash([4, 3]); ctx.strokeRect(0.5, 0.5, cells[0].length * cs - 1, cells.length * ch - 1);
  }
  const VIA = {kho: 'Kho (thợ đã duyệt)', claude: 'Claude vẽ', dung_san: 'Hình dựng sẵn'};
  async function mount(el, raw, opts) {
    const o = opts || {}; const id = (el.__kdw = (el.__kdw || 0) + 1);
    el.innerHTML = '<div class="kdw-res"><div class="kdw-wait">Đang nhận diện…</div></div>';
    const res = await drawFull(raw, {...o, onStage: (t) => { if (el.__kdw === id) { const w = el.querySelector('.kdw-wait'); if (w) w.textContent = t; } }});
    if (el.__kdw !== id) return res;
    const steps = '<ol class="kdw-steps">' + res.steps.map((s) => '<li><b>' + esc(s.k) + '</b> ' + esc(s.v) + '</li>').join('') + '</ol>';
    if (!res.cells) {
      el.innerHTML = '<div class="kdw-res">' + steps + '<p class="kdw-msg ' + (res.refused ? 'bad' : 'warn') + '">' + esc(res.message) + '</p>' +
        (res.style === 'cu' ? '<button type="button" class="btn sm kdw-old">Về cách vẽ mới</button>' : '') + '</div>';
      const back = el.querySelector('.kdw-old'); if (back) back.addEventListener('click', () => mount(el, raw, {...o, style: 'moi'}));
      return res;
    }
    const ck = res.checks.items.map((i) => '<li class="' + (i.ok ? 'ok' : 'bad') + '"><i></i>' + esc(i.k) + '<small>' + esc(i.v) + '</small></li>').join('');
    const fx = res.fixes.length ? '<ul class="kdw-fix">' + res.fixes.map((f) => '<li>' + esc(f) + '</li>').join('') + '</ul>' : '';
    el.innerHTML = '<div class="kdw-res">' + steps + '<div class="kdw-grid"><div><canvas class="kdw-cv" aria-label="Lưới mũi tự vẽ, lặp 3 x 2"></canvas>' +
      '<div class="kdw-sub">' + res.cells[0].length + ' kim × ' + res.cells.length + ' hàng · khung đỏ là một khối · lặp 3 × 2 · đúng tỉ lệ vải (số tạm)</div></div><div>' +
      '<div class="kdw-via">' + esc(VIA[res.via] || '') + '</div><ul class="kdw-ck">' + ck + '</ul>' + fx +
      '<div class="kdw-label l-' + res.label + '">' + esc(LBL[res.label]) + '<small>' + res.label + '</small></div>' +
      '<div class="kdw-gate ' + (res.label === 'synthetic_draft' && res.checks.ok ? 'ok' : 'bad') + '">' + (res.label === 'synthetic_draft' && res.checks.ok ? 'Cho xuất .DAT kèm cảnh báo chưa dệt thử' : 'Khóa xuất .DAT tới khi thợ duyệt') + '</div>' +
      '<div class="kdw-act">' + (res.via !== 'kho' ? '<button type="button" class="btn sm pri kdw-ok"' + (res.checks.ok ? '' : ' disabled') + '>Thợ duyệt → vào kho</button>' : '') +
      '<button type="button" class="btn sm kdw-again">Nhờ Claude vẽ lại</button>' +
      '<button type="button" class="btn sm kdw-old">' + (res.style === 'cu' ? 'Về cách vẽ mới' : 'Xem cách vẽ cũ') + '</button></div>' +
      '<p class="kdw-msg">' + esc(res.message) + (res.notes.length ? ' <small>' + esc(res.notes.join(' · ')) + '</small>' : '') + '</p></div></div></div>';
    paint(el.querySelector('.kdw-cv'), res.cells, res.colors, null, res.gauge);
    const ok = el.querySelector('.kdw-ok');
    if (ok) ok.addEventListener('click', () => { const e = approve(res); if (e) { ok.disabled = true; ok.textContent = 'Đã vào kho · gõ lại sẽ tìm thấy'; if (o.onApprove) o.onApprove(e); document.dispatchEvent(new CustomEvent('knitdraw:approved', {detail: e})); } });
    el.querySelector('.kdw-again').addEventListener('click', () => mount(el, raw, {...o, preferModel: true, style: 'moi'}));
    el.querySelector('.kdw-old').addEventListener('click', () => mount(el, raw, {...o, preferModel: false, style: res.style === 'cu' ? 'moi' : 'cu'}));
    return res;
  }

  /** Giao kèo với tab (brain.js): {cells, colors, name, label} hoặc null khi không vẽ được. */
  async function draw(query, opts) {
    const r = await drawFull(query, opts);
    if (!r.cells) return null;
    return {cells: r.cells, colors: r.colors, name: r.subject, label: r.label, via: r.via, fixes: r.fixes, checks: r.checks, notes: r.notes, message: r.message};
  }

  window.KnitDraw = Object.freeze({recognize, lookup, draw, drawFull, approve, repair, rasterize, finish, mount, paint, pictograms: () => SHAPES.map((p) => p.name),
    canModel: async () => Boolean(await sampler())});

  /* ---------- Thẻ thử trong tab Bộ não AI ---------- */
  const CSS = '.kd #brain .kd-draw .kdw-in{display:flex;gap:8px;flex-wrap:wrap}.kd #brain .kd-draw .kdw-q{flex:1;min-width:180px;font:inherit;font-size:15px;padding:9px 12px;border:1px solid var(--color-border-line);border-radius:10px;background:var(--color-bg);color:var(--color-fg)}' +
    '.kd #brain .kd-draw select{font:inherit;border:1px solid var(--color-border-line);border-radius:10px;background:var(--color-bg);color:var(--color-fg);padding:0 8px}' +
    '.kd #brain .kd-draw .kdw-exs{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px}.kd #brain .kd-draw .kdw-ex{font:inherit;font-size:12px;padding:3px 10px;border-radius:999px;border:1px solid var(--color-border-line);background:var(--color-bg);color:var(--color-fg-muted);cursor:pointer}' +
    '.kd #brain .kd-draw .kdw-steps{display:flex;flex-wrap:wrap;gap:6px 18px;list-style:none;padding:0;margin:0 0 10px;font-size:12.5px;color:var(--color-fg-muted)}.kd #brain .kd-draw .kdw-steps b{color:var(--color-fg);font-weight:600}' +
    '.kd #brain .kd-draw .kdw-grid{display:grid;grid-template-columns:minmax(0,auto) minmax(220px,1fr);gap:16px;align-items:start}@media (max-width:720px){.kd #brain .kd-draw .kdw-grid{grid-template-columns:1fr}}' +
    '.kd #brain .kd-draw .kdw-cv{max-width:100%;border-radius:8px;border:1px solid var(--color-border-line);image-rendering:pixelated}.kd #brain .kd-draw .kdw-sub,.kd #brain .kd-draw .kdw-note{font-size:12px;color:var(--color-fg-muted)}' +
    '.kd #brain .kd-draw .kdw-via{font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:var(--color-fg-muted);margin-bottom:6px}' +
    '.kd #brain .kd-draw .kdw-ck,.kd #brain .kd-draw .kdw-fix{list-style:none;padding:0;margin:0 0 8px;font-size:13px}.kd #brain .kd-draw .kdw-ck li{display:flex;gap:6px;align-items:baseline;flex-wrap:wrap;margin:3px 0}' +
    '.kd #brain .kd-draw .kdw-ck i{width:8px;height:8px;border-radius:50%;background:var(--color-ok);flex:none}.kd #brain .kd-draw .kdw-ck .bad i{background:var(--color-bad)}.kd #brain .kd-draw .kdw-ck small{color:var(--color-fg-muted);flex-basis:100%;padding-left:14px}' +
    '.kd #brain .kd-draw .kdw-fix li{font-size:12px;color:var(--color-fg-muted);padding-left:14px;position:relative}.kd #brain .kd-draw .kdw-fix li::before{content:"↻";position:absolute;left:0}' +
    '.kd #brain .kd-draw .kdw-label{font-weight:600;color:var(--color-warn);margin:6px 0}.kd #brain .kd-draw .kdw-label.l-synthetic_draft{color:var(--color-ok)}.kd #brain .kd-draw .kdw-label small{display:block;font:400 11px ui-monospace,monospace;color:var(--color-fg-muted)}' +
    '.kd #brain .kd-draw .kdw-gate{font-size:12.5px;padding:6px 10px;border-radius:8px;margin:6px 0;background:color-mix(in srgb,var(--color-bad) 12%,transparent)}.kd #brain .kd-draw .kdw-gate.ok{background:color-mix(in srgb,var(--color-ok) 14%,transparent)}' +
    '.kd #brain .kd-draw .kdw-act{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.kd #brain .kd-draw .kdw-msg{font-size:13px;margin:6px 0 0}.kd #brain .kd-draw .kdw-msg.warn{color:var(--color-warn)}.kd #brain .kd-draw .kdw-msg.bad{color:var(--color-bad)}.kd #brain .kd-draw .kdw-msg small{color:var(--color-fg-muted)}' +
    '.kd #brain .kd-draw .kdw-wait{font-size:13px;color:var(--color-fg-muted)}.kd #brain .kd-draw .kdw-mem{font-size:12px;color:var(--color-fg-muted)}';
  function card() {
    const brain = document.getElementById('brain'); if (!brain || brain.querySelector('.kd-draw')) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const c = document.createElement('div'); c.className = 'card kd-draw';
    c.innerHTML = '<h3>Tự vẽ khi kho chưa có <span class="mute">thử nghiệm</span></h3>' +
      '<p class="kdw-note">Gõ con vật, đồ vật kho chưa có. Bộ não nhận diện chủ thể, tìm kho, nhờ Claude vẽ lưới mũi (không có model thì dùng ' + SHAPES.length + ' hình dựng sẵn), tự sửa cho qua bộ kiểm, gắn nhãn chưa dệt thử. Thợ duyệt thì vào kho với từ vừa gõ.</p>' +
      '<div class="kdw-in"><input class="kdw-q" type="text" maxlength="120" placeholder="Ví dụ: con rùa" aria-label="Chủ thể cần vẽ"><select class="kdw-g" aria-label="Cỡ kim"><option>12G</option><option>7G</option></select><button type="button" class="btn pri kdw-run">Vẽ</button></div>' +
      '<div class="kdw-exs">' + ['con rùa', 'con khủng long', 'con cá voi', 'tuần lộc đỏ nền kem', 'quả táo', 'cây xương rồng'].map((t) => '<button type="button" class="kdw-ex">' + t + '</button>').join('') + '</div>' +
      '<div class="kdw-out" aria-live="polite"></div><div class="kdw-mem"></div>';
    const lab = brain.querySelector('.bn-lab'); if (lab && lab.nextSibling) brain.insertBefore(c, lab.nextSibling); else brain.appendChild(c);
    const out = c.querySelector('.kdw-out'); const q = c.querySelector('.kdw-q'); const g = c.querySelector('.kdw-g');
    const memLine = () => { const m = loadMem(); c.querySelector('.kdw-mem').textContent = m.length ? 'Kho tự vẽ đã duyệt (máy này): ' + m.map((x) => x.name).join(', ') : ''; };
    const go = (t, gauge) => { if (t) q.value = t; if (gauge) g.value = gauge; if (q.value.trim()) mount(out, q.value.trim(), {gauge: g.value, onApprove: memLine}); };
    c.querySelector('.kdw-run').addEventListener('click', () => go());
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    c.addEventListener('click', (e) => { const b = e.target.closest('.kdw-ex'); if (b) go(b.textContent); });
    memLine();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', card); else card();
})();
