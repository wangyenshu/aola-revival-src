package mmo.control
{
   import flash.utils.getDefinitionByName;
   import mmo.interfaces.material.item.Item;
   import mmo.interfaces.material.petstone.EvolutionStone;
   import mmo.interfaces.material.petstone.SkillStone;

   /**
    * REVIVAL. Items of the activities after January 2013 that the January material table
    * (library/materialdata) lacks or has otherwise, added to it at start as the August 2013 table
    * has them: the 剑魂 and 封印 of 夜王复出！狼王再现！ (February 2013; the 封印 are not in the
    * January table, whose 剑魂 are the 2012 activity's, for 蓝宝石 only and without a 星币 price).
    * Their icons are the era files (item/view707–709 of 21 February 2013). The server has the
    * same rows (wnking.ts). And the 火纹徽章 and 水纹徽章 of 星辉之城 (March 2013, starshine.ts).
    */
   public class LaterItems
   {
      private static const ROWS:Array = [
         [565, "光之剑魂", 9, 0, 70, 1, 0, false, false, 1, "集齐光之剑魂、王之剑魂、灵之剑魂后，可以获得狼王迪洛斯。"],
         [566, "王之剑魂", 9, 0, 100, 1, 0, false, false, 1, "集齐光之剑魂、王之剑魂、灵之剑魂后，可以获得狼王迪洛斯。"],
         [567, "灵之剑魂", 9, 0, 130, 1, 0, false, false, 1, "集齐光之剑魂、王之剑魂、灵之剑魂后，可以获得狼王迪洛斯。"],
         [707, "幽之封印", 9, 0, 70, 1, 0, false, false, 1, "集齐幽、暗、冥三个封印，就可以召唤夜王了。"],
         [708, "暗之封印", 9, 0, 100, 1, 0, false, false, 1, "集齐幽、暗、冥三个封印，就可以召唤夜王了。"],
         [709, "冥之封印", 9, 0, 130, 1, 0, false, false, 1, "集齐幽、暗、冥三个封印，就可以召唤夜王了。"],
         // 星辉之城's 徽章 (March 2013; starshine.ts): their icons are item/view711 and view712.
         [711, "火纹徽章", 9, 0, 0, 50, 10, false, true, 9999, "可用来挑战火系大师，将小星诺进化成火星诺。"],
         [712, "水纹徽章", 9, 0, 0, 999, 10, false, false, 9999, "可用来挑战水星诺，将小星诺进化成水星诺。"],
         // 前进吧！木星诺！'s 果实手套 and 奋起吧！冰星诺！'s 冰晶 (March 2013; xingnuo.ts): their icons are
         // item/view717 and view728.
         [717, "果实手套", 9, 0, 0, 999, 10, false, true, 9999, "用来参加“前进吧！木星诺！”活动，一个果实手套可以摘一次果实！"],
         [728, "冰晶", 9, 0, 0, 300, 10, false, false, 9999, "可用来参加“奋起吧！冰星诺”活动。"],
         // 升级果 (July 2013): 龙魂经验迷宫's 周六日 gift (August 2014; dragonmaze.ts), its icon item/view815.
         [815, "升级果", 7, 0, 0, 999, 0, false, false, 9999, "使用后亚比等级提升1级"],
         // 亚希国's 圣剑之力 and 净化晶石 (June 2013; yaxi.ts): their icons are item/view808 and view812.
         [808, "圣剑之力", 9, 0, 0, 999, 10, false, true, 9999, "可用于开启圣剑守护者挑战。"],
         [812, "净化晶石", 9, 0, 0, 999, 10, false, true, 9999, "可用于净化命运钢琴的部件。"],
         // 小心！桃乐丝！'s 魔法币 (April 2013; taolesi.ts): 1 星币 each, its icon item/view760.
         [760, "魔法币", 9, 0, 1, 999, 10, false, true, 9999, "每次营救桃乐丝需要5个魔法币。"],
         // 麻吉号's 美食币 (May 2013; majicorsair.ts): 1 星币 each, its icon item/view768.
         [768, "美食币", 9, 0, 1, 999, 10, false, true, 9999, "投入美食机，帮斑比搭配出套餐。"],
         // 火之道馆's, 木之道馆's and 水之道馆's 印 (July 2013; herotower.ts): won in their 副本, spent in their 奖励兑换;
         // their icons item/view817, view831 and view835 (their 2013 descriptions are lost).
         [817, "火之印", 9, 0, 0, 999, 10, false, false, 9999, ""],
         [831, "木之印", 9, 0, 0, 999, 10, false, false, 9999, ""],
         [835, "水之印", 9, 0, 0, 999, 10, false, false, 9999, ""],
         // 宇宙海盗王's 挑战勋章 (May 2013; pirateking.ts): the live table's row, its icon item/view784.
         [784, "挑战勋章", 9, 0, 0, 999, 0, false, false, 9999, "可以在宇宙海盗王活动中强化麻吉号队员。"],
         // 重生的星瞬's 瞬之魄 (October 2014; rebornstar.ts): the live table's row, its icon item/view1662.
         [1662, "瞬之魄", 9, 0, 0, 999, 10, false, true, 9999, "蕴含星瞬力量的能量碎片。"],
         // 光石之阵's 光石 (November 2013; newheroking.ts): its icon item/view906.
         [906, "光石", 9, 0, 0, 999, 10, false, true, 9999, "光石可用来兑换奖励哦！"],
         // 黑翼社's (November 2013; blackwing.ts): 天怒挑战's 星焱碎片, 挑战瞳灵's 瞳术封印, 挑战星皇's 星之水晶
         // (5, 1 and 3 星币, their panels' prices); their icons item/view899, view905 and view909.
         [899, "星焱碎片", 9, 0, 5, 999, 10, false, true, 9999, "集齐30个星焱碎片可以兑换天怒亚比蛋哦！"],
         [905, "瞳术封印", 9, 0, 1, 999, 10, false, true, 9999, "可以封印天怒和天煞，也可以获得战斗祝福，挑战瞳灵更轻松！"],
         [909, "星之水晶", 9, 0, 3, 999, 10, false, true, 9999, "可以封印星皇操控的星神，挑战星皇更容易！"],
         // 轰鸣道馆's 鸣之封印 (1 星币; hongming.ts): 莫奈向前冲 gives it, 雷霆挑战 and 万钧挑战 spend it; its
         // name and words as the later material data has them, its icon item/view924.
         [924, "莫奈向前冲-鸣之封印", 9, 0, 1, 999, 10, false, true, 9999, "挑战雷霆、万钧的活动使用"],
         // 双生机甲's 源之烙印 (January 2014, 4 星币; twinmecha.ts), its words as the later material data has
         // them; its icon item/view1042.
         [1042, "源之烙印", 9, 0, 4, 999, 10, false, true, 9999, "用于兑换炽天亚比蛋"],
         // 擎空's 双生机甲 (9 January 2014; twinmecha.ts): 源之印记, the live table's row; its icon item/view1038.
         [1038, "源之印记", 9, 0, 0, 999, 10, false, true, 9999, "可以用于兑换擎空亚比蛋"],
         // 炎龙之子——炎·阳！ (September 2013, yanyang.ts): 炎之能量, for its 祝福 (the live table's row); its icon
         // item/view859.
         [859, "炎之能量", 9, 0, 0, 999, 10, false, true, 9999, "在“满级大抽奖”中获得，可用于炎阳挑战。"],
         // 冰龙之子——冰罗皇 (December 2013, duoduoluo.ts): 冰印 (the live table's row); its icon item/view994.
         [994, "冰印", 9, 0, 1, 999, 10, false, true, 9999, "冰龙之子-冰罗皇活动中获得"],
         // 光龙之子——圣·天伊 (January 2014, lightdragon.ts): 伊乐进化石 (the live table's row); its icon item/view1039.
         [1039, "伊乐进化石", 7, 0, 0, 999, 0, false, false, 9999, "可以使伊乐进化成圣•天伊。进化后的亚比学习力清零，等级为1级。"],
         // 幻象格杀者's (September 2013; casekill.ts): 战胜5次 (or 60 星币), its icon item/view855.
         [855, "原界剥离技能石", 9, 0, 0, 999, 10, false, true, 9999, "战胜幻象格杀者5次获得的技能石。"],
         // 联盟挑战回归's 技能石 (December 2013; leaguechallenge.ts), as the later table has them; their icons
         // item/view935 and view762.
         [935, "永夜轮舞曲", 7, 0, 0, 999, 0, false, false, 9999, "夜兰专属技能石"],
         [762, "七重天堂", 7, 0, 0, 999, 0, false, false, 9999, "啸天侠专属技能石。"],
         // 灵兽宫主's 技能石 (March 2013; lingshou.ts), as the later table has it; its icon item/view854.
         [854, "苍穹瞬光", 7, 0, 0, 999, 0, false, false, 9999, "苍穹圣龙专属技能石。"],
         // 神兵小盾's six 元素 (July 2013; godice.ts): 1 星币 for 10 in its panel; their icons item/view818–823.
         [818, "烈钢", 9, 0, 0, 9999, 10, false, true, 9999, "帮小盾集齐6种元素，每集齐1次就能升10级哦！"],
         [819, "冰钻", 9, 0, 0, 9999, 10, false, true, 9999, "帮小盾集齐6种元素，每集齐1次就能升10级哦！"],
         [820, "硬铁", 9, 0, 0, 9999, 10, false, true, 9999, "帮小盾集齐6种元素，每集齐1次就能升10级哦！"],
         [821, "暗金", 9, 0, 0, 9999, 10, false, true, 9999, "帮小盾集齐6种元素，每集齐1次就能升10级哦！"],
         [822, "青铜", 9, 0, 0, 9999, 10, false, true, 9999, "帮小盾集齐6种元素，每集齐1次就能升10级哦！"],
         [823, "白银", 9, 0, 0, 9999, 10, false, true, 9999, "帮小盾集齐6种元素，每集齐1次就能升10级哦！"],
         // 时空要塞's (April 2014; macross.ts): 乐酷乐酷's 方块能量 (2 星币), 菲洛的迷阵's 菲洛好感 and its
         // 菲洛免战必过牌 (for 裂空菲洛's 重振之试炼); their icons item/view1205–1207.
         [1205, "方块能量", 9, 0, 2, 9999, 10, false, true, 9999, "收集方块能量，重组乐酷乐酷的身体！"],
         [1206, "菲洛免战必过牌", 9, 0, 0, 1, 10, false, true, 1, "可以直接通过裂空菲洛的重振之试炼。"],
         [1207, "菲洛好感", 9, 0, 0, 9999, 10, false, true, 9999, "菲洛好感可用来兑换奖励哦！"],
         // 云空之国's (May 2014; holyarea.ts): 盼达博士的心愿's 数码能源石 and its 净水站's 万众天赋果
         // (of February 2013, not in the January tables); their icons item/view1276 and item/view681.
         [1276, "数码能源石", 9, 0, 5, 999, 10, false, true, 9999, "“盼达博士的心愿”活动为城市建设注入能源的重要道具"],
         [681, "万众天赋果", 7, 0, 50, 999, 0, false, false, 999, "对天赋万众瞩目以下的亚比使用，可以瞬间将亚比天赋提升至万众瞩目哦！"],
         // 盼达科技屋's 实验室奖章 (数码迷城大冒险, 3 星币; holyarea.ts); its icon item/view1274.
         [1274, "实验室奖章", 9, 0, 3, 999, 10, false, true, 9999, "用来兑换“数码迷城大冒险”活动奖励的奖章"],
         // 天极宝藏洞's 天极宝石 (2 星币, the 珍贵 5; holyarea.ts); their icons item/view1278–1281.
         [1278, "天极黄宝石", 9, 0, 2, 999, 10, false, true, 9999, "能够在《天极宝藏洞》活动中兑换奖励的宝石"],
         [1279, "天极红宝石", 9, 0, 2, 999, 10, false, true, 9999, "能够在《天极宝藏洞》活动中兑换奖励的宝石"],
         [1280, "天极绿宝石", 9, 0, 2, 999, 10, false, true, 9999, "能够在《天极宝藏洞》活动中兑换奖励的宝石"],
         [1281, "天极珍贵宝石", 9, 0, 5, 999, 10, false, true, 9999, "能够在《天极宝藏洞》活动中兑换奖励的宝石"],
         // 荒之雪原大冒险's 冰原石 (8 星币), 冰原石碎片 (2 星币) and 雪冰晶 (holyarea.ts); their icons item/view1286,
         // view1287 and view1304.
         [1286, "冰原石", 9, 0, 8, 999, 10, false, true, 9999, "可兑换云空战骑亚比蛋的代币"],
         [1287, "冰原石碎片", 9, 0, 2, 999, 10, false, true, 9999, "可用于抽奖的代币"],
         [1304, "雪冰晶", 9, 0, 0, 999, 10, false, true, 9999, "用于进入“镶嵌冰原石”"],
         // 天启七星's (July–September 2014; apocstars.ts): each star's 星之力 (1 星币), the last four's 魂晶
         // (3 星币) and the 技能石, as the later table has them; their icons item/view1400 … view1639.
         [1400,"贪狼星之力",9,0,1,999,10,false,true,9999,"在“天启七星 贪狼”中培养贪狼的重要能量"],
         [1401,"破釜沉舟",7,0,40,999,10,false,true,9999,"贪狼的专属技能石"],
         [1402,"启•天枢",7,0,40,999,10,false,true,9999,"贪狼的专属技能石"],
         [1412,"巨门星之力",9,0,1,999,10,false,true,9999,"在《天启七星 巨门》中培养巨门的重要能量"],
         [1413,"万物皆空",7,0,40,999,10,false,true,9999,"巨门的专属技能石"],
         [1414,"启•天璇",7,0,40,999,10,false,true,9999,"巨门的专属技能石"],
         [1421,"禄存星之力",9,0,1,999,0,false,false,9999,"在《天启七星 禄存》中培养禄存的重要能量"],
         [1422,"风驰电掣",7,0,40,999,0,false,false,9999,"禄存的专属技能石"],
         [1423,"启·天玑",7,0,40,999,0,false,false,9999,"禄存的专属技能石"],
         [1521,"文曲星之力",9,0,1,999,0,false,false,9999,"在天启七星·文曲中培养文曲的重要能量"],
         [1522,"潜能魂晶",9,0,3,999,0,false,false,9999,"完成文曲潜能突破的珍贵能量"],
         [1523,"北斗之法",7,0,30,999,0,false,false,9999,"文曲专属技能石"],
         [1524,"启·天权",7,0,40,999,0,false,false,9999,"文曲专属技能石"],
         [1525,"暗度陈仓",7,0,40,999,0,false,false,9999,"文曲专属技能石"],
         [1553,"廉贞星之力",9,0,1,999,0,false,false,9999,"在天启七星·廉贞中培养廉贞的重要能量"],
         [1554,"特防魂晶",9,0,3,999,0,false,false,9999,"完成廉贞潜能突破的珍贵能量"],
         [1555,"北斗之芒",7,0,30,999,0,false,false,9999,"廉贞专属技能石"],
         [1556,"启·玉衡",7,0,40,999,0,false,false,9999,"廉贞专属技能石"],
         [1557,"厚积薄发",7,0,40,999,0,false,false,9999,"廉贞专属技能石"],
         [1604,"北斗之雷",7,0,0,999,10,false,true,9999,"武曲专属技能石"],
         [1605,"捕风捉影",7,0,0,999,10,false,true,9999,"武曲专属技能石"],
         [1606,"启·开阳",7,0,0,999,10,false,true,9999,"武曲专属技能石"],
         [1607,"体力魂晶",9,0,3,999,0,false,false,9999,"完成武曲潜能突破的珍贵能量"],
         [1624,"武曲星之力",9,0,0,99,0,false,false,999,"在天启七星·武曲中培养武曲的重要能量"],
         [1635,"瑶光星之力",9,0,1,999,0,false,false,9999,"在天启七星·瑶光中培养瑶光的重要能量"],
         [1636,"神机魂晶",9,0,3,999,0,false,false,9999,"完成瑶光潜能突破的珍贵能量"],
         [1637,"北斗之皇",7,0,30,999,0,false,false,9999,"瑶光专属技能石"],
         [1638,"一骑当千",7,0,40,999,0,false,false,9999,"瑶光专属技能石"],
         [1639,"启·无极",7,0,40,999,0,false,false,9999,"瑶光专属技能石"],
         // 球球小黑奇妙冒险's first prize (June 2014; deepsea.ts): its icon item/view1342.
         [1342,"球球小黑进化石",7,0,0,999,10,false,true,9999,"可以将小黑进化为球球小黑"],
         // 圣域大乱斗's (May 2014; holymelee.ts): its 奖章 and three 道具; their icons item/view1322–1325.
         [1322,"圣域奖章",9,0,2,999,10,false,true,9999,"可用于兑换《圣域大乱斗》活动的奖励。"],
         [1323,"遥控骰子",9,0,5,999,10,false,true,9999,"《圣域大乱斗》活动中可以使用的道具，能够指定投掷的点数。"],
         [1324,"圣域宝石",9,0,5,999,10,false,true,9999,"《圣域大乱斗》活动中可以使用的道具，能够指定全场的圣域。"],
         [1325,"神圣祝福",9,0,5,999,10,false,true,9999,"《圣域大乱斗》活动中可以使用的道具，能够让下一场战斗获得强力祝福。"],
         // 光翼联盟's (December 2013 – February 2014; alliance.ts): 联盟币, the 公会's 勋章, the 魔力炼金瓶, 加比's 进化石, and the
         // 转盘's 万众天赋果 and 王者无敌果; their icons item/view<id>.
         [940,"联盟币",9,0,0,9999,10,false,true,65535,"用于在光翼联盟兑换丰厚奖励"],
         [939,"训练师勋章",9,0,0,999,10,false,true,9999,"完成训练师订单可获得，用来兑换奖励。"],
         [987,"炼金师勋章",9,0,0,999,10,false,true,9999,"完成炼金订单可获得，用于兑换奖励。"],
         [991,"光翼联盟兑奖-魔力炼金瓶",9,0,0,999,10,false,false,9999,"光翼联盟兑奖活动中兑换奖励"],
         [934,"使者加比进化石",7,0,0,999,10,false,true,9999,"作用：可以使加比进化成使者加比。进化后的亚比学习力清零，等级为1级。"],
         [958,"训练师加比进化石",7,0,0,999,10,false,true,9999,"训练师加比进化石"],
         [996,"炼金师加比进化石",7,0,0,999,0,false,false,9999,"炼金师加比的进化石"],
         [1127,"光加比进化石",7,0,0,999,0,false,false,9999,"加比进化石，可将加比进化为光加比。"],
         [1128,"翼加比进化石",7,0,0,999,0,false,false,9999,"加比进化石，可将加比进化为翼加比。"],
         [1129,"梦想加比进化石",7,0,0,999,0,false,false,9999,"加比进化石，可将加比进化为梦想加比。"],
         [1130,"勇气加比进化石",7,0,0,999,0,false,false,9999,"加比进化石，可将加比进化为勇气加比。"],
         [1131,"智慧加比进化石",7,0,0,999,0,false,false,9999,"加比进化石，可将加比进化为智慧加比。"],
         [681,"万众天赋果",7,0,50,999,0,false,false,999,"对天赋万众瞩目以下的亚比使用，可以瞬间将亚比天赋提升至万众瞩目哦！"],
         [1070,"王者无敌果",7,0,200,999,0,false,false,9999,"对天赋王者无敌以下的亚比使用，可以瞬间将亚比提升至王者无敌哦！"],
         // 训练师公会's (trainer.ts): 经验币, 天赋币, 学习力币 and the 订单's 魔法棒.
         [936,"经验币",9,0,0,9999,1,false,true,65535,"参加训练课程、完成训练师每日任务或在训练基地训练获得，可在经验乐园使用。"],
         [937,"天赋币",9,0,0,9999,1,false,true,65535,"参加训练课程、完成训练师每日任务或在训练基地训练获得，可在天赋乐园使用。"],
         [938,"学习力币",9,0,0,9999,1,false,true,65535,"参加训练课程、完成训练师每日任务或在训练基地训练获得，可在学习力乐园使用。"],
         [941,"魔法棒",9,0,0,999,10,false,false,9999,"用来刷新大联盟赏金订单。"],
         // 炼金师公会's (alchemist.ts): its 15 materials (1 to 3 星), the 11 cards its 熔炉 makes (the later table's own type 14,
         // which the 2013 bag has not: 9 here; their words, the later table's being empty, the 公会's own Alchemist_FodderConfig),
         // and the 迷你双倍经验器 a card becomes; their icons item/view<id>.
         [961,"白色绒羽",9,0,0,999,10,false,true,9999,"炼金师1星材料， 完成炼金师课程、日常任务或魔法材料屋中获得。"],
         [962,"蓝色绒羽",9,0,0,999,10,false,true,9999,"炼金师2星材料，由白色绒羽和白色魔法药剂炼制而成。"],
         [963,"紫色绒羽",9,0,0,999,10,false,true,9999,"炼金师3星材料，由蓝色绒羽和蓝色魔法药剂炼制而成。"],
         [964,"白色玄铁",9,0,0,999,10,false,true,9999,"炼金师1星材料， 完成炼金师课程、日常任务或魔法材料屋中获得。"],
         [965,"蓝色玄铁",9,0,0,999,10,false,true,9999,"炼金师2星材料，由白色玄铁和白色雨花石炼制而成。"],
         [966,"紫色玄铁",9,0,0,999,10,false,true,9999,"炼金师3星材料，由蓝色玄铁和蓝色雨花石炼制而成。"],
         [967,"白色雨花石",9,0,0,999,10,false,true,9999,"炼金师1星材料， 完成炼金师课程、日常任务或魔法材料屋中获得。"],
         [968,"蓝色雨花石",9,0,0,999,10,false,true,9999,"炼金师2星材料，由白色雨花石和白色绒羽炼制而成。"],
         [969,"紫色雨花石",9,0,0,999,10,false,true,9999,"炼金师3星材料，由蓝色雨花石和蓝色绒羽炼制而成。"],
         [970,"白色数码芯片",9,0,0,999,10,false,true,9999,"炼金师1星材料， 完成炼金师课程、日常任务或魔法材料屋中获得。"],
         [971,"蓝色数码芯片",9,0,0,999,10,false,true,9999,"炼金师2星材料，由白色数码芯片和白色玄铁炼制而成。"],
         [972,"紫色数码芯片",9,0,0,999,10,false,true,9999,"炼金师3星材料，由蓝色数码芯片和蓝色玄铁炼制而成。"],
         [973,"白色魔法药剂",9,0,0,999,10,false,true,9999,"炼金师1星材料， 完成炼金师课程、日常任务或魔法材料屋中获得。"],
         [974,"蓝色魔法药剂",9,0,0,999,10,false,true,9999,"炼金师2星材料，由白色魔法药剂和白色数码芯片炼制而成。"],
         [975,"紫色魔法药剂",9,0,0,999,10,false,true,9999,"炼金师3星材料，由蓝色魔法药剂和蓝色数码芯片炼制而成。"],
         [976,"初级体力糖卡",9,0,0,999,10,false,true,9999,"由白色绒羽和白色玄铁炼制而成。可转化成初级体力糖。"],
         [977,"高级体力糖卡",9,0,0,999,10,false,true,9999,"由白色绒羽、白色玄铁和白色雨花石炼制而成。可转化成高级体力糖。"],
         [978,"初级活力豆卡",9,0,0,999,10,false,false,9999,"由白色玄铁和白色魔法药剂炼制而成。可转化成初级活力豆。"],
         [979,"高级活力豆卡",9,0,0,999,10,false,true,9999,"由白色玄铁、白色魔法药剂和白色数码芯片炼制而成。可转化成高级活力豆。"],
         [980,"学习力果实卡",9,0,0,999,10,false,true,9999,"由蓝色绒羽和蓝色玄铁炼制而成。可转化成随机学习力果实。"],
         [981,"高级摇摇果卡",9,0,0,999,10,false,true,9999,"由紫色绒羽和紫色雨花石炼制而成。可转化成高级摇摇果。"],
         [982,"迷你双倍经验器卡",9,0,0,999,10,false,true,9999,"由紫色玄铁和紫色数码芯片炼制而成。可转化成迷你双倍经验器。"],
         [983,"万众天赋果卡",9,0,0,999,10,false,true,9999,"由紫色绒羽、紫色雨花石和紫色魔法药剂炼制而成。可转化成万众天赋果。"],
         [984,"究极体力糖卡",9,0,0,999,10,false,true,9999,"由紫色绒羽和紫色玄铁炼制而成。可转化成究级体力糖。"],
         [985,"超级摇摇果卡",9,0,0,999,10,false,true,9999,"由紫色玄铁、紫色数码芯片和紫色魔法药剂炼制而成。可转化成超级摇摇果。"],
         [986,"刷新魔法棒卡",9,0,0,999,10,false,true,9999,"由蓝色玄铁和蓝色魔法药剂炼制而成。可转化成刷新魔法棒用于刷新订单。"],
         [950,"迷你双倍经验器",7,0,2,99,10,false,true,999,"使用过程中战斗经验翻倍，每个道具可使用10次（战斗胜利场次）。"],
         // 战斗力号's 经验舱 (combat.ts): its game's 冷却弹 and 重磅炸弹; their icons item/view959, view960.
         [959,"冷却弹",9,0,0,99,10,false,true,999,"联盟职业2级开启兑换"],
         [960,"重磅炸弹",9,0,0,99,10,false,true,999,"联盟职业5级开启兑换"],
         // 皮卡与小佐's (October 2013; pikazuo.ts), as the February 2013 table has them (its type 14 is 9 here, the 2013
         // bag having no page for it); their icons item/view692–701.
         [692,"超级纹章",7,0,0,1,0,false,false,1,"皮卡专属进化石。"],
         [693,"佐罗之力",7,0,0,1,0,false,false,1,"小佐专属进化石。"],
         [694,"减血祝福",9,0,3,999,0,false,false,9999,"对手亚比血量-300"],
         [695,"减攻祝福",9,0,3,999,0,false,false,9999,"对手亚比双攻-100"],
         [696,"减防祝福",9,0,3,999,0,false,false,9999,"对手亚比双防-100"],
         [697,"降级祝福",9,0,5,999,0,false,false,9999,"对手亚比降为90级"],
         [698,"伙伴之力",9,0,10,99,0,false,false,999,"参加佐罗门伙伴的试炼组队挑战获得，可兑换佐罗门进化道具“佐罗之力”。"],
         [699,"英勇之力",9,0,20,99,0,false,false,999,"参加佐罗门伙伴的试炼单人挑战获得，可兑换佐罗门进化道具“佐罗之力”。"],
         [700,"纹章碎片",9,0,3,30,0,false,false,30,"参加卡卡修超级试炼获得，可兑换卡卡修进化道具“超级纹章”"],
         [701,"超级之力",9,0,20,3,0,false,false,3,"参加卡卡修超级试炼获得，可兑换卡卡修进化道具“超级纹章”"],
         // The 狂欢 bags of October 2013 (activity131017/bluebingegiftbag; giftbags.ts opens them): the later table's rows.
         [880,"战魂猛犸礼包",11,0,188,99,0,false,false,999,"战魂猛犸亚比蛋×1；经验20万"],
         [881,"狂欢冲级礼包",11,0,88,99,0,false,false,999,"三倍经验器×1；双倍学习器×2；寻宝雷达×3；自动战斗仪×2；经验10W"],
         // 三国群英会—人中吕布，马中赤兔's 群英令—战 (October 2013; sanguo1.ts): the later table's row, its icon item/view878.
         [878,"群英令—战",9,0,0,999,10,false,true,9999,"通过“三国群英会—人中吕布，马中赤兔”挑战获得，可用来兑换吕布和赤兔马的亚比蛋"],
         // 三国群英会—觉醒吧！卧龙诸葛's 群英令—幻 (October 2013; sanguo2.ts): the later table's row, its icon item/view894.
         [894,"群英令—幻",9,0,0,999,10,false,true,9999,"通过“三国群英会—觉醒吧！卧龙诸葛”挑战获得，可用来兑换诸葛亮和迷雾龙的亚比蛋 "],
         // 风暴龙's 能量 (April 2014; stormdragon.ts): the later table's rows (their icons item/view1209–1212) without
         // their buy-back value (10), which the 2013 buy dialog would take for a price in 晶币 (twice it): 7 星币, as there.
         [1209,"流星能量",9,0,7,999,0,false,true,9999,"在风暴龙挑战活动中可以打造风暴龙专属紫色护靴"],
         [1210,"永恒能量",9,0,7,999,0,false,true,9999,"在风暴龙挑战活动中可以打造风暴龙专属紫色护符"],
         [1211,"御龙能量",9,0,7,999,0,false,true,9999,"在风暴龙挑战活动中可以打造风暴龙专属紫色护盾"],
         [1212,"破宇能量",9,0,7,999,0,false,true,9999,"在风暴龙挑战活动中可以打造风暴龙专属紫色武器"],
         // 王者之塔's (October 2013; kingtower.ts): 霜炎法神's four 技能石, 霜炎之力 and 王者之印, the later table's rows;
         // their icons item/view872–877.
         [872,"霜炎二重天",7,0,0,999,0,false,false,9999,"霜炎法神的专属技能石。"],
         [873,"浴火之灵",7,0,0,999,0,false,false,9999,"霜炎法神的专属技能石。"],
         [874,"玄冰噬魂",7,0,0,999,0,false,false,9999,"霜炎法神的专属技能石。"],
         [875,"焚尽十方",7,0,0,999,0,false,false,9999,"霜炎法神的专属技能石。"],
         [876,"霜炎之力",9,0,0,999,10,false,true,9999,"凝结了霜炎法神力量的结晶，可以用于兑换王者之塔内相关奖励。"],
         [877,"王者之印",9,0,0,999,10,false,true,9999,"奥拉星王者的证明，可以用于兑换王者之塔内相关奖励。"]
      ];

      /** The later PetStoneData's EvolutionStone (item, from, to), into the 2013 EVOLUTION_DATA (petitems.ts has the same). */
      private static const EVOLUTIONS:Array = [[1342, 2105, 2117], [1039, 1884, 1896],
         // 皮卡与小佐's (the February 2013 PetStoneData): 超级纹章 (皮卡 into 卡卡修), 佐罗之力 (小佐 into 佐罗门).
         [692, 1441, 1442], [693, 1439, 1440],
         // 加比's (光翼联盟): 使者, 训练师, 炼金师, 光·, 翼·, 梦想, 勇气, 智慧加比.
         [934, 1826, 1837], [958, 1826, 1858], [996, 1826, 1876], [1127, 1826, 1842], [1128, 1826, 1843], [1129, 1826, 1937], [1130, 1826, 1908], [1131, 1826, 1899]];

      /**
       * 天启七星's, 联盟挑战回归's, 灵兽宫主's and 王者之塔's 技能石 (the later PetStoneData's SkillStone: item, 亚比, skill, level), added to the 2013
       * PetStoneData's SKILL_DATA so the 亚比 bag's 道具 page teaches them (petitems.ts has the same).
       */
      private static const STONES:Array = [
         [1401, 2156, 19152, 60], [1402, 2156, 19153, 60], [1413, 2173, 6262, 60], [1414, 2173, 6263, 60],
         [1422, 2184, 12302, 60], [1423, 2184, 12303, 60], [1523, 2213, 14384, 60], [1524, 2213, 17332, 60],
         [1525, 2213, 17331, 60], [1555, 2236, 14385, 60], [1556, 2236, 21082, 60], [1557, 2236, 21081, 60],
         [1604, 2262, 14390, 60], [1605, 2262, 13320, 60], [1606, 2262, 13321, 60], [1637, 2278, 14393, 60],
         [1638, 2278, 16373, 60], [1639, 2278, 16374, 60],
         // 联盟挑战回归's: 永夜轮舞曲 (夜兰), 七重天堂 (啸天侠).
         [935, 1170, 17293, 40], [762, 1530, 19074, 60],
         // 灵兽宫主's: 苍穹瞬光 (苍穹圣龙).
         [854, 1479, 16298, 60],
         // 王者之塔's: 霜炎二重天, 浴火之灵, 玄冰噬魂, 焚尽十方 (霜炎法神).
         [872, 1767, 15299, 60], [873, 1767, 10320, 60], [874, 1767, 15300, 60], [875, 1767, 10321, 60]
      ];

      public static function install():void
      {
         var data:Object;
         try
         {
            data = Object(getDefinitionByName("mmo.materialdata.ItemData")).data;
         }
         catch (e:Error)
         {
            return;
         }
         for each (var r:Array in ROWS)
         {
            data[String(r[0])] = new Item(r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10]);
         }
         try
         {
            var stones:Object = Object(getDefinitionByName("mmo.materialdata.PetStoneData")).SKILL_DATA;
            for each (var st:Array in STONES)
            {
               if (stones[String(st[0])] == null) stones[String(st[0])] = new SkillStone(st[0], st[1], st[2], st[3]);
            }
         }
         catch (e2:Error)
         {
         }
         try
         {
            var evos:Object = Object(getDefinitionByName("mmo.materialdata.PetStoneData")).EVOLUTION_DATA;
            for each (var ev:Array in EVOLUTIONS)
            {
               if (evos[String(ev[0])] == null) evos[String(ev[0])] = new EvolutionStone(ev[0], ev[1], ev[2], 0);
            }
         }
         catch (e3:Error)
         {
         }
      }
   }
}
