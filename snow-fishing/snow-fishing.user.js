// ==UserScript==
// @name         摸鱼 · 等待钓鱼
// @namespace    kedou
// @version      0.3.0
// @description  等 AI 生成时在顶栏钓两竿：抛竿、咬钩、收线、来回溜鱼；浮层可拖动，鱼获进图鉴。
// @author       kedou
// @icon         lucide:Fish
// @snow-target  client
// @match        snow://client/*
// @snow-view    *
// @snow-scope   global
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// ==/UserScript==

/* Species art direction. Each row explicitly selects anatomy, markings and natural palette.
 * Colors: back / flank / belly / fins. Rendering stays code-native pixel art.
 */
(function(root){
const rows=[
// 00–19 · reef fish
['clown','clown','26252a 644837 e6b35c e8ad3d',27,15,'round','黑褐色背部、橙黄腹部和白色横带，圆润的鳍带着深色边缘。'],
['tang','palette','132c88 2367df 67b7f3 f6cb3d',29,17,'fork','蓝色侧扁身体上有醒目的黑色调色板状纹路，尾鳍是明亮的黄色。'],
['tang','plain','ae771d edca3f f9e58a efcd3e',23,21,'fork','高高的背鳍与臀鳍撑起近似圆盘的轮廓，尖吻和一身黄色很醒目。'],
['butterfly','three','9f8e56 e4db9a f7edc9 d3b858',24,20,'fan','身体侧扁，深色横带跨过浅色体侧，小嘴向前突出。'],
['butterfly','mask','b18725 f5d348 f9e7a2 e4bd3f',23,20,'fan','黄色的高身形配上黑白脸，细长的管状吻部探向前方。'],
['anthias','plain','b84452 ed8965 f8cf9d d77b98',27,12,'lyre','纤细的橙粉色身体与舒展的尾鳍，让海金鱼像一片漂动的花瓣。'],
['damsel','plain','205d9a 379bdd a3dcec 4f9ad4',23,12,'fork','小巧的纺锤形身体泛着蓝色光泽，尾鳍分叉。'],
['damsel','five','777955 c6c786 f3e6b8 d2b769',24,15,'fork','浅色的身体上竖着深色条带，背鳍低而连续。'],
['wrasse','maze','34686b 64b9a2 b6d6a1 df9c84',32,12,'round','修长身体、厚实嘴唇和流动的彩色细纹，是隆头鱼的识别线索。'],
['wrasse','cleaner','294958 bbdde3 f1ece0 78b6cf',35,8,'round','黑色纵带从吻部一直延伸到尾端，蓝白色背腹衬出细长轮廓。'],
['clown','ocellaris','9c421d f28c31 fbd090 ee942e',25,14,'round','橙色身体上有三道黑边白带，尾鳍圆圆的。'],
['angel','flame','a52f29 ef633d f2b64a 3f69b4',25,18,'round','橘红色体侧带着黑色短条纹，鳍的后缘点缀着蓝色。'],
['angel','emperor','244b91 3b76ab b0d7cc e3c653',29,21,'round','成鱼的蓝黄细线沿身体横向延伸，眼部覆着深色面罩。'],
['angel','six','51615a d9cc9e f3e7ba b3c7b5',27,22,'round','六道深色条带竖穿浅色的高身形，尾鳍短而圆。'],
['angel','beauty','302c80 785ab1 e99b64 4760bd',25,19,'round','蓝紫色背部包围橙色腹侧，细纹与深蓝鳍边相互衬托。'],
['damsel','plain','326f84 68c6bc b8ead3 74b9af',24,13,'fork','青蓝色鳞片带着柔和的绿色反光，尾鳍呈小巧的剪刀形。'],
['butterfly','eyespot','8a8c74 e4dfb2 f7edcf ddc66d',24,20,'fan','尾柄前的大眼斑像另一只眼睛，真正的眼睛藏在深色竖带里。'],
['butterfly','chevron','7b8b86 e8e5c6 f9efcb e8c751',25,20,'fan','浅色体侧的斜纹交织成人字形，后半身带着暖黄色。'],
['batfish','bat','7f8173 c4c7b0 f0e6c3 bba85c',21,20,'fan','背鳍和臀鳍向上下高高延伸，身体像一片宽大的银色叶子。'],
['banner','banner','726949 e6dcaa fff1c4 ecc448',23,21,'fan','黑白相间的高身形，背鳍拖出一条细长的白色旗带。'],
// 20–39 · coastal fish
['silver','dots','366a76 9bbec3 e2e7d6 a1b4ae',34,10,'fork','蓝绿色背部与银白腹部之间，体侧散布着一列小黑点。'],
['silver','stripe','447d8b a6c8ce f1ede1 97b9bf',36,8,'fork','身体细长，银色纵带沿体侧闪光，嘴部稍向前伸。'],
['silver','mackerel','294f69 76a7b3 dce2d2 819fa1',33,12,'fork','蓝绿色背部布满深色波浪纹，流线身体连着分叉尾鳍。'],
['silver','scutes','346b7a 98bec6 e7e9d8 d0bc76',34,11,'fork','细长的尾柄前排列着硬鳞，银色体侧带有淡淡的黄光。'],
['silver','lines','506c75 9fafb1 dce0d0 8b9c92',33,12,'fork','钝圆的头部、两段背鳍和几道细长纵线，构成朴素的银灰外形。'],
['pomfret','plain','657f90 b8c9d2 e8e9dd 93b3c0',24,22,'fork','身体像一枚银色菱形，长长的背鳍与臀鳍向后收尖。'],
['pomfret','plain','738976 bac6a1 f3e3ab dab755',26,19,'fork','银绿的体侧配金黄色鳍，尾柄细，尾鳍深深分叉。'],
['bass','gold','8a814e d6bd70 f4e1a2 c6a54b',32,13,'fan','金黄色腹侧与灰金色背部相接，背鳍前段带有短短的硬棘。'],
['bass','spots','4b6870 9aaeb0 e0dec9 8f9b85',32,14,'fan','银灰色身体上散着细小斑点，背鳍棘立起时像一排小锯齿。'],
['bream','bluedots','a85759 d79086 f1d4b7 cd8d76',29,18,'fork','粉红色的高身形上点缀浅蓝小斑点，额头微微隆起。'],
['bream','lines','434e59 85969b d0d3c4 75898a',28,18,'fork','深银灰色侧扁身体、连续的硬棘背鳍，体侧隐约有细纹。'],
['grouper','spots','635b43 ac9f76 ded0a4 92895e',32,17,'round','嘴巴宽厚，身体粗壮，大小不一的褐色斑点散落在鳞片上。'],
['bream','plain','a44846 dc7b69 f3bea0 c26756',30,16,'fork','从背部的深红到腹部的浅红，尖头和硬棘背鳍勾出利落轮廓。'],
['tuna','bellylines','294c67 83a8b6 e1dfcb 7e9f9f',34,14,'crescent','背部深蓝，银色腹侧有几道深色纵纹，尾鳍像弯月。'],
['mahi','dots','22726b 7abd72 f3da60 499b92',37,14,'fork','额头陡而高，长背鳍几乎铺满背部，身体由蓝绿渐变为金黄。'],
['flying','plain','355f7d 8ec0cf dceadf a1ccce',32,9,'fork','修长的银蓝身体旁展开宽大的胸鳍，像一对透明的小翅膀。'],
['silver','plain','497484 b2cdd1 f1eee0 9bb8bd',33,11,'fork','侧扁而修长的银色身体，背脊带蓝绿色，尾鳍分叉明显。'],
['silver','stripe','34566f 97b4bd e9e5cd 8ca0a4',39,7,'fork','长而窄的身体像一把小刀，深色背脊和银白腹侧分界清晰。'],
['needle','plain','386779 9abfc4 e5e6c9 94af94',37,6,'fork','上下颌都拉成细长的针形，背鳍和臀鳍集中在靠近尾部的位置。'],
['barracuda','bars','436a72 9cbabd e2e3ca 809c8e',37,9,'fork','尖长头部连着修长身体，深色短条纹沿着银灰色体侧排列。'],
// 40–59 · bottom dwellers
['cuttle','waves','74544b b89478 edd2aa ba9c86',25,16,'none','宽扁的外套膜两侧有一圈波浪形鳍，短腕围在头部前方。'],
['squid','plain','915e62 d3a5a3 f2dcd0 cdb1be',21,27,'none','尖长的外套膜顶端带菱形鳍，头部下方伸出长短不同的腕足。'],
['octopus','speckles','854d43 c58e73 efc7a1 b87968',19,17,'none','圆圆的头部下伸出八条柔软的腕，浅色吸盘沿腕内侧排列。'],
['octopus','coconut','463a34 93765b d1b493 725643',17,16,'none','棕褐色身体带深浅斑驳，细长腕足在下方卷起。'],
['goby','bars','7b795b d0bc8b f2dfb4 b49f73',32,11,'round','大头贴近海底，身体带横向斑带，两片背鳍分开竖起。'],
['mudskipper','speckles','626e54 aeb18c e2d5a5 9b995e',32,11,'round','两只眼睛高高凸在头顶，胸鳍像撑在身体两侧的小胳膊。'],
['catfish','stripe','333d3e 777f70 e4daba 727d66',35,10,'eel','身体前部粗、后部细，浅色纵纹与嘴边细须十分醒目。'],
['garden','spots','6b6954 d0ccb0 eee4c9 b6b699',15,27,'none','细长身体直立弯曲，浅色皮肤上布着深色斑点。'],
['eel','mottled','5e613d a4aa69 dbd29b 8b955b',41,10,'eel','没有明显的胸鳍，长长的背鳍顺着蛇形身体一直延伸到尾端。'],
['lion','lion','693c3c c78a71 ebd9b2 d0a38e',24,15,'fan','红褐与乳白相间的条纹，长棘背鳍和扇形胸鳍向四周展开。'],
['puffer','spines','857b4f c9bc81 efe4bc b7a56f',23,21,'fan','圆鼓鼓的身体覆着小刺，大眼睛旁是一张小嘴。'],
['box','dots','a78627 e6c756 f7e6a4 e8d788',25,17,'fan','身体像一个有棱角的小盒子，黄色体表点缀深色圆斑。'],
['horse','ribs','8c6944 d1ae65 f0d29a c7a46a',16,25,'none','马一样的头部连着弯曲颈部，环状骨板与卷曲尾巴构成独特轮廓。'],
['dragon','ribs','76673e b4a967 e2d7a0 9eae75',34,12,'none','细长的吻部与躯干像一段海草，身体覆着一节节骨板。'],
['gurnard','plain','914a42 cc8976 f0c6a1 4b969c',30,13,'fan','红色身体配宽大的蓝绿胸鳍，胸鳍下还有几根细长的鳍条。'],
['flat','mottled','65563b a99368 d7bf91 95845a',31,17,'fan','扁平的椭圆身体覆着沙地般斑纹，两只眼睛挨在同一侧。'],
['flat','spots','595e40 9ba170 d7ce97 8e9661',34,16,'fan','宽大的扁平身体上有深色斑点，背鳍和臀鳍沿体缘延伸。'],
['sole','mottled','71593e b09466 d7bd89 a38d61',35,12,'point','像一片细长的舌头，身体从圆头渐渐收向尾尖。'],
['sole','dots','5f6452 a5a58b d6d1b0 90977a',30,15,'point','身体扁平而柔长，小眼睛靠在头部一侧，体缘围着连续的细鳍。'],
['frog','mottled','977331 d1b269 e8d79c bbaa6b',23,20,'round','身体短胖，嘴巴很大，胸鳍像小脚，头顶伸出一根诱饵竿。'],
// 60–79 · ocean fish
['tuna','yellowfin','24495f 6ba5b3 e0e4cf f1cb43',35,15,'crescent','流线身体后方排列着黄色小离鳍，背鳍和臀鳍细长而弯曲。'],
['tuna','finlets','24394f 7294a8 d9ded1 879b9c',36,17,'crescent','粗壮的纺锤形身体、深蓝背部和月牙尾鳍，是远洋游泳者的轮廓。'],
['tuna','longfin','2c5069 88aebb e3e4d4 a5bac1',34,14,'crescent','一对格外修长的胸鳍向后伸，几乎触到尾柄前方。'],
['bill','plain','304968 779bb3 d7dcd0 6b88a0',31,12,'crescent','上颌延长成扁而直的剑状，背鳍高耸，尾鳍深深分叉。'],
['sail','sail','2f4266 6f9ebd c4dce0 3b6893',30,10,'crescent','巨大的帆状背鳍带着斑点，细长的吻部向前伸出。'],
['bill','bars','2b496d 70a2be d3dfd9 477399',32,13,'crescent','钴蓝背部与浅色竖纹相映，长枪状吻和高背鳍让轮廓更锐利。'],
['sunfish','speckles','657a84 aabfc1 e0dfc6 829a9b',23,24,'none','身体高而短，尾端像被截平，上下各伸出一片高高的鳍。'],
['opah','dots','4c718a b5b5bf e6cfbc d77659',24,23,'crescent','圆盘状的银蓝身体散着浅色小点，红橙色鳍像暖色花瓣。'],
['ribbon','ribbon','617b89 bbcad0 eeebe0 c35b58',45,7,'point','银亮身体像长缎带，红色背鳍沿背部延伸，头顶鳍条高高竖起。'],
['sturgeon','scutes','4d656b 94a7a6 d1d3bd 829492',36,12,'shark','长吻下垂着细须，几列骨板沿身体排列，尾鳍上下不对称。'],
['paddle','scutes','516d7b 9aafb7 dbdfcf 869da4',30,11,'shark','细长吻部向前突出，背部灰蓝，身体后方的尾鳍上叶较长。'],
['hammer','plain','50666e 93afb4 dce2d4 7f9ea6',35,12,'shark','宽宽的锤形头部向两侧展开，流线身体配高背鳍。'],
['shark','leopard','716c4a b9ad79 e5d9b3 a9a070',36,13,'shark','黄褐色身体覆着深色斑点，尾巴很长，头部宽而钝。'],
['whaleshark','whale','354e66 648798 bac8c4 658390',38,15,'shark','宽扁的大头连着粗壮身体，白色斑点与短纹在背部排列。'],
['shark','basking','4c605f 8a9f94 d1d5bc 82988d',37,15,'shark','身体粗壮，头侧的鳃裂很长，大嘴占据头部前端。'],
['manta','plain','263b48 4f6c78 bdcdc9 597887',36,23,'none','两翼像宽大的披风，头部前方卷着两片头鳍，细尾拖在身后。'],
['ray','spots','3c525d 718996 c5d0c8 728b93',32,21,'none','菱形胸鳍像展开的翅膀，背上散着浅色点，尾巴又细又长。'],
['electric','mottled','706448 a99b72 dbd1a9 a29473',27,22,'none','身体圆盘状，尾部粗短，体表是沙褐色的斑驳纹理。'],
['saw','plain','5c746c 9aafa0 d2dcc0 8da795',29,13,'shark','扁平身体前方伸出长长的锯状吻，两侧排着齿状突起。'],
['shark','sixgill','3d5355 7c9896 c0cdc0 728b88',38,13,'shark','钝圆的头部后有六条鳃裂，唯一的背鳍靠近身体后方。'],
// 80–99 · distinctive real animals
['angler','plain','413d4d 82777f bbb09f 7b737d',26,20,'fan','圆胖身体配一张宽嘴，细长的诱饵竿从头顶弯向前方。'],
['silver','lights','344e63 7d9da8 cbd4c9 829eaa',29,11,'fork','银色侧面与深色背部之间，腹侧排着一串细小的发光点。'],
['viper','lights','35444f 859aa0 d3d5c4 8b9b9d',34,10,'fork','修长身体前端张着大嘴，细长獠牙相互交错，腹侧点着微光。'],
['fang','teeth','443f40 96887a cabba1 8d7c66',26,17,'fork','厚实头部几乎占去半个身体，大嘴里的长牙格外显眼。'],
['gulper','plain','292e42 545c73 a3a1b0 636a82',39,12,'eel','巨大的囊状嘴部与细长鞭状尾巴形成强烈对比。'],
['viper','barbel','372e40 72566b b296a1 825d78',36,10,'eel','细长的深色身体、宽嘴和下巴上的细长须，勾出深海住客的轮廓。'],
['barreleye','plain','3f5551 839c8b c5cdb0 769c8b',27,15,'fan','透明感的圆顶头部里藏着两枚绿色管状眼，身体短而厚。'],
['blob','plain','ac7c7c dbafac f0d1c0 c69794',27,17,'round','柔软的粉灰色身体、圆钝头部与小尾巴，保留水下鱼形的轮廓。'],
['hatchet','lights','506776 a6bdc7 e5e8d9 9eafb6',23,19,'fork','胸腹部向下鼓成斧刃形，银色体侧下缘排列着微小光点。'],
['coelacanth','speckles','2e526d 698b9c b9c9c4 5c7e91',31,17,'trilobe','粗壮的蓝灰身体带浅斑，多片肉质鳍和三叶状尾端很特别。'],
['nautilus','shell','a66f49 e9d5af f5ecd3 c08962',23,23,'none','乳白螺旋壳上有棕色条带，许多短触手从壳口伸出。'],
['isopod','armor','696576 a5a0b2 dad1cd 91869a',30,17,'none','椭圆身体覆着一节节甲壳，两侧排着短足，前端伸着触角。'],
['vampire','web','582937 9a4657 d8928f 9c536b',22,22,'none','深红身体下的腕间连着蹼，展开时像一把暗红色小伞。'],
['dumbo','plain','997584 d0a7b6 f0d4cd c497ae',19,19,'none','圆润身体两旁长着耳朵般的鳍，下方的短腕轻轻展开。'],
['squid','glass','638d9d b9d4d7 e5f0e9 a6cdd7',17,25,'none','纤细外套膜带透明的蓝色边缘，两只眼睛像悬在水中的小珠子。'],
['cuttle','flamboyant','633648 bd6a88 f0dcaa d1a758',23,16,'none','宽扁的外套膜上交错着紫褐、乳白与黄色斑块，腕尖带红色。'],
['blanket','web','653d69 bd82a8 f1c0bd b47cac',23,22,'none','长长的腕间薄膜像一条展开的彩色毯子，边缘柔软起伏。'],
['leafy','ribs','797140 b5b774 e8dea9 a6aa68',28,21,'none','身上长着叶片一样的附肢，细吻、弯颈和长尾藏进海草般的轮廓。'],
['mandarin','mandarin','285974 58a797 d9c777 ed9855',27,14,'round','蓝绿底色上绕着橘色曲线，宽大的鳍像彩色的小扇子。'],
['napoleon','maze','326b70 75aea0 c1d7b1 7aaf9a',30,20,'round','额头高高隆起，嘴唇厚实，蓝绿色体侧绕着细密的波纹。']
];
const designs=rows.map(([form,mark,colors,w,h,tail,description],id)=>({id,form,mark,colors:colors.split(' ').map(c=>'#'+c),w,h,tail,description}));
if(typeof module!=='undefined')module.exports=designs;else root.FishDesigns=designs;
})(typeof window==='undefined'?globalThis:window);

