package mmo.control
{
   import flash.utils.getDefinitionByName;
   import mmo.interfaces.material.item.Item;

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
         // 亚希国's 圣剑之力 and 净化晶石 (June 2013; yaxi.ts): their icons are item/view808 and view812.
         [808, "圣剑之力", 9, 0, 0, 999, 10, false, true, 9999, "可用于开启圣剑守护者挑战。"],
         [812, "净化晶石", 9, 0, 0, 999, 10, false, true, 9999, "可用于净化命运钢琴的部件。"],
         // 小心！桃乐丝！'s 魔法币 (April 2013; taolesi.ts): 1 星币 each, its icon item/view760.
         [760, "魔法币", 9, 0, 1, 999, 10, false, true, 9999, "每次营救桃乐丝需要5个魔法币。"],
         // 麻吉号's 美食币 (May 2013; majicorsair.ts): 1 星币 each, its icon item/view768.
         [768, "美食币", 9, 0, 1, 999, 10, false, true, 9999, "投入美食机，帮斑比搭配出套餐。"],
         // 光石之阵's 光石 (November 2013; newheroking.ts): its icon item/view906.
         [906, "光石", 9, 0, 0, 999, 10, false, true, 9999, "光石可用来兑换奖励哦！"],
         // 黑翼社's (November 2013; blackwing.ts): 天怒挑战's 星焱碎片, 挑战瞳灵's 瞳术封印, 挑战星皇's 星之水晶
         // (5, 1 and 3 星币, their panels' prices); their icons item/view899, view905 and view909.
         [899, "星焱碎片", 9, 0, 5, 999, 10, false, true, 9999, "集齐30个星焱碎片可以兑换天怒亚比蛋哦！"],
         [905, "瞳术封印", 9, 0, 1, 999, 10, false, true, 9999, "可以封印天怒和天煞，也可以获得战斗祝福，挑战瞳灵更轻松！"],
         [909, "星之水晶", 9, 0, 3, 999, 10, false, true, 9999, "可以封印星皇操控的星神，挑战星皇更容易！"],
         // 幻象格杀者's (September 2013; casekill.ts): 战胜5次 (or 60 星币), its icon item/view855.
         [855, "原界剥离技能石", 9, 0, 0, 999, 10, false, true, 9999, "战胜幻象格杀者5次获得的技能石。"],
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
         [1304, "雪冰晶", 9, 0, 0, 999, 10, false, true, 9999, "用于进入“镶嵌冰原石”"]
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
      }
   }
}
