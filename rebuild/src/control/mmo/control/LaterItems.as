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
         [906, "光石", 9, 0, 0, 999, 10, false, true, 9999, "光石可用来兑换奖励哦！"]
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