(function(root){
const groups=[
['近岸来信',1, ['小丑鱼','蓝唐王鱼','黄高鳍刺尾鱼','三带蝴蝶鱼','镊口鱼','海金鱼','青魔鱼','雀鲷','隆头鱼','清洁鱼','公子小丑鱼','火焰神仙鱼','皇帝神仙鱼','六带神仙鱼','珊瑚美人','蓝绿光鳃鱼','四眼蝴蝶鱼','人字蝶鱼','长鳍燕鱼','角镰鱼']],
['潮汐漫游',2,['沙丁鱼','凤尾鱼','鲭鱼','竹荚鱼','鲻鱼','银鲳鱼','金鲳鱼','黄花鱼','海鲈鱼','真鲷','黑鲷','石斑鱼','红笛鲷','鲣鱼','鲯鳅','飞鱼','鲱鱼','秋刀鱼','针鱼','梭鱼']],
['礁石邻居',3,['乌贼','剑尖鱿鱼','普通章鱼','椰子章鱼','条纹虾虎鱼','弹涂鱼','鳗鲶','花园鳗','海鳝','狮子鱼','刺鲀','箱鲀','海马','海龙','红娘鱼','比目鱼','牙鲆','舌鳎','鳎鱼','躄鱼']],
['远洋旅人',4,['黄鳍金枪鱼','蓝鳍金枪鱼','长鳍金枪鱼','剑鱼','旗鱼','蓝枪鱼','翻车鱼','月鱼','皇带鱼','鲟鱼','白鲟','锤头鲨','豹纹鲨','鲸鲨','姥鲨','蝠鲼','鹰鳐','电鳐','锯鳐','六鳃鲨']],
['深蓝秘藏',5,['鮟鱇鱼','灯笼鱼','蝰鱼','尖牙鱼','吞噬鳗','巨口鱼','管眼鱼','水滴鱼','银斧鱼','腔棘鱼','鹦鹉螺','大王具足虫','吸血鬼乌贼','小飞象章鱼','玻璃鱿鱼','火焰乌贼','毯子章鱼','叶海龙','麒麟鱼','苏眉鱼']]
];
const designs=typeof module!=='undefined'?require('./fish-designs'):root.FishDesigns;
const fish=groups.flatMap(([habitat,rarity,names],g)=>names.map((name,i)=>{
const id=g*20+i,d=designs[id];return {id,name,habitat,rarity,color:d.colors[1],shape:d.form,base:Math.round(12*Math.pow(2.5,rarity-1)*(1+i/20)),length:Math.round((g+1)*9+i*2+8),description:d.description};
}));
const expansion=[];
fish.push(...expansion.map(f=>({id:f.id,name:f.name,habitat:f.habitat,rarity:f.rarity,color:f.colors[1],shape:f.form,base:Math.round(12*Math.pow(2.5,f.rarity-1)*(1+(f.id%20)/20)),length:f.length,description:f.description,legendary:f.legendary})));
// Per-species weights: legends are ten times rarer than a deep-blue species.
const rarityWeights=[50,28,14,6,2,.2];
const traits=[{id:'normal',name:'普通',mult:1,color:'#9bacad',weight:72},{id:'alternate',name:'异色',mult:2.5,color:'#aa86bb',weight:16},{id:'glow',name:'荧光',mult:4,color:'#7e9fc7',weight:8},{id:'prism',name:'炫彩',mult:8,color:'#bc91a7',weight:4}];
function weighted(items,weights,rng){let n=rng()*weights.reduce((a,b)=>a+b,0);return items.find((_,i)=>(n-=weights[i])<0)||items.at(-1)}
function catchFish(rng=Math.random,now=Date.now()){const f=weighted(fish,fish.map(f=>rarityWeights[f.rarity-1]),rng);const t=weighted(traits,traits.map(t=>t.weight),rng);const scale=.55+rng()*1.25;return {id:requireId(now,rng),species:f.id,trait:t.id,length:Math.round(f.length*scale*10)/10,weight:Math.round(50*Math.pow(scale,3)),value:Math.round(f.base*t.mult*scale*scale),time:now};}
function requireId(now,rng){return now.toString(36)+'-'+rng().toString(36).slice(2,12)}
function delay(min,max,rng=Math.random){return (min+rng()*(max-min))*60000}
// Old saves keep their original catch records; infer missing grams from their size.
function catchWeight(c){if(Number.isFinite(c.weight)&&c.weight>0)return c.weight;const f=fish[c.species];return Math.max(1,Math.round(50*Math.pow((c.length||f.length)/f.length,3)))}
// Cube-root scaling represents volume while leaving room for fins and glow.
function displayScale(c){return Math.max(.22,Math.min(.92,.52*Math.cbrt(catchWeight(c)/50)))}
const api={fish,traits,rarityWeights,catchFish,delay,catchWeight,displayScale};if(typeof module!=='undefined')module.exports=api;else root.Sea=api;
})(typeof window==='undefined'?globalThis:window);

