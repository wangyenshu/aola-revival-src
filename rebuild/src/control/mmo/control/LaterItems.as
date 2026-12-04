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
         [1325,"神圣祝福",9,0,5,999,10,false,true,9999,"《圣域大乱斗》活动中可以使用的道具，能够让下一场战斗获得强力祝福。"]
      ];

      /** The later PetStoneData's EvolutionStone (item, from, to), into the 2013 EVOLUTION_DATA (petitems.ts has the same). */
      private static const EVOLUTIONS:Array = [[1342, 2105, 2117], [1039, 1884, 1896]];

      /**
       * 天启七星's and 联盟挑战回归's 技能石 (the later PetStoneData's SkillStone: item, 亚比, skill, level), added to the 2013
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
         [854, 1479, 16298, 60]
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