(function(root){
const sprites=new Map();
function sprite(f,trait,frame=0){
const key=`${f.id}:${trait}:${frame}`;if(sprites.has(key))return sprites.get(key);
const a=document.createElement('canvas');a.width=128;a.height=80;const c=a.getContext('2d',{willReadFrequently:true});c.translate(64,40);
const d=FishDesigns[f.id], [back,side,belly,fin]=d.colors, ink='#182c39';const {w,h,form,mark}=d;
const wave=Math.sin(frame*Math.PI/2);const grad=(top,bottom,y=-h,z=h)=>{const g=c.createLinearGradient(0,y,0,z);g.addColorStop(0,top);g.addColorStop(.45,side);g.addColorStop(1,bottom);return g};
const bodyFill=grad(back,belly);
function path(points){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()}
function poly(points,color,outline=true){path(points);c.fillStyle=color;c.fill();if(outline){c.strokeStyle=ink;c.lineWidth=1.2;c.stroke()}}
function ellipse(x,y,rx,ry,color,outline=false){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();if(outline){c.strokeStyle=ink;c.lineWidth=1.1;c.stroke()}}
function line(points,color,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke()}
function curve(points,color,width=1){c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i+=3)c.bezierCurveTo(...points[i],...points[i+1],...points[i+2]);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke()}
function eye(x,y,r=2.5){ellipse(x,y,r+1,r+1,'#d8cfaa');ellipse(x+.5,y,r,r,ink);c.fillStyle='#f6f8e3';c.fillRect(Math.round(x),Math.round(y-r+1),1,1)}
function finShape(points,color=fin){poly(points,color);const origin=points[0];for(let i=1;i<points.length-1;i++){line([origin,points[i]],'#e6e3bc55',.7)}}
function spots(color,count=30,rx=w,ry=h){for(let i=0;i<count;i++){const x=((i*37+f.id*13)%101)/101*rx*2-rx,y=((i*23+f.id*7)%79)/79*ry*2-ry;ellipse(x,y,mark==='whale'?1:1.3,mark==='whale'?.8:1,color)}}
function markings(){
if(['clown','ocellaris'].includes(mark)){for(const [x,width] of (mark==='clown'?[[w*.52,5],[-w*.22,6],[-w*.89,3]]:[[w*.55,5],[-w*.15,7],[-w*.83,4]])){poly([[x-2,-h-2],[x+width,-h-2],[x+width+1,h+2],[x-1,h+2],[x+1,2]],'#faf2d9');}}
if(mark==='palette'){poly([[-w,-4],[-w*.7,-h*.7],[0,-h*.83],[w*.6,-h*.5],[w*.73,-2],[w*.35,1],[-w*.15,-2],[-w*.65,h*.45],[-w*.9,h*.2],[-w*.46,-2]],'#152647',false);ellipse(-4,-7,9,3,'#397deb');}
if(['three','five','six','bars','flame','bat','banner'].includes(mark)){const n={three:3,five:5,six:6,flame:5,bat:2,banner:2,bars:6}[mark];for(let i=0;i<n;i++){const x=-w+i*w*2/n+4;poly([[x,-h-4],[x+4,-h-4],[x+1,h+4],[x-3,h+4]],mark==='flame'?'#4a302e':'#333f44',false)}}
if(['stripe','cleaner','lines','bellylines','emperor'].includes(mark)){let count=mark==='emperor'?8:mark==='lines'||mark==='bellylines'?4:1;for(let i=0;i<count;i++){const y=count===1?0:-h*.6+i*h*1.5/count;curve([[-w-2,y],[-10,y+1],[15,y-2],[w+3,y]],mark==='emperor'?'#eddb76':mark==='cleaner'?'#1b2c38':'#496d7888',mark==='cleaner'?5:1.3)}}
if(['mackerel','waves','maze','mandarin','chevron','beauty'].includes(mark)){for(let i=0;i<9;i++){let x=-w+i*7;curve([[x,-h],[x-6,-h/3],[x+7,0],[x-2,h]],mark==='mandarin'?'#efa356':mark==='beauty'?'#e3a365':mark==='maze'?'#407779':'#37535b',mark==='mandarin'?2.5:1.2);if(mark==='mandarin')curve([[x+2,-h],[x-4,-h/3],[x+9,0],[x,h]],'#1765a2',1)}}
if(['dots','spots','speckles','mottled','leopard','bluedots','whale','coconut'].includes(mark)){spots(mark==='whale'||mark==='bluedots'?'#c5e8d8':mark==='speckles'?'#e5d6ab99':'#4e594c',mark==='whale'?55:32);if(mark==='mottled')spots('#695f4166',17)}
if(mark==='eyespot'){ellipse(-w*.55,0,7,7,'#f5ecd2');ellipse(-w*.55,0,5,5,'#303e42');line([[w*.65,-h],[w*.5,h]],'#3e4540',4)}
if(mark==='mask'||mark==='emperor'){poly([[w*.55,-h],[w+1,-h],[w+1,-1],[w*.48,0]],'#2a353d',false)}
if(mark==='scutes'){for(let i=0;i<9;i++){let x=-w+3+i*6;poly([[x,1],[x+3,-1],[x+5,1],[x+2,3]],'#e0dfbb',false)}}
if(mark==='gold'){line([[-w,5],[w*.7,4]],'#f3cd62',2)}
if(mark==='lights'){for(let i=0;i<10;i++)ellipse(-w+4+i*w*.17,h*.7,1,1,'#bbecdd')}
if(mark==='flamboyant'){for(let i=0;i<5;i++){const x=-w+i*10;poly([[x,-h],[x+6,-h],[x+2,h],[x-4,h]],i%2?'#eadfae':'#a64272',false)}}
}
function standard(){
// Different species have different back curves, jaws, tail shapes and fin placement.
let dorsal=['angel','batfish','banner'].includes(form)?18:['tuna','bill'].includes(form)?14:form==='sail'?25:form==='butterfly'||form==='tang'?8:6;
if(form==='mahi')dorsal=8;
const tailX=-w-15+wave*2;
if(d.tail==='round'){ellipse(-w-7+wave,0,9,8,fin,true);poly([[-w+3,-3],[-w-8,-5],[-w-8,5],[-w+3,3]],fin,false);for(let j=-1;j<=1;j++)line([[-w+2,0],[-w-13,j*5]],'#f4e5b344',.7)}else if(d.tail==='fan'){finShape([[-w+3,-3],[tailX+4,-10],[tailX,-7],[tailX,7],[tailX+4,10],[-w+3,3]])}
else if(d.tail==='crescent'){finShape([[-w+2,-2],[tailX-2,-19],[tailX+4,-7],[-w-4,0],[tailX+4,7],[tailX-2,19],[-w+2,2]])}
else if(d.tail==='shark'){finShape([[-w+3,-2],[tailX-4,-20],[tailX+1,-5],[-w-5,1],[tailX,12],[-w+3,4]])}
else if(d.tail==='trilobe'){finShape([[-w+4,-3],[tailX,-13],[tailX-2,-5],[tailX-9,0],[tailX-2,5],[tailX,13],[-w+4,3]])}
else{finShape([[-w+4,-3],[tailX,-13+wave],[tailX+4,0],[tailX,13+wave],[-w+4,3]])}
if(form==='mahi'||form==='wrasse'){finShape([[-w+3,-h*.55],[-w,-h-4],[w*.6,-h-dorsal],[w*.7,-h*.45]])}
else if(form==='sail'){finShape([[-w+2,-h*.6],[-w,-h-18],[-w*.4,-h-22],[w*.3,-h-20],[w*.6,-h*.5]],'#385e86');for(let i=0;i<8;i++)line([[-w+i*6,-h*.7],[-w+i*6,-h-17]],'#89b7cf',.8)}
else if(form==='clown'){finShape([[-w*.8,-h*.5],[-w*.65,-h-2],[-w*.3,-h-5],[w*.15,-h-4],[w*.45,-h*.7]])}else{finShape([[-w*.8,-h*.5],[-w*.6,-h-dorsal*.7],[0,-h-dorsal],[w*.4,-h*.8]],mark==='palette'?'#3579d5':fin)}
finShape([[-w*.65,h*.5],[-w*.5,h+(form==='batfish'?16:7)],[w*.35,h*.65]],mark==='palette'?'#387bd8':fin);
if(['bass','bream','grouper','goby'].includes(form))for(let i=0;i<8;i++)finShape([[-w*.65+i*5,-h*.75],[-w*.7+i*5,-h-5-(i%2)*3],[-w*.4+i*5,-h*.75]]);
if(form==='banner')curve([[0,-h],[0,-h-9],[-12,-h-16],[-23,-h-15]],'#f5eccb',2);
if(['flying','gurnard'].includes(form)){finShape([[w*.35,-2],[-12,-30],[-40,-19],[-18,4]],'#63999e');finShape([[w*.35,4],[-12,29],[-40,19],[-16,3]],form==='gurnard'?'#599d9d':'#8eb7b8')}
const high=['butterfly','angel','tang','batfish','banner','pomfret','opah'].includes(form);
let pts=high?[[-w,0],[-w*.6,-h*.8],[-w*.1,-h],[w*.45,-h*.78],[w*.72,-h*.4],[w,0],[w*.73,h*.45],[w*.15,h],[-w*.5,h*.8]]:[[-w,0],[-w*.62,-h*.65],[-w*.1,-h],[w*.5,-h*.7],[w*.82,-h*.35],[w,0],[w*.87,h*.35],[w*.35,h*.8],[-w*.25,h*.85],[-w*.7,h*.4]];
if(form==='clown')pts=[[-w,0],[-w*.85,-h*.45],[-w*.5,-h*.85],[0,-h],[w*.45,-h*.8],[w*.78,-h*.4],[w,0],[w*.94,h*.2],[w*.6,h*.65],[w*.1,h*.9],[-w*.45,h*.75],[-w*.85,h*.3]];
if(form==='mahi')pts=[[-w,0],[-w*.7,-h*.6],[w*.4,-h],[w*.75,-h],[w*.93,-h*.5],[w,2],[w*.7,h*.5],[-w*.2,h*.5]];
if(form==='napoleon')pts=[[-w,0],[-w*.5,-h*.7],[0,-h],[w*.55,-h-4],[w*.8,-h*.7],[w*.7,-h*.15],[w+2,1],[w+1,5],[w*.7,6],[w*.25,h],[-w*.55,h*.65]];
poly(pts,bodyFill);c.save();path(pts);c.clip();markings();line([[-w*.5,-h*.4],[0,-h*.65],[w*.3,-h*.4]],'#f5efce44');c.restore();
if(['bill','sail','needle','paddle','barracuda'].includes(form)){const len=form==='barracuda'?5:form==='needle'?18:23;poly([[w*.78,-3],[w+len,-4],[w+len,form==='needle'?-1:-3],[w*.84,2]],side)}
if(['butterfly','banner'].includes(form)){poly([[w*.72,-4],[w+(f.id===4?12:5),0],[w+(f.id===4?12:5),2],[w*.7,5]],side)}
const ex=w*.66,ey=-h*.24;eye(ex,ey,form==='silver'?2:2.5);curve([[w*.42,-h*.42],[w*.3,-1],[w*.35,h*.35],[w*.5,h*.5]],back,1);line([[w-4,3],[w,2]],ink);
finShape([[w*.3,2],[w*.04+wave*2,h*.7],[-w*.2,6],[w*.23,0]],fin);
if(['tuna','bill','sail'].includes(form))for(let i=0;i<5;i++){const x=-w+3+i*4;poly([[x,-3-i],[x+2,-7-i],[x+4,-4-i]],fin,false);poly([[x,3+i],[x+2,7+i],[x+4,4+i]],fin,false)}
if(mark==='yellowfin'){finShape([[1,-h],[-7,-h-15],[-8,-h*.5]]);finShape([[0,h],[-8,h+12],[-7,h*.5]])}
if(mark==='longfin')finShape([[w*.3,1],[-w*.85,h+7],[-w*.2,3]],'#8cabb8');
if(form==='mandarin')finShape([[w*.2,3],[-10,h+9],[-18,h],[0,4]],'#e8a35a');
}
if(['cuttle','squid'].includes(form)){
const squid=form==='squid';c.translate(squid?0:-4,squid?-4:0);
if(squid){finShape([[0,-28],[-20,-7],[-8,1],[8,1],[20,-7]],fin);poly([[0,-30],[-9,-18],[-10,5],[-5,12],[5,12],[10,5],[9,-18]],bodyFill)}else{for(let i=0;i<12;i++){ellipse(-24+i*4,-9-Math.sin(i+frame)*2,4,4,fin);ellipse(-24+i*4,9+Math.sin(i+frame)*2,4,4,fin)}ellipse(-3,0,25,13,bodyFill,true)}
c.save();if(squid){path([[0,-30],[-9,-18],[-10,5],[10,5],[9,-18]])}else{c.beginPath();c.ellipse(-3,0,24,12,0,0,7)}c.clip();markings();c.restore();
for(let i=0;i<8;i++){const x=squid?-8+i*2:17;const y=squid?9:-9+i*2.5;curve(squid?[[x,y],[x+wave*2,y+7],[x-5+i,y+14],[x-7+i*2,y+18+i%2*3]]:[[x,y],[x+9,y-2],[x+15,y+wave*2],[x+19-i%3*3,y+4]],side,2)}if(squid){eye(-6,8,2.5);eye(6,8,2.5)}else{eye(17,-4,3.3);line([[15,-4],[19,-4]],ink,1.5)}
}else if(['octopus','dumbo','vampire','blanket'].includes(form)){
const web=form==='vampire'||form==='blanket';if(form==='dumbo'){ellipse(-18,-13,9,6,fin,true);ellipse(18,-13,9,6,fin,true)}
if(web)poly([[-13,-3],[-32,20],[-20,14],[-12,29],[0,21],[13,30],[22,15],[32,21],[13,-3]],grad(back,belly),true);
for(let i=0;i<8;i++){const x=-14+i*4,y=4;const end=-32+i*9;curve([[x,y],[x*1.4,18],[end+wave*3,30],[end+Math.sin(i)*6,20]],ink,4);curve([[x,y],[x*1.4,18],[end+wave*3,30],[end+Math.sin(i)*6,20]],side,2.5);for(let j=0;j<3;j++)ellipse(x+(end-x)*j/4,12+j*3,1,1,belly)}
ellipse(0,-8,form==='dumbo'?17:15,18,bodyFill,true);if(mark==='coconut')for(let i=0;i<10;i++)ellipse(-9+(i*7)%19,-19+(i*9)%23,1,1,back);eye(-8,-1,3);eye(8,-1,3);
}else if(['manta','ray','electric'].includes(form)){
curve([[0,10],[3,18],[-4,27],[wave*3,34]],side,form==='electric'?5:2);
const wing=form==='electric'?27:form==='manta'?43:36;
poly([[0,-19],[-9,-12],[-wing,-3-wave*2],[-wing*.75,6],[-12,14],[0,23],[12,14],[wing*.75,6],[wing,-3-wave*2],[9,-12]],bodyFill);
if(form==='manta'){curve([[-7,-14],[-12,-25],[-2,-28],[-4,-20]],side,4);curve([[7,-14],[12,-25],[2,-28],[4,-20]],side,4)}
if(mark==='spots')for(let i=0;i<24;i++){let x=-24+i*2,y=Math.sin(i*5)*6;ellipse(x,y,1,1,'#d7e1cc')}
line([[0,-12],[0,16]],'#d0d9c144');eye(-6,-10,1.6);eye(6,-10,1.6);
}else if(['horse','leafy','dragon','garden'].includes(form)){
if(form==='garden'){curve([[-10,29],[-11,11],[13,5],[8,-20]],ink,10);curve([[-10,29],[-11,11],[13,5],[8,-20]],side,8);for(let i=0;i<10;i++)ellipse(-7+Math.sin(i*.5)*14,25-i*4,1,1,back);eye(10,-21,1.5)}
else {curve([[-7,-4],[-27,20],[15,32],[14,18]],ink,9);curve([[-7,-4],[-27,20],[15,32],[14,18]],side,7);curve([[-7,-4],[6,-14],[-9,-16],[-2,-24]],ink,12);curve([[-7,-4],[6,-14],[-9,-16],[-2,-24]],side,10);poly([[-5,-24],[3,-27],[12,-22],[23,-19],[22,-15],[8,-17],[1,-11],[-7,-14]],bodyFill);eye(7,-22,2);finShape([[-13,0],[-24,-6],[-22,9],[-13,8]],fin);for(let i=0;i<8;i++)line([[-13,1+i*2],[-5,2+i*2]],back);for(let i=0;i<3;i++)poly([[-3+i*4,-23],[-5+i*4,-30],[-1+i*4,-24]],fin);
if(form==='leafy'||form==='dragon'){for(let i=0;i<10;i++){let x=-19+i*4,y=8+Math.sin(i)*10;line([[x,y],[x-8,y-12]],fin,1);poly([[x-7,y-7],[x-17,y-12],[x-11,y-19],[x-4,y-15]],i%2?side:fin)}}}
}else if(['eel','catfish','ribbon','gulper'].includes(form)){
const points=[[-49,11],[-22,23],[-19,-7],[13,-3],[25,0],[30,4],[39,0]];
curve(points,ink,form==='gulper'?10:12);curve(points,side,form==='ribbon'?7:9);curve([[-49,8],[-22,17],[-19,-10],[14,-7]],fin,3);
ellipse(29,-2,12,7,bodyFill,true);if(form==='gulper')poly([[16,-6],[37,-4],[42,10],[23,18],[11,0]],bodyFill);eye(33,-4,2);line([[32,3],[41,1]],ink);
if(form==='catfish'){for(let i=0;i<3;i++)curve([[38,2],[44,6],[40,12],[48,10+i*3]],belly,1)}
if(form==='ribbon'){for(let i=0;i<4;i++)curve([[25-i*3,-7],[23-i*4,-20],[31-i*2,-24],[26-i*4,-28]],fin,1.5)}
}else if(['shark','whaleshark','hammer','saw'].includes(form)){
finShape([[-w+4,1],[-w-13,-21],[-w-10,-4],[-w-17,12],[-w+4,5]]);const dx=mark==='sixgill'?-12:1;finShape([[dx-15,-7],[dx,-27],[dx+8,-8]]);finShape([[5,5],[-10,23],[20,9]]);finShape([[-19,4],[-26,12],[-10,7]]);
poly([[-w,2],[-w*.6,-6],[4,-12],[w*.75,-9],[w,-3],[w+1,2],[w*.75,8],[0,10],[-w*.6,5]],bodyFill);
c.save();path([[-w,2],[-w*.6,-6],[4,-12],[w*.75,-9],[w,-3],[w+1,2],[w*.75,8],[0,10],[-w*.6,5]]);c.clip();markings();c.restore();
if(form==='hammer'){poly([[w-9,-3],[w-9,-16],[w,-18],[w+3,-13],[w-1,-6],[w+2,9],[w-3,14],[w-10,10]],bodyFill);eye(w-2,-14,1.5);eye(w-3,10,1.5)}else{eye(w-7,-3,2)}
if(form==='saw'){poly([[w-3,-4],[w+23,-4],[w+23,-1],[w-3,2]],side);for(let i=0;i<7;i++){poly([[w+i*3,-3],[w+i*3-1,-7],[w+i*3+2,-3]],belly,false);poly([[w+i*3,0],[w+i*3-1,4],[w+i*3+2,0]],belly,false)}}
for(let i=0;i<(mark==='sixgill'?6:5);i++)line([[w*.4-i*3,-3],[w*.4-i*3-1,5]],back,1);line([[w-9,5],[w,3]],ink);
}else if(['sunfish','puffer','box','frog','angler','blob','barreleye','fang','viper','hatchet','flat','sole','nautilus','isopod','lion','sturgeon'].includes(form)){
if(form==='nautilus'){ellipse(-5,0,24,24,bodyFill,true);for(let i=0;i<10;i++){let angle=i*.59;line([[-5+Math.cos(angle)*14,Math.sin(angle)*14],[-5+Math.cos(angle)*23,Math.sin(angle)*23]],back,3)}const spiral=[];for(let i=0;i<60;i++){let r=i*.21;spiral.push([-5+Math.cos(i*.22)*r,Math.sin(i*.22)*r])}line(spiral,back,1.5);for(let i=0;i<10;i++)curve([[15,9],[28,2+i],[34,4+i*2],[40+wave*2,1+i*2]],belly,1.5);eye(20,7,2)}
else if(form==='isopod'){ellipse(0,0,32,17,bodyFill,true);for(let i=0;i<8;i++){let x=-26+i*7;curve([[x,-13],[x+4,-5],[x+4,5],[x,14]],back,1.4);line([[x,12],[x-5,20],[x-9,18]],fin,2);line([[x,-12],[x-5,-20],[x-9,-18]],fin,2)}curve([[27,-4],[36,-16],[42,-11],[49,-17]],side,1);curve([[27,4],[38,10],[42,6],[49,12]],side,1);eye(26,-7,1.8);eye(26,7,1.8)}
else if(form==='flat'||form==='sole'){finShape([[-w,0],[-w-12,-8],[-w-12,8]]);poly([[-w,0],[-w*.5,-h-4],[w*.4,-h-3],[w+4,0],[w*.4,h+3],[-w*.5,h+4]],fin);ellipse(0,0,w,h,bodyFill,true);c.save();c.beginPath();c.ellipse(0,0,w,h,0,0,7);c.clip();markings();c.restore();eye(w*.65,-5,2);eye(w*.7,1,2);curve([[-w*.7,1],[0,3],[w*.3,0],[w*.8,3]],back)}
else if(form==='sturgeon'){standard();for(let i=0;i<7;i++)poly([[-23+i*7,-8],[-21+i*7,-12],[-18+i*7,-8]],belly);for(let i=0;i<3;i++)line([[w-2-i*3,4],[w-4-i*3,12]],belly);}
else if(form==='lion'){for(let i=0;i<10;i++){let x=-22+i*5;finShape([[x,-7],[x-13,-30+(i%3)*4],[x+4,-8]],i%2?side:belly)}for(let i=0;i<8;i++){let x=-28+i*7;finShape([[10,4],[x,27-Math.abs(i-4)*2],[x+5,22]],i%2?side:belly)}ellipse(0,0,26,13,bodyFill,true);c.save();c.beginPath();c.ellipse(0,0,26,13,0,0,7);c.clip();for(let i=0;i<6;i++)line([[-23+i*9,-15],[-28+i*9,16]],belly,3);c.restore();eye(18,-3,3);finShape([[-24,0],[-40,-10],[-40,11]],fin)}
else {
if(form==='sunfish'){finShape([[-6,-14],[-3,-35],[9,-32],[12,-15]],fin);finShape([[-5,14],[-2,34],[8,30],[12,14]],fin);poly([[-22,-16],[-29,-12],[-27,-6],[-30,0],[-27,6],[-29,12],[-22,17]],fin)}else{finShape([[-w+5,-2],[-w-13,-10],[-w-12,10],[-w+5,3]],fin)}
let pts=form==='box'?[[-25,-11],[-15,-18],[17,-17],[27,-6],[26,13],[-18,17],[-26,8]]:form==='hatchet'?[[-24,-5],[4,-16],[22,-6],[17,18],[3,24],[-11,9]]:[[-w,0],[-w*.6,-h*.8],[w*.25,-h],[w*.8,-h*.6],[w,0],[w*.85,h*.6],[0,h],[-w*.7,h*.5]];
poly(pts,bodyFill);c.save();path(pts);c.clip();markings();c.restore();
if(form==='puffer')for(let i=0;i<15;i++){const theta=i/15*Math.PI*2;line([[Math.cos(theta)*w*.9,Math.sin(theta)*h*.9],[Math.cos(theta)*(w+4),Math.sin(theta)*(h+4)]],belly,1)}
if(['angler','frog'].includes(form)){curve([[4,-h],[1,-34],[32,-34],[29,-20]],side,1.5);ellipse(29,-19,3,3,form==='angler'?'#b9eed3':belly);finShape([[7,9],[-1,22],[13,16]],fin)}
if(['angler','fang','viper'].includes(form)){poly([[w*.2,1],[w+2,-2],[w-4,h*.7],[w*.15,h*.4]],'#24313b');for(let i=0;i<6;i++){poly([[w*.3+i*3,0],[w*.35+i*3,5+i%2*3],[w*.4+i*3,0]],belly,false);}}
if(form==='barreleye'){ellipse(15,-7,14,12,'#9dd5c67a',true);ellipse(12,-10,3,6,'#88be81');ellipse(22,-10,3,6,'#91ce8a')}else{eye(w*.63,-h*.25,form==='puffer'?3.7:2.7)}
if(form==='blob'){ellipse(w*.75,2,4,4,side);curve([[w*.2,8],[w*.5,10],[w*.7,7],[w*.85,8]],back)}
finShape([[w*.3,3],[w*.05,h*.8],[-5,4]],fin);
}
}else{standard()}
// Pixel palette quantization gives deliberate pixel edges without a smooth vector outline.
c.setTransform(1,0,0,1,0,0);const pixels=c.getImageData(0,0,128,80);for(let i=0;i<pixels.data.length;i+=4){let data=pixels.data;if(data[i+3]<125){data[i+3]=0;continue}data[i+3]=255;if(trait==='silhouette'){data[i]=7;data[i+1]=16;data[i+2]=22;continue}if(trait==='alternate'){const r=data[i],g=data[i+1],b=data[i+2];data[i]=g*.45+b*.55;data[i+1]=b*.35+r*.65;data[i+2]=r*.55+g*.45}if(trait==='glow'){data[i]=data[i]*.7;data[i+1]=Math.min(255,data[i+1]*1.12+20);data[i+2]=Math.min(255,data[i+2]*1.1+15)}for(let j=0;j<3;j++)data[i+j]=Math.round(data[i+j]/12)*12;}c.putImageData(pixels,0,0);
if(trait==='prism'){c.globalCompositeOperation='source-atop';const g=c.createLinearGradient(10,10,118,70);['#ee8bb5','#f7d797','#8ae3c1','#83b8ef'].forEach((col,i)=>g.addColorStop(i/3,col));c.globalAlpha=.32;c.fillStyle=g;c.fillRect(0,0,128,80);c.globalAlpha=1;c.globalCompositeOperation='source-over'}
sprites.set(key,a);return a;
}
function fish(canvas,f,trait='normal',time=0){const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);c.imageSmoothingEnabled=false;const frame=Math.floor(time*2)%4;const img=sprite(f,trait,frame);const scale=Math.min(canvas.width/128,canvas.height/80)*.95;const x=(canvas.width-128*scale)/2,y=(canvas.height-80*scale)/2+Math.round(Math.sin(time*1.8)*scale);if(trait==='glow'){c.shadowColor='#8eecc5';c.shadowBlur=10}c.drawImage(img,x,y,128*scale,80*scale);c.shadowBlur=0;if(trait==='prism'||trait==='glow'){for(let i=0;i<3;i++){const xx=canvas.width*(.18+i*.31),yy=canvas.height*(.24+.08*Math.sin(time+i*2));c.fillStyle='#e8ebc2';c.fillRect(xx,yy,3,1);c.fillRect(xx+1,yy-1,1,3)}}}
root.Art={fish};})(typeof window==="undefined"?globalThis:window);

(function (root) {
  "use strict";

  var Sea = root.Sea;
  var Art = root.Art;

  var W = 340;
  var H = 210;
  var WATER = 107;
  var BOAT_X = 69;
  var ROD_BASE = { x: 168, y: 78 };

  var CFG = {
    chargeSpeed: 1.55,
    castTime: 0.5,
    reelGain: 23,
    reelTension: 0.3,
    slackGain: 6,
    slackTension: 0.95,
    runReelGain: 8,
    runReelTension: 0.62,
    runSlackGain: 13,
    runSlackTension: 0.34,
    breakAfter: 0.55,
    slackFloor: 0.1,
    slackGrace: 1.5,
    distMax: 42
  };

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  function pick(a, b) {
    return a + Math.random() * (b - a);
  }

  function weighted(items, weights) {
    var total = 0;
    var i;
    for (i = 0; i < weights.length; i++) total += weights[i];
    var n = Math.random() * total;
    for (i = 0; i < items.length; i++) {
      n -= weights[i];
      if (n < 0) return items[i];
    }
    return items[items.length - 1];
  }

  function rollFish(power) {
    var boost = 1 + (power || 0) * 0.85;
    var weights = Sea.fish.map(function (f) {
      var base = Sea.rarityWeights[f.rarity - 1];
      return f.rarity >= 3 ? base * boost : base;
    });
    var f = weighted(Sea.fish, weights);
    var t = weighted(Sea.traits, Sea.traits.map(function (x) { return x.weight; }));
    var scale = 0.55 + Math.random() * 1.25;
    return {
      species: f.id,
      trait: t.id,
      length: Math.round(f.length * scale * 10) / 10,
      weight: Math.round(50 * Math.pow(scale, 3)),
      value: Math.round(f.base * t.mult * scale * scale),
      time: Date.now()
    };
  }

  function create(canvas, hooks) {
    hooks = hooks || {};
    var ctx = canvas.getContext("2d");
    var scale = 1;
    var raf = 0;
    var last = 0;
    var running = false;
    var tick = 0;
    var shadow = document.createElement("canvas");
    shadow.width = 128;
    shadow.height = 80;

    var S = fresh();

    function fresh() {
      return {
        phase: "idle",
        t: 0,
        power: 0,
        dir: 1,
        castT: 0,
        castFrom: { x: ROD_BASE.x + 54, y: ROD_BASE.y - 25 },
        landX: 250,
        bob: { x: 250, y: WATER },
        splash: 0,
        wait: 0,
        nibble: 0,
        bite: 0,
        biteWindow: 1,
        fish: null,
        species: null,
        dist: 0,
        tension: 0.42,
        reel: false,
        runNext: 0,
        runUntil: 0,
        runDir: 1,
        over: 0,
        slack: 0,
        resultT: 0,
        message: "",
        messageT: 0,
        stream: false,
        auto: 0,
        catches: 0,
        streak: 0,
        best: 0
      };
    }

    function resize() {
      var dpr = Math.min(root.devicePixelRatio || 1, 2.5);
      var cssW = canvas.clientWidth || W;
      var cssH = cssW * H / W;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      scale = canvas.width / W;
    }

    function rodTip() {
      var p = S.power;
      if (S.phase === "charge") return { x: ROD_BASE.x + 54 - p * 12, y: ROD_BASE.y - 25 - p * 20 };
      if (S.phase === "cast") return { x: ROD_BASE.x + 60, y: ROD_BASE.y - 6 };
      if (S.phase === "fight" || S.phase === "bite") return { x: ROD_BASE.x + 48, y: ROD_BASE.y - 22 };
      return { x: ROD_BASE.x + 54, y: ROD_BASE.y - 25 };
    }

    function boatX() {
      return BOAT_X + 150;
    }

    function cast(power) {
      S.phase = "cast";
      S.power = clamp(power, 0.15, 1);
      S.castT = 0;
      S.landX = 212 + S.power * 106;
      S.bob.x = S.landX;
      S.bob.y = WATER;
      S.castFrom = { x: rodTip().x, y: rodTip().y };
      S.message = "";
    }

    function beginWait() {
      S.phase = "wait";
      var fast = S.stream;
      S.wait = pick(fast ? 1.3 : 4.2, fast ? 3.4 : 9.2) - S.power * 0.9;
      if (S.wait < 0.6) S.wait = 0.6;
      S.nibble = pick(0.6, 1.4);
      S.bob.x = S.landX;
      S.bob.y = WATER;
      S.splash = 0.45;
    }

    function bite() {
      var c = rollFish(S.power);
      S.fish = c;
      S.species = Sea.fish[c.species];
      S.phase = "bite";
      S.biteWindow = clamp(1.45 - S.species.rarity * 0.08, 1.0, 1.45);
      S.bite = S.biteWindow;
      S.tension = 0.32;
      S.dist = CFG.distMax;
      S.over = 0;
      S.slack = 0;
      S.runUntil = 0;
      S.runNext = S.t + pick(1.0, 1.9);
      S.splash = 0.7;
      notify();
    }

    function startFight() {
      S.phase = "fight";
      S.reel = true;
      S.tension = Math.max(S.tension, 0.36);
      notify();
    }

    function lose(reason) {
      S.phase = "lost";
      S.message = reason;
      S.messageT = 1.5;
      S.streak = 0;
      S.bob.y = WATER;
      notify();
    }

    function land() {
      S.phase = "landed";
      S.resultT = 2.6;
      S.catches++;
      S.streak++;
      var v = S.fish.value * (S.streak >= 3 ? 1.2 : 1);
      S.fish.value = Math.round(v);
      if (S.fish.value > S.best) S.best = S.fish.value;
      notify();
      if (hooks.onCatch) hooks.onCatch(S.fish, S.species, S.streak);
    }

    function press() {
      if (!running) return;
      if (S.phase === "idle") {
        S.phase = "charge";
        S.power = 0;
        S.dir = 1;
        S.message = "";
        notify();
      } else if (S.phase === "charge") {
        S.charging = true;
      } else if (S.phase === "wait") {
        S.phase = "idle";
        S.message = "收竿，什么都没有";
        S.messageT = 1.2;
        notify();
      } else if (S.phase === "bite") {
        startFight();
      } else if (S.phase === "fight") {
        S.reel = true;
      } else if (S.phase === "landed") {
        S.resultT = 0;
        S.phase = "idle";
        notify();
      }
    }

    function release() {
      if (S.phase === "charge") {
        cast(S.power);
        notify();
      } else if (S.phase === "fight") {
        S.reel = false;
      }
    }

    function notify() {
      if (hooks.onPhase) hooks.onPhase(S);
    }

    function update(dt) {
      S.t += dt;

      if (S.phase === "idle") {
        if (S.stream && S.auto > 0) {
          S.auto -= dt;
          if (S.auto <= 0) {
            S.auto = 0;
            cast(pick(0.62, 0.98));
            notify();
          }
        }
      } else if (S.phase === "charge") {
        S.power += S.dir * CFG.chargeSpeed * dt;
        if (S.power >= 1) {
          S.power = 1;
          S.dir = -1;
        } else if (S.power <= 0.05) {
          S.power = 0.05;
          S.dir = 1;
        }
      } else if (S.phase === "cast") {
        S.castT += dt;
        var u = clamp(S.castT / CFG.castTime, 0, 1);
        S.bob.x = S.castFrom.x + (S.landX - S.castFrom.x) * u;
        var arc = Math.sin(u * Math.PI) * (30 + S.power * 34);
        S.bob.y = WATER - arc;
        if (u >= 1) {
          S.bob.y = WATER;
          beginWait();
          notify();
        }
      } else if (S.phase === "wait") {
        S.wait -= dt;
        S.nibble -= dt;
        if (S.nibble <= 0) {
          S.nibble = pick(0.7, 1.6);
          S.splash = 0.28;
        }
        if (S.wait <= 0) bite();
      } else if (S.phase === "bite") {
        S.bite -= dt;
        S.bob.y = WATER + 6 + Math.sin(S.t * 22) * 1.2;
        if (S.bite <= 0) {
          S.bob.y = WATER;
          lose("没来得及收线");
        }
      } else if (S.phase === "fight") {
        updateFight(dt);
      } else if (S.phase === "landed") {
        S.resultT -= dt;
        if (S.resultT <= 0) {
          S.phase = "idle";
          S.fish = null;
          S.message = "";
          notify();
        }
      } else if (S.phase === "lost") {
        S.messageT -= dt;
        if (S.messageT <= 0) {
          S.phase = "idle";
          S.message = "";
          S.fish = null;
          notify();
        }
      }

      if (S.splash > 0) S.splash = Math.max(0, S.splash - dt * 1.6);
      if (S.messageT > 0 && S.phase !== "lost") S.messageT -= dt;
    }

    function updateFight(dt) {
      var sp = S.species;
      var strength = clamp(0.15 + sp.rarity * 0.1, 0.15, 0.7);

      if (S.t >= S.runNext) {
        S.runUntil = S.t + pick(0.6, 1.1) * (0.9 + strength * 0.4);
        S.runNext = S.runUntil + pick(1.0, 2.1);
        S.runDir = Math.random() < 0.5 ? -1 : 1;
        S.dist = Math.min(CFG.distMax, S.dist + 1.6);
      }
      var isRun = S.t < S.runUntil;

      if (S.reel) {
        S.dist -= (isRun ? CFG.runReelGain : CFG.reelGain) * (1 - strength * 0.25) * dt;
        S.tension += (isRun ? CFG.runReelTension : CFG.reelTension) * dt;
      } else {
        S.dist += (isRun ? CFG.runSlackGain : CFG.slackGain) * (0.8 + strength) * dt;
        S.tension -= (isRun ? CFG.runSlackTension : CFG.slackTension) * dt;
      }

      S.dist = clamp(S.dist, 0, CFG.distMax);
      S.tension = Math.max(0, S.tension);

      if (S.tension >= 1) S.over += dt;
      else S.over = Math.max(0, S.over - dt * 2);
      if (S.over > CFG.breakAfter) {
        lose("线断了");
        return;
      }

      if (S.tension <= CFG.slackFloor) S.slack += dt;
      else S.slack = Math.max(0, S.slack - dt * 1.6);
      if (S.slack > CFG.slackGrace) {
        lose("鱼脱钩了");
        return;
      }

      var closeness = 1 - S.dist / CFG.distMax;
      S.bob.x = S.landX + (boatX() - S.landX) * closeness + Math.sin(S.t * 3.2) * (2 + strength * 4);
      if (isRun) S.bob.x += Math.sin(S.t * 11) * 5 * S.runDir;
      S.bob.y = WATER + 2 + Math.sin(S.t * 4) * 1.4;

      if (S.dist <= 0) land();
    }

    function px(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }

    function waveAt(x) {
      return Math.sin(x * 0.08 + S.t * 1.5) * 1.1 + Math.sin(x * 0.023 - S.t * 0.85) * 1.5;
    }

    function drawSky() {
      var g = ctx.createLinearGradient(0, 0, 0, WATER);
      g.addColorStop(0, "#bfe3ef");
      g.addColorStop(0.55, "#d8eef3");
      g.addColorStop(1, "#eef6f4");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, WATER);

      var sunX = 268;
      var sunY = 26;
      ctx.fillStyle = "rgba(255,236,190,.55)";
      ctx.beginPath();
      ctx.arc(sunX, sunY, 15, 0, Math.PI * 2);
      ctx.fill();
      px(sunX - 6, sunY - 6, 12, 12, "#ffeec2");

      for (var c = 0; c < 3; c++) {
        var cx = ((S.t * (6 + c * 3) + c * 130) % 420) - 40;
        var cy = 26 + c * 15;
        px(cx, cy, 26, 5, "rgba(255,255,255,.85)");
        px(cx + 6, cy - 4, 15, 5, "rgba(255,255,255,.85)");
        px(cx + 16, cy + 4, 12, 4, "rgba(255,255,255,.7)");
      }

      var hill = ["#94bdb4", "#7aa8a4"];
      for (var h = 0; h < 2; h++) {
        ctx.fillStyle = hill[h];
        ctx.beginPath();
        ctx.moveTo(-10, WATER);
        var baseY = WATER - 34 - h * 12;
        for (var x = -10; x <= W + 10; x += 10) {
          var y = baseY - Math.sin((x + h * 60) * 0.011) * (12 - h * 3) - Math.sin(x * 0.03 + h) * 3;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W + 10, WATER);
        ctx.closePath();
        ctx.fill();
      }
    }

    function drawWater() {
      var g = ctx.createLinearGradient(0, WATER, 0, H);
      g.addColorStop(0, "#3fa8a6");
      g.addColorStop(0.35, "#2b7f8b");
      g.addColorStop(1, "#123a52");
      ctx.fillStyle = g;
      ctx.fillRect(0, WATER, W, H - WATER);

      var bands = [150, 210, 258, 292, 312];
      for (var i = 0; i < bands.length; i++) {
        var bx = (W - bands[i]) / 2;
        px(bx, WATER + 8 + i * 11, bands[i], 5, i % 2 ? "rgba(126,214,205,.16)" : "rgba(90,190,188,.13)");
      }

      for (var b = 0; b < 16; b++) {
        var bx2 = 20 + ((b * 53) % 300) + Math.sin(S.t * 0.9 + b) * 6;
        var by2 = WATER + 16 + ((b * 37) % 84);
        px(bx2, by2, 2 + (b % 3), 1, b % 4 ? "rgba(160,230,220,.35)" : "rgba(220,248,240,.5)");
      }

      ctx.save();
      ctx.globalAlpha = 0.1;
      ctx.fillStyle = "#dff7f2";
      for (var l = 0; l < 4; l++) {
        ctx.beginPath();
        ctx.moveTo(120 + l * 34, WATER + 6);
        ctx.lineTo(150 + l * 34, WATER + 6);
        ctx.lineTo(196 + l * 34, H);
        ctx.lineTo(166 + l * 34, H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      for (var w = 0; w < 7; w++) {
        var wx = 214 + w * 17;
        var sway = Math.sin(S.t * 1.2 + w) * 4;
        ctx.strokeStyle = w % 2 ? "#2f8f74" : "#3f9b6f";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx, H + 4);
        ctx.quadraticCurveTo(wx + sway, H - 18, wx + sway * 1.7, H - 34 - (w % 3) * 6);
        ctx.stroke();
      }

      var surf = [];
      for (var sx = 0; sx <= W; sx += 4) surf.push([sx, WATER + waveAt(sx)]);
      ctx.strokeStyle = "rgba(226,250,245,.55)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      surf.forEach(function (p, i) {
        if (i === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      });
      ctx.stroke();
    }

    function drawBoat() {
      ctx.save();
      ctx.translate(0, Math.round(Math.sin(S.t * 1.4) * 1.6));
      px(69, 111, 150, 9, "#422f31");
      px(79, 120, 130, 8, "#422f31");
      px(91, 128, 107, 5, "#422f31");
      px(70, 107, 148, 7, "#d0a273");
      px(79, 115, 130, 7, "#a76d4c");
      px(90, 123, 108, 5, "#845139");
      for (var i = 0; i < 7; i++) {
        px(81 + i * 19, 107, 2, 15, "#694936");
        px(85 + i * 19, 108, 12, 2, "#ebbc80");
      }
      px(59, 102, 22, 6, "#e7bf87");
      px(212, 102, 18, 6, "#e7bf87");

      px(95, 92, 22, 15, "#735546");
      px(98, 94, 16, 3, "#b98a62");
      px(102, 98, 2, 6, "#c9a477");
      px(84, 64, 3, 42, "#4f4b49");
      px(81, 66, 18, 3, "#4f4b49");
      px(92, 71, 9, 16, "#413c40");
      px(94, 74, 5, 9, "#ffe3a0");
      ctx.fillStyle = "rgba(255,218,141,.07)";
      ctx.fillRect(81, 66, 32, 28);

      px(144, 92, 6, 15, "#283e4c");
      px(162, 91, 6, 17, "#283e4c");
      px(143, 105, 11, 4, "#1a303e");
      px(161, 105, 11, 4, "#1a303e");
      px(141, 71, 26, 22, "#dcaa6b");
      px(140, 74, 7, 17, "#b97450");
      px(156, 76, 19, 7, "#edbb86");
      px(171, 75, 8, 5, "#f4d0a2");
      px(147, 53, 17, 18, "#edbb86");
      px(144, 53, 8, 14, "#564238");
      px(160, 58, 3, 3, "#263c47");
      px(139, 49, 33, 6, "#805d43");
      px(145, 40, 21, 10, "#d6ad73");
      px(148, 40, 16, 3, "#f1cb8d");
      px(145, 47, 21, 3, "#705a45");
      px(140, 90, 30, 5, "#826048");
      ctx.restore();
    }

    function drawRod() {
      var tip = rodTip();
      var bend = S.phase === "fight" ? 0.35 : S.phase === "charge" ? 1 - S.power * 0.6 : 0.8;
      ctx.strokeStyle = "#c8a879";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ROD_BASE.x, ROD_BASE.y);
      ctx.quadraticCurveTo(ROD_BASE.x + 28, ROD_BASE.y - 18 * bend, tip.x, tip.y);
      ctx.stroke();
      ctx.strokeStyle = "#8d6a4a";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ROD_BASE.x, ROD_BASE.y);
      ctx.quadraticCurveTo(ROD_BASE.x + 28, ROD_BASE.y - 18 * bend - 3, tip.x, tip.y - 2);
      ctx.stroke();
      px(ROD_BASE.x - 4, ROD_BASE.y - 2, 7, 7, "#5d4a3a");
      px(ROD_BASE.x - 2, ROD_BASE.y, 3, 3, "#c9a15d");
    }

    function fishPos() {
      var isRun = S.phase === "fight" && S.t < S.runUntil;
      var closeness = 1 - S.dist / CFG.distMax;
      var fx = S.landX + (boatX() - 30 - S.landX) * closeness + Math.sin(S.t * 2.2) * 4;
      if (isRun) fx += Math.sin(S.t * 12) * 7 * S.runDir;
      var fy = WATER + 40 + Math.sin(S.t * 3) * 4;
      return { x: fx, y: fy, run: isRun };
    }

    function drawLine() {
      if (S.phase === "landed") return;
      var tip = rodTip();
      var bx;
      var by;
      if (S.phase === "fight") {
        var fp = fishPos();
        bx = fp.x;
        by = fp.y;
      } else {
        bx = S.bob.x;
        by = S.bob.y;
      }
      var tight = S.phase === "fight";
      var sag = tight ? 1 : S.phase === "wait" ? 14 : 9;
      var over = S.phase === "fight" ? clamp((S.tension - 0.78) / 0.22, 0, 1) : 0;

      ctx.strokeStyle = over > 0.4 ? "rgba(255,138,110,.95)" : "rgba(236,244,232,.55)";
      ctx.lineWidth = tight ? 1.7 : 1;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + bx) / 2, Math.max(tip.y, by) + sag, bx, by - 4);
      ctx.stroke();
    }

    function drawBobber() {
      if (S.phase === "fight" || S.phase === "landed" || S.phase === "lost") return;

      var x = S.bob.x;
      var y = S.bob.y;

      if (S.phase === "idle" || S.phase === "charge") {
        var tip = rodTip();
        x = tip.x + 6;
        y = tip.y + 12;
        px(x - 1, y - 9, 2, 4, "#3a3f42");
        px(x - 3, y - 6, 6, 7, "#f4f2e6");
        px(x - 3, y - 6, 6, 3, "#e0564a");
        return;
      }

      if (S.phase === "cast") {
        px(x - 3, y - 9, 6, 9, "#f4f2e6");
        px(x - 3, y - 9, 6, 4, "#e0564a");
        return;
      }

      var dip = S.phase === "bite" ? 5 : 0;
      px(x - 1, y - 13 + dip, 2, 5, "#3a3f42");
      px(x - 3, y - 9 + dip, 6, 8, "#f4f2e6");
      px(x - 3, y - 9 + dip, 6, 4, "#e0564a");
      px(x - 4, y - 1 + dip, 8, 2, "rgba(20,60,60,.35)");

      if (S.splash > 0.02) {
        ctx.strokeStyle = "rgba(224,248,242," + (S.splash * 0.8) + ")";
        ctx.lineWidth = 1.2;
        var r = 4 + Math.max(0, 0.45 - S.splash) * 34;
        ctx.beginPath();
        ctx.ellipse(x, WATER + 1, r, r * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    function drawFishShadow() {
      if (!S.fish || !S.species) return;
      if (S.phase !== "fight") return;

      var fp = fishPos();
      Art.fish(shadow, S.species, S.fish.trait, S.t);

      var sc = shadow.getContext("2d");
      sc.globalCompositeOperation = "source-atop";
      sc.fillStyle = "rgba(22,84,96,.44)";
      sc.fillRect(0, 0, 128, 80);
      sc.globalCompositeOperation = "source-over";

      ctx.globalAlpha = 0.8;
      ctx.imageSmoothingEnabled = false;
      var fw = 68;
      var fh = 43;
      ctx.drawImage(shadow, fp.x - fw / 2, fp.y - fh / 2, fw, fh);
      ctx.globalAlpha = 1;

      if (fp.run) {
        for (var i = 0; i < 4; i++) {
          var sx = fp.x - 16 + i * 9;
          px(sx, WATER + 1 + (i % 2) * 2, 5, 1, "rgba(238,252,248,.72)");
          px(sx - 7 * S.runDir, WATER + 4 + (i % 2) * 2, 4, 1, "rgba(238,252,248,.45)");
        }
      }
    }

    function drawBiteMark() {
      if (S.phase !== "bite") return;
      var x = S.bob.x;
      var y = S.bob.y - 26;
      px(x - 3, y, 6, 10, "#ffd75e");
      px(x - 3, y + 12, 6, 4, "#ffd75e");
      px(x - 3, y, 6, 2, "#a8771a");
      px(x - 9, y - 2, 3, 3, "rgba(255,215,94,.6)");
      px(x + 7, y + 4, 3, 3, "rgba(255,215,94,.6)");
    }

    function drawBar() {
      if (S.phase !== "fight" && S.phase !== "bite") return;
      var x = 20;
      var y = 189;
      var w = 300;
      var h = 9;
      px(x - 2, y - 2, w + 4, h + 4, "rgba(4,20,26,.82)");
      px(x - 2, y - 2, w + 4, 1, "rgba(180,220,210,.28)");
      px(x, y, w, h, "#12333c");
      px(x + w * 0.88, y, w * 0.12, h, "rgba(196,74,60,.38)");
      px(x + w * 0.2, y, w * 0.68, h, "rgba(84,178,132,.62)");
      px(x + w * 0.2, y, w * 0.68, 1, "rgba(178,240,204,.55)");
      px(x + w * 0.2, y + h - 1, w * 0.68, 1, "rgba(30,90,70,.6)");

      var t = clamp(S.tension, 0, 1);
      var tx = x + w * t;
      var hot = t > 0.93;
      px(tx - 1.5, y - 3, 3, h + 6, hot ? "#ff6b5a" : "#f6ecd0");
      if (hot) px(x, y, w, h, "rgba(255,90,70," + (0.16 + 0.14 * Math.sin(S.t * 18)) + ")");
    }

    function drawCharge() {
      if (S.phase !== "charge") return;
      var x = 20;
      var y = 189;
      var w = 300;
      var h = 9;
      px(x - 2, y - 2, w + 4, h + 4, "rgba(4,20,26,.82)");
      px(x - 2, y - 2, w + 4, 1, "rgba(180,220,210,.28)");
      px(x, y, w, h, "#12333c");
      var p = clamp(S.power, 0, 1);
      px(x, y, w * p, h, p > 0.82 ? "#ffb45e" : "#6fd0b0");
      px(x, y, w * p, 1, "rgba(255,255,255,.4)");
      px(x + w * 0.86, y, 2, h, "rgba(255,255,255,.35)");
    }

    function render() {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawSky();
      drawWater();
      drawFishShadow();
      drawBoat();
      drawRod();
      drawLine();
      drawBobber();
      drawBiteMark();
      drawCharge();
      drawBar();

      if (S.phase === "landed" && S.fish && S.species) {
        var pop = clamp((2.6 - S.resultT) * 5, 0, 1);
        var lift = (1 - pop) * 8;
        var trait = Sea.traits.filter(function (t) { return t.id === S.fish.trait; })[0];
        px(166, 8 + lift, 166, 62, "rgba(8,28,34,.9)");
        px(166, 8 + lift, 166, 2, trait ? trait.color : "#9bacad");
        ctx.fillStyle = "#f6f0dd";
        ctx.font = "600 12px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "left";
        ctx.fillText(S.species.name, 174, 26 + lift);
        ctx.fillStyle = "rgba(214,236,228,.8)";
        ctx.font = "9px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText((trait ? trait.name : "普通") + " · " + S.fish.length + " cm · " + S.fish.weight + " g", 174, 40 + lift);
        ctx.fillStyle = "#ffd98a";
        ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText("+" + S.fish.value, 174, 56 + lift);
        Art.fish(shadow, S.species, S.fish.trait, S.t);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(shadow, 272, 18 + lift, 52, 33);
      }

      tick++;
      if (tick % 6 === 0 && hooks.onTick) hooks.onTick(S);
    }

    function frame(now) {
      if (!running) return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      update(dt);
      render();
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (running) return;
      running = true;
      resize();
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    function destroy() {
      stop();
      if (ro) ro.disconnect();
    }

    var ro = null;
    if (root.ResizeObserver) {
      ro = new ResizeObserver(function () { resize(); });
      ro.observe(canvas);
    }

    function setStreaming(v) {
      S.stream = !!v;
      if (S.stream && S.phase === "idle") S.auto = pick(0.35, 1.1);
      if (!S.stream) S.auto = 0;
    }

    function reset() {
      var keep = { catches: S.catches, streak: S.streak, best: S.best, stream: S.stream };
      S = fresh();
      S.catches = keep.catches;
      S.best = keep.best;
      S.stream = keep.stream;
      notify();
    }

    var debug = {
      state: function () { return S; },
      set: function (patch) {
        Object.keys(patch).forEach(function (k) { S[k] = patch[k]; });
        render();
      },
      jump: function (phase, power) {
        if (phase === "charge") {
          S.phase = "charge";
          S.power = power || 0.6;
        } else if (phase === "cast") {
          cast(power || 0.7);
        } else if (phase === "wait") {
          S.phase = "wait";
          S.landX = 212 + (power || 0.7) * 106;
          S.bob.x = S.landX;
          S.bob.y = WATER;
          S.wait = 99;
        } else if (phase === "bite") {
          S.power = power || 0.7;
          bite();
        } else if (phase === "fight") {
          if (!S.fish) {
            S.power = power || 0.7;
            bite();
          }
          S.phase = "fight";
          S.dist = CFG.distMax * 0.7;
          S.tension = 0.6;
          S.reel = true;
        } else if (phase === "landed") {
          if (!S.fish) {
            S.power = power || 0.7;
            bite();
          }
          S.dist = 0;
          land();
        }
        render();
      },
      step: function (seconds) {
        var n = Math.round((seconds || 1) * 60);
        for (var i = 0; i < n; i++) update(1 / 60);
        render();
      },
      config: CFG
    };

    return {
      start: start,
      stop: stop,
      destroy: destroy,
      press: press,
      release: release,
      setStreaming: setStreaming,
      reset: reset,
      resize: resize,
      debug: debug,
      state: function () { return S; }
    };
  }

  root.SnowFishing = { create: create, CFG: CFG };
})(typeof window === "undefined" ? globalThis : window);

(function (root) {
  "use strict";

  var GM = {
    get: function (k, d) {
      try {
        if (typeof GM_getValue === "function") {
          var v = GM_getValue(k, d);
          return v === undefined ? d : v;
        }
      } catch (e) {}
      return d;
    },
    set: function (k, v) {
      try {
        if (typeof GM_setValue === "function") GM_setValue(k, v);
      } catch (e) {}
    }
  };

  var KEY = "snowfishing.save.v1";
  var OPACITY_KEY = "snowfishing.opacity.v1";
  var HOTKEY_KEY = "snowfishing.hotkey.v1";
  var DEFAULT_HOTKEY = "ctrl+shift+h";
  var OPACITY_MIN = 30;
  var TIP = {
    idle: "按「抛竿」，再按住蓄力后松手",
    charge: "蓄力中，松手甩出去",
    cast: "飞出去了",
    wait: "水面很静，等鱼咬钩",
    bite: "咬钩了，点一下收线",
    fight: "按住收线，鱼发力时松手",
    landed: "收进鱼篓",
    lost: ""
  };

  var CSS = [
    ".sf-btn{display:flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--text-tertiary);cursor:pointer;transition:background .12s ease,color .12s ease;-webkit-app-region:no-drag;}",
    ".sf-btn:hover{background:rgba(127,127,127,.14);color:var(--text-primary);}",
    ".sf-btn[data-on='1']{color:#5ecf9f;}",
    ".sf-panel{position:fixed;left:0;top:0;z-index:220;width:340px;max-width:calc(100vw - 24px);border:1px solid var(--border-light);border-radius:12px;background:var(--bg-secondary);box-shadow:var(--island-shadow,0 14px 36px rgba(0,0,0,.38));overflow:hidden;font:11px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;color:var(--text-secondary);}",
    ".sf-head{display:flex;align-items:center;gap:6px;padding:6px 8px 6px 10px;border-bottom:1px solid var(--border-light);cursor:grab;user-select:none;-webkit-app-region:no-drag;}",
    ".sf-panel.sf-dragging .sf-head{cursor:grabbing;}",
    ".sf-panel.sf-dragging{box-shadow:0 18px 48px rgba(0,0,0,.5);}",
    ".sf-title{font-size:11px;font-weight:600;color:var(--text-primary);letter-spacing:.02em;}",
    ".sf-live{width:5px;height:5px;border-radius:50%;background:var(--text-tertiary);opacity:.4;}",
    ".sf-live[data-on='1']{background:#5ecf9f;opacity:1;box-shadow:0 0 6px #5ecf9f;}",
    ".sf-stat{margin-left:auto;font-size:10px;color:var(--text-tertiary);font-variant-numeric:tabular-nums;}",
    ".sf-close{display:flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:0;border-radius:5px;background:transparent;color:var(--text-tertiary);cursor:pointer;font-size:14px;line-height:1;}",
    ".sf-close:hover{background:rgba(127,127,127,.16);color:var(--text-primary);}",
    ".sf-canvas{display:block;width:100%;aspect-ratio:340/210;touch-action:none;cursor:pointer;image-rendering:pixelated;outline:none;}",
    ".sf-foot{display:flex;align-items:center;gap:8px;min-height:26px;padding:5px 10px;border-top:1px solid var(--border-light);font-size:10px;color:var(--text-secondary);}",
    ".sf-tip{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
    ".sf-tip[data-tone='hot']{color:#e2805f;}",
    ".sf-dex{flex:none;padding:1px 4px;border:1px solid transparent;border-radius:5px;background:transparent;color:var(--text-tertiary);font:10px/1.4 inherit;font-variant-numeric:tabular-nums;white-space:nowrap;cursor:pointer;}",
    ".sf-dex:hover{background:rgba(127,127,127,.14);border-color:var(--border-light);color:var(--text-primary);}",
    ".sf-icon-btn{display:flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:0;border-radius:5px;background:transparent;color:var(--text-tertiary);cursor:pointer;}",
    ".sf-icon-btn:hover{background:rgba(127,127,127,.16);color:var(--text-primary);}",
    ".sf-icon-btn[aria-expanded='true']{color:#5ecf9f;}",
    ".sf-pop{position:absolute;right:6px;top:31px;z-index:8;width:214px;padding:8px;border:1px solid var(--border-light);border-radius:8px;background:var(--bg-secondary);box-shadow:0 12px 32px rgba(0,0,0,.45);font-size:10px;color:var(--text-secondary);}",
    ".sf-pop[hidden]{display:none;}",
    ".sf-row{display:flex;align-items:center;gap:8px;min-height:24px;}",
    ".sf-row>i{font-style:normal;color:var(--text-tertiary);}",
    ".sf-label{flex:none;color:var(--text-secondary);}",
    ".sf-range{flex:1;min-width:0;height:14px;accent-color:#5ecf9f;cursor:pointer;}",
    ".sf-val{width:32px;text-align:right;color:var(--text-tertiary);font-variant-numeric:tabular-nums;}",
    ".sf-key{margin-left:auto;padding:2px 6px;border:1px solid var(--border-light);border-radius:5px;background:transparent;color:var(--text-primary);font:10px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;cursor:pointer;}",
    ".sf-key[data-rec='1']{border-color:#5ecf9f;color:#5ecf9f;}",
    ".sf-hint{margin-top:5px;font-size:9px;line-height:1.5;color:var(--text-tertiary);}",
    ".sf-dex-view{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:230;width:520px;max-width:calc(100vw - 24px);height:462px;max-height:calc(100vh - 48px);display:flex;flex-direction:column;background:var(--bg-secondary);border:1px solid var(--border-light);border-radius:12px;box-shadow:0 24px 64px rgba(0,0,0,.55);overflow:hidden;}",
    ".sf-dex-view[hidden]{display:none;}",
    ".sf-dex-head{display:flex;align-items:center;gap:6px;padding:8px 8px 8px 12px;border-bottom:1px solid var(--border-light);font-size:10px;}",
    ".sf-dex-close{font-size:14px;line-height:1;}",
    ".sf-dex-title{flex:1;font-weight:600;color:var(--text-primary);font-size:11px;}",
    ".sf-dex-grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:8px;overflow:auto;}",
    ".sf-cell{display:flex;flex-direction:column;align-items:center;gap:2px;padding:3px 2px 2px;border:1px solid transparent;border-radius:6px;background:rgba(127,127,127,.06);cursor:pointer;}",
    ".sf-cell:hover{background:rgba(127,127,127,.14);}",
    ".sf-cell[data-locked='1']{opacity:.6;}",
    ".sf-cell[data-locked='1'] canvas{filter:grayscale(1);}",
    ".sf-cell[data-sel='1']{border-color:#5ecf9f;}",
    ".sf-cell canvas{display:block;width:100%;height:auto;image-rendering:pixelated;pointer-events:none;}",
    ".sf-cell b{max-width:100%;font-weight:400;font-size:8px;line-height:1.2;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
    ".sf-detail{flex:none;display:flex;gap:8px;align-items:center;min-height:44px;padding:6px 9px;border-top:1px solid var(--border-light);font-size:9px;line-height:1.5;color:var(--text-tertiary);}",
    ".sf-detail canvas{flex:none;width:64px;height:40px;image-rendering:pixelated;}",
    ".sf-detail-txt{min-width:0;flex:1;}",
    ".sf-detail-txt b{display:block;font-size:10px;font-weight:600;color:var(--text-primary);}",
    ".sf-detail-txt span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
    ".sf-panel[data-hidden='1']{visibility:hidden;pointer-events:none;}"
  ].join("");

  var GEAR_ICON = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="21" y1="4" x2="14" y2="4"/><line x1="10" y1="4" x2="3" y2="4"/><line x1="21" y1="12" x2="12" y2="12"/><line x1="8" y1="12" x2="3" y2="12"/><line x1="21" y1="20" x2="16" y2="20"/><line x1="12" y1="20" x2="3" y2="20"/><line x1="14" y1="2" x2="14" y2="6"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="16" y1="18" x2="16" y2="22"/></svg>';

  var FISH_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z"/><path d="M18 12v.5"/><path d="M16 17.93a9.77 9.77 0 0 1 0-11.86"/><path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33"/><path d="M10.46 7.26C10.2 5.88 9.17 4.24 8 3h5.8a2 2 0 0 1 1.98 1.67l.23 1.4"/></svg>';

  function loadSave() {
    var raw = GM.get(KEY, "");
    if (!raw) return { total: 0, best: 0, dex: {}, dexMeta: {}, streakBest: 0 };
    try {
      var v = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!v || typeof v !== "object") throw Error("bad");
      if (!v.dex || typeof v.dex !== "object") v.dex = {};
      if (!v.dexMeta || typeof v.dexMeta !== "object") v.dexMeta = {};
      return v;
    } catch (e) {
      return { total: 0, best: 0, dex: {}, dexMeta: {}, streakBest: 0 };
    }
  }

  var save = loadSave();

  function loadOpacity() {
    var v = Number(GM.get(OPACITY_KEY, 100));
    if (!isFinite(v)) v = 100;
    return Math.min(100, Math.max(OPACITY_MIN, Math.round(v)));
  }

  function loadHotkey() {
    var v = String(GM.get(HOTKEY_KEY, DEFAULT_HOTKEY) || DEFAULT_HOTKEY).toLowerCase();
    return /^([a-z0-9]+\.)?[a-z0-9]+(\+[a-z0-9]+)*$/.test(v) ? v : DEFAULT_HOTKEY;
  }

  var opacity = loadOpacity();
  var hotkey = loadHotkey();
  var hidden = false;
  var recording = false;
  var dexOpen = false;

  function appendSave() {
    GM.set(KEY, JSON.stringify(save));
  }

  var btn = null;
  var panel = null;
  var game = null;
  var liveDot = null;
  var statEl = null;
  var tipEl = null;
  var dexEl = null;
  var lastTip = "";
  var streaming = false;

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  function dexCount() {
    return Object.keys(save.dex).length;
  }

  function fishTotal() {
    return root.Sea ? root.Sea.fish.length : 100;
  }

  function statText() {
    return "今日 " + save.total + " · 图鉴 " + dexCount() + "/" + fishTotal();
  }

  function tipFor(S) {
    if (S.phase === "lost") return S.message || "跑了";
    if (S.phase === "landed" && S.fish) {
      return S.fish.value + " · 再来一竿";
    }
    if (S.phase === "fight") {
      if (S.t < S.runUntil) return "鱼在发力，松手别绷断";
      if (S.tension >= 1) return "快断了，松手";
      if (S.tension > 0.9) return "张力太高，松一松";
      if (S.tension < 0.2) return "线太松，按住收线";
      return "按住收线，拉回来";
    }
    if (S.phase === "wait" && streaming) return "AI 在生成，鱼口正旺";
    return TIP[S.phase] || "";
  }

  function refreshText(S) {
    if (!tipEl) return;
    var text = tipFor(S);
    if (text !== lastTip) {
      lastTip = text;
      tipEl.textContent = text;
      var hot = S.phase === "lost" || (S.phase === "fight" && S.t < S.runUntil) || (S.phase === "fight" && S.tension > 0.9);
      tipEl.setAttribute("data-tone", hot ? "hot" : "");
    }
    if (statEl) statEl.textContent = statText();
    if (dexEl) dexEl.textContent = "图鉴 " + dexCount() + "/" + fishTotal();
    if (liveDot) liveDot.setAttribute("data-on", streaming ? "1" : "0");
  }

  function onCatch(record, species, streak) {
    save.total++;
    var id = record.species;
    save.dex[id] = (save.dex[id] || 0) + 1;
    var meta = save.dexMeta[id] || { n: 0, w: 0, v: 0 };
    meta.n = save.dex[id];
    if (record.weight > (meta.w || 0)) meta.w = record.weight;
    if (record.value > (meta.v || 0)) meta.v = record.value;
    save.dexMeta[id] = meta;
    if (record.value > save.best) save.best = record.value;
    if (streak > save.streakBest) save.streakBest = streak;
    appendSave();
    if (dexOpen) refreshDex();
  }

  var POS_KEY = "snowfishing.pos.v1";
  var pos = null;

  (function loadPos() {
    try {
      var raw = GM.get(POS_KEY, "");
      if (!raw) return;
      var v = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (v && isFinite(v.x) && isFinite(v.y)) pos = { x: Number(v.x), y: Number(v.y) };
    } catch (e) {}
  })();

  function panelWidth() {
    var max = root.innerWidth - 24;
    var anchor = root.snow && root.snow.anchor ? root.snow.anchor("chat.input") : null;
    var w = anchor ? anchor.getBoundingClientRect().width : 0;
    var target = w ? Math.min(340, Math.max(268, w)) : 340;
    return Math.round(Math.min(target, max));
  }

  function fitPos(x, y) {
    var w = panel.offsetWidth || 340;
    var h = panel.offsetHeight || 280;
    var maxX = Math.max(8, root.innerWidth - w - 8);
    var maxY = Math.max(8, root.innerHeight - h - 8);
    return { x: Math.round(Math.min(Math.max(8, x), maxX)), y: Math.round(Math.min(Math.max(8, y), maxY)) };
  }

  function applyPos(x, y) {
    if (!panel) return;
    var p = fitPos(x, y);
    panel.style.left = p.x + "px";
    panel.style.top = p.y + "px";
  }

  function dockedPos() {
    var w = panel.offsetWidth || panelWidth();
    var h = panel.offsetHeight || 280;
    if (!btn) return { x: root.innerWidth - w - 16, y: 56 };
    var r = btn.getBoundingClientRect();
    var x = (r.right || r.left + r.width) - w;
    var y = r.top + r.height + 8;
    if (r.top > root.innerHeight * 0.55) y = r.top - h - 8;
    return { x: x, y: y };
  }

  function refreshPos() {
    if (!panel) return;
    panel.style.width = panelWidth() + "px";
    var p = pos || dockedPos();
    applyPos(p.x, p.y);
  }

  function resetPos() {
    pos = null;
    GM.set(POS_KEY, "");
    if (!panel) return;
    refreshPos();
  }

  function bindDrag(handle) {
    var drag = null;
    var end = function (e) {
      if (!drag) return;
      drag = null;
      panel.classList.remove("sf-dragging");
      if (e && e.pointerId !== undefined) {
        try { handle.releasePointerCapture(e.pointerId); } catch (err) {}
      }
      var r = panel.getBoundingClientRect();
      pos = { x: Math.round(r.left), y: Math.round(r.top) };
      GM.set(POS_KEY, JSON.stringify(pos));
    };
    handle.addEventListener("pointerdown", function (e) {
      if (e.target && e.target.closest && e.target.closest("button, input")) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      var r = panel.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
      panel.classList.add("sf-dragging");
      e.preventDefault();
    });
    handle.addEventListener("pointermove", function (e) {
      if (!drag) return;
      applyPos(e.clientX - drag.dx, e.clientY - drag.dy);
    });
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
    handle.addEventListener("lostpointercapture", end);
    handle.addEventListener("dblclick", resetPos);
  }

  var MODS = ["ctrl", "alt", "shift", "meta"];
  var optsBtn = null;
  var pop = null;
  var rangeEl = null;
  var valEl = null;
  var keyBtn = null;
  var dexView = null;
  var dexGrid = null;
  var dexTitle = null;
  var dexDetail = null;
  var dexSel = -1;

  function fmtKey(combo) {
    var parts = String(combo || "").split("+").filter(Boolean);
    return parts.map(function (p) {
      if (p === "ctrl") return "Ctrl";
      if (p === "alt") return "Alt";
      if (p === "shift") return "Shift";
      if (p === "meta") return "Meta";
      if (/^f\d{1,2}$/.test(p)) return p.toUpperCase();
      return p.length === 1 ? p.toUpperCase() : p;
    }).join(" + ");
  }

  function mainKeyOf(e) {
    var k = String(e.key || "").toLowerCase();
    if (k === "control" || k === "alt" || k === "shift" || k === "meta") return "";
    if (k === "escape" || k === "tab" || k === "capslock") return "";
    if (k === " ") return "space";
    if (k.length === 1) return k;
    if (/^f\d{1,2}$/.test(k)) return k;
    return "";
  }

  function comboOfEvent(e) {
    var main = mainKeyOf(e);
    if (!main) return "";
    var mods = [];
    if (e.ctrlKey) mods.push("ctrl");
    if (e.altKey) mods.push("alt");
    if (e.shiftKey) mods.push("shift");
    if (e.metaKey) mods.push("meta");
    if (!mods.length && !/^f\d{1,2}$/.test(main)) return "";
    return mods.concat([main]).join("+");
  }

  function matchesHotkey(e) {
    var parts = String(hotkey).split("+");
    var main = parts.pop();
    var need = {
      ctrl: parts.indexOf("ctrl") >= 0,
      alt: parts.indexOf("alt") >= 0,
      shift: parts.indexOf("shift") >= 0,
      meta: parts.indexOf("meta") >= 0
    };
    if (!!e.ctrlKey !== need.ctrl || !!e.altKey !== need.alt || !!e.shiftKey !== need.shift || !!e.metaKey !== need.meta) return false;
    var k = String(e.key || "").toLowerCase();
    if (k === " ") k = "space";
    return k === main;
  }

  function applyOpacity(v) {
    opacity = Math.min(100, Math.max(OPACITY_MIN, Math.round(v)));
    if (panel) panel.style.opacity = (opacity / 100).toFixed(2);
    GM.set(OPACITY_KEY, opacity);
  }

  function setHidden(v) {
    hidden = !!v;
    if (!panel) return;
    if (hidden) {
      panel.setAttribute("data-hidden", "1");
      closeOptions();
    } else {
      panel.removeAttribute("data-hidden");
    }
    if (btn) btn.setAttribute("data-on", hidden ? "0" : "1");
  }

  function closeOptions() {
    if (pop) pop.hidden = true;
    if (optsBtn) optsBtn.setAttribute("aria-expanded", "false");
  }

  function bindOptions() {
    optsBtn = panel.querySelector(".sf-opts");
    pop = panel.querySelector(".sf-pop");
    rangeEl = panel.querySelector(".sf-range");
    valEl = panel.querySelector(".sf-val");
    keyBtn = panel.querySelector(".sf-key");
    rangeEl.value = String(opacity);
    valEl.textContent = opacity + "%";
    keyBtn.textContent = fmtKey(hotkey);

    optsBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var willOpen = pop.hidden;
      pop.hidden = !willOpen;
      optsBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
    });
    rangeEl.addEventListener("input", function () {
      applyOpacity(Number(rangeEl.value));
      valEl.textContent = opacity + "%";
    });
    keyBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      recording = true;
      keyBtn.setAttribute("data-rec", "1");
      keyBtn.textContent = "按下组合键…";
    });
    panel.addEventListener("pointerdown", function (e) {
      if (pop.hidden) return;
      if (pop.contains(e.target) || optsBtn.contains(e.target)) return;
      closeOptions();
    }, true);
  }

  function makeCell(f) {
    var got = save.dex[f.id] || 0;
    var cell = document.createElement("div");
    cell.className = "sf-cell";
    cell.setAttribute("data-id", String(f.id));
    cell.setAttribute("data-locked", got ? "0" : "1");
    var cv = document.createElement("canvas");
    cv.width = 128;
    cv.height = 80;
    cell.appendChild(cv);
    var name = document.createElement("b");
    name.textContent = got ? f.name : "?";
    cell.appendChild(name);
    cell.title = got ? f.name + " ×" + got : "未发现";
    root.Art.fish(cv, f, got ? "normal" : "silhouette", 0);
    cell.addEventListener("click", function () { selectCell(f.id); });
    return cell;
  }

  function refreshDexTitle() {
    if (dexTitle) dexTitle.textContent = "图鉴 " + dexCount() + "/" + fishTotal();
  }

  function buildDex() {
    dexGrid.innerHTML = "";
    for (var i = 0; i < fishTotal(); i++) {
      var f = root.Sea.fish[i];
      dexGrid.appendChild(makeCell(f));
    }
    refreshDexTitle();
  }

  function refreshDex() {
    if (!dexGrid) return;
    var cells = dexGrid.children;
    for (var i = 0; i < cells.length; i++) {
      var cell = cells[i];
      var id = Number(cell.getAttribute("data-id"));
      var f = root.Sea.fish[id];
      var got = save.dex[id] || 0;
      cell.setAttribute("data-locked", got ? "0" : "1");
      cell.title = got ? f.name + " ×" + got : "未发现";
      var name = cell.querySelector("b");
      if (name) name.textContent = got ? f.name : "?";
      var cv = cell.querySelector("canvas");
      if (cv) root.Art.fish(cv, f, got ? "normal" : "silhouette", 0);
    }
    refreshDexTitle();
    if (dexSel >= 0) selectCell(dexSel);
  }

  function selectCell(id) {
    var f = root.Sea.fish[id];
    if (!f || !dexDetail) return;
    dexSel = id;
    var cells = dexGrid.querySelectorAll(".sf-cell");
    for (var i = 0; i < cells.length; i++) cells[i].removeAttribute("data-sel");
    var cur = dexGrid.querySelector('[data-id="' + id + '"]');
    if (cur) cur.setAttribute("data-sel", "1");
    var got = save.dex[id] || 0;
    var meta = save.dexMeta[id] || {};
    var cv = dexDetail.querySelector("canvas");
    if (cv) root.Art.fish(cv, f, got ? "normal" : "silhouette", 0);
    var b = dexDetail.querySelector("b");
    var span = dexDetail.querySelector("span");
    if (got) {
      if (b) b.textContent = f.name + "  ×" + got;
      if (span) span.textContent = f.habitat + " · 稀有度 " + f.rarity + " · 最大 " + (meta.w || "-") + " g · 最高价值 " + (meta.v || "-");
    } else {
      if (b) b.textContent = "未发现";
      if (span) span.textContent = f.habitat + " · 稀有度 " + f.rarity + " · 还没钓到过";
    }
  }

  function openDex() {
    if (!dexView || !root.Sea) return;
    dexOpen = true;
    dexView.hidden = false;
    if (game) game.stop();
    buildDex();
    var b = dexDetail.querySelector("b");
    var span = dexDetail.querySelector("span");
    if (b) b.textContent = "点一条已钓到的鱼";
    if (span) span.textContent = "未发现的鱼只显示剪影";
    var cv = dexDetail.querySelector("canvas");
    if (cv) {
      var g = cv.getContext("2d");
      g.clearRect(0, 0, cv.width, cv.height);
    }
    dexSel = -1;
  }

  function closeDex() {
    dexOpen = false;
    if (dexView) dexView.hidden = true;
    if (game) game.start();
  }

  function open() {
    if (panel) return;
    if (!root.SnowFishing) return;
    panel = document.createElement("div");
    panel.className = "sf-panel";
    panel.innerHTML =
      '<div class="sf-head"><span class="sf-title">摸鱼</span><span class="sf-live" title="AI 生成时鱼口更好"></span>' +
      '<span class="sf-stat"></span>' +
      '<button class="sf-icon-btn sf-opts" type="button" title="透明度与老板键" aria-label="设置" aria-expanded="false">' + GEAR_ICON + '</button>' +
      '<button class="sf-close" type="button" title="收起" aria-label="收起">×</button></div>' +
      '<canvas class="sf-canvas" tabindex="0" aria-label="钓鱼小游戏"></canvas>' +
      '<div class="sf-foot"><span class="sf-tip"></span><button class="sf-dex" type="button" title="查看图鉴"></button></div>' +
      '<div class="sf-pop" hidden>' +
      '<div class="sf-row"><span class="sf-label">透明度</span>' +
      '<input class="sf-range" type="range" min="' + OPACITY_MIN + '" max="100" step="1" value="100" aria-label="界面透明度">' +
      '<span class="sf-val">100%</span></div>' +
      '<div class="sf-row"><span class="sf-label">老板键</span><button class="sf-key" type="button" title="点击后按下新组合键">Ctrl + Shift + H</button></div>' +
      '<div class="sf-hint">点按键再按新组合键，Esc 取消；隐藏后对局继续，再按一次恢复。</div>' +
      '</div>' +
      '<div class="sf-dex-view" hidden>' +
      '<div class="sf-dex-head"><span class="sf-dex-title">图鉴</span>' +
      '<button class="sf-icon-btn sf-dex-close" type="button" title="关闭图鉴" aria-label="关闭图鉴">×</button></div>' +
      '<div class="sf-dex-grid"></div>' +
      '<div class="sf-detail"><canvas width="128" height="80"></canvas>' +
      '<div class="sf-detail-txt"><b>点一条已钓到的鱼</b><span>未发现的鱼只显示剪影</span></div></div>' +
      '</div>';

    document.body.appendChild(panel);
    liveDot = panel.querySelector(".sf-live");
    statEl = panel.querySelector(".sf-stat");
    tipEl = panel.querySelector(".sf-tip");
    dexEl = panel.querySelector(".sf-dex");
    dexView = panel.querySelector(".sf-dex-view");
    dexGrid = panel.querySelector(".sf-dex-grid");
    dexTitle = panel.querySelector(".sf-dex-title");
    dexDetail = panel.querySelector(".sf-detail");

    var canvas = panel.querySelector(".sf-canvas");
    game = root.SnowFishing.create(canvas, {
      onPhase: function (S) { refreshText(S); },
      onTick: function (S) { refreshText(S); },
      onCatch: onCatch
    });
    game.setStreaming(streaming);
    game.start();
    refreshText(game.state());
    refreshPos();
    applyOpacity(opacity);
    bindOptions();
    bindDrag(panel.querySelector(".sf-head"));
    dexEl.addEventListener("click", openDex);
    panel.querySelector(".sf-dex-close").addEventListener("click", closeDex);
    if (btn) btn.setAttribute("aria-pressed", "true");

    panel.querySelector(".sf-close").addEventListener("click", close);
    canvas.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      canvas.focus();
      game.press();
    });
    var up = function (e) {
      if (e && e.pointerId !== undefined) {
        try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
      }
      game.release();
    };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("lostpointercapture", up);
    canvas.addEventListener("keydown", function (e) {
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        if (!e.repeat) game.press();
      }
    });
    canvas.addEventListener("keyup", function (e) {
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        game.release();
      }
    });
    canvas.focus();
    if (btn) btn.setAttribute("data-on", "1");
  }

  function close() {
    if (game) {
      game.destroy();
      game = null;
    }
    if (panel) {
      panel.remove();
      panel = null;
    }
    if (btn) btn.setAttribute("data-on", "0");
    hidden = false;
    recording = false;
    dexOpen = false;
    dexSel = -1;
    optsBtn = pop = rangeEl = valEl = keyBtn = null;
    dexView = dexGrid = dexTitle = dexDetail = null;
    liveDot = statEl = tipEl = dexEl = null;
    lastTip = "";
  }

  function makeButton() {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "sf-btn";
    b.innerHTML = FISH_ICON;
    b.title = "摸鱼 · 等一等再干活";
    b.setAttribute("aria-label", "摸鱼小游戏");
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      if (panel) {
        if (hidden) setHidden(false);
        else close();
      } else {
        open();
      }
    });
    return b;
  }

  function slotFor() {
    if (!root.snow || !root.snow.slot) return null;
    return root.snow.slot("topbar.actions") || root.snow.slot("chat.input.actions");
  }

  function mount() {
    var slot = slotFor();
    if (!slot) return false;
    if (btn && btn.parentNode === slot) return true;
    if (!btn) btn = makeButton();
    slot.appendChild(btn);
    if (panel && !pos) refreshPos();
    return true;
  }

  function bindStream() {
    if (!root.snow || !root.snow.on) return;
    var sync = function (v) {
      streaming = !!v;
      if (game) game.setStreaming(streaming);
      if (panel && game) refreshText(game.state());
      if (liveDot) liveDot.setAttribute("data-on", streaming ? "1" : "0");
    };
    root.snow.on("stream-start", function () { sync(true); });
    root.snow.on("stream-end", function () { sync(false); });
    root.snow.on("conversation-change", function () {
      sync(root.snow.context && root.snow.context.isStreaming);
    });
    if (root.snow.context) sync(root.snow.context.isStreaming);
  }

  function boot() {
    if (!root.snow || !root.snow.style) return;
    root.snow.style(CSS);
    bindStream();
    var tries = 0;
    var seek = root.setInterval(function () {
      tries++;
      if (mount() || tries > 240) root.clearInterval(seek);
    }, 500);
    var beat = root.setInterval(function () {
      if (!mount() && panel) close();
      else if (panel && !pos) refreshPos();
    }, 1500);

    root.addEventListener("resize", function () {
      if (panel) refreshPos();
    });

    root.addEventListener("keydown", function (e) {
      if (recording) {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === "Escape") {
          recording = false;
          if (keyBtn) {
            keyBtn.removeAttribute("data-rec");
            keyBtn.textContent = fmtKey(hotkey);
          }
          return;
        }
        var combo = comboOfEvent(e);
        if (!combo) return;
        hotkey = combo;
        GM.set(HOTKEY_KEY, hotkey);
        recording = false;
        if (keyBtn) {
          keyBtn.removeAttribute("data-rec");
          keyBtn.textContent = fmtKey(hotkey);
        }
        return;
      }
      if (e.repeat) return;
      if (!matchesHotkey(e)) return;
      e.preventDefault();
      e.stopPropagation();
      if (!panel) open();
      else setHidden(!hidden);
    }, true);

    if (root.snow.onCleanup) {
      root.snow.onCleanup(function () {
        close();
        if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
        btn = null;
        root.clearInterval(seek);
        root.clearInterval(beat);
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  root.SnowFishingUI = { open: open, close: close, save: save, game: function () { return game; }, button: function () { return btn; } };
})(typeof window === "undefined" ? globalThis : window);
