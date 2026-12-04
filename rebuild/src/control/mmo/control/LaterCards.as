package mmo.control
{
   import flash.utils.getDefinitionByName;

   /**
    * LATER: 战术卡 of later activities the January 2013 materialdata (PetCardData) lacks, added at
    * start so their name and picture show (petcard/view<id>): 幻象格杀者's 格杀之刃 (September 2013,
    * server casekill.ts), 盼达博士's 专属紫装, 兰斯's and 艾恩's (2014, holyarea.ts), 雀皇紫辰's 星辉雀皇 金装
    * (sihuang.ts: of the later four places and 雀皇紫辰's alone, numbers the 2013 cards cannot keep), 圣帝奥天's
    * 圣帝巨刃 (aotiansuper.ts). Their numbers are lost or do not fit: they add nothing and are not worn
    * (petcards.ts LATER_CARDS).
    */
   public class LaterCards
   {
      /** [id, name, type (0 A, 1 B, 2 C), grade (0 斗士, 1 武者, 2 勇者), description]. */
      private static const ROWS:Array = [
         [66, "格杀之刃", 1, 2, "战胜幻象格杀者3次获得的战术卡。"],
         // 盼达博士的心愿's 专属紫装 (May 2014, holyarea.ts): 研究中心's and the three for 星币.
         [449, "盼达巨炮", 1, 2, "盼达博士的专属紫装。"],
         [450, "盼达钢盾", 2, 2, "盼达博士的专属紫装。"],
         [451, "盼达护符", 0, 2, "盼达博士的专属紫装。"],
         [452, "盼达战靴", 0, 2, "盼达博士的专属紫装。"],
         // 盼达科技屋's (May 2014, holyarea.ts): for 实验室奖章.
         [441, "兰斯之刃", 1, 2, "兰斯的专属装备。"],
         [442, "兰斯之盾", 2, 2, "兰斯的专属装备。"],
         [443, "兰斯护符", 0, 2, "兰斯的专属装备。"],
         [444, "兰斯之靴", 0, 2, "兰斯的专属装备。"],
         // 艾恩皇子的复国之路's (April 2014, holyarea.ts): one for each 篇章.
         [384, "艾恩皇家护靴", 0, 2, "艾恩的专属装备。"],
         [378, "艾恩皇家护符", 0, 2, "艾恩的专属装备。"],
         [382, "艾恩皇家护盾", 2, 2, "艾恩的专属装备。"],
         [380, "艾恩皇家圣剑", 1, 2, "艾恩的专属装备。"],
         // 雀皇紫辰's 史诗挑战 (September 2014, sihuang.ts): the 星辉雀皇 金装, a 封印's each.
         [813, "星辉雀皇战靴", 0, 2, "雀皇紫辰的专属金装。"],
         [805, "星辉雀皇护盾", 2, 2, "雀皇紫辰的专属金装。"],
         [809, "星辉雀皇护符", 0, 2, "雀皇紫辰的专属金装。"],
         [801, "星辉雀皇法杖", 1, 2, "雀皇紫辰的专属金装。"],
         // 奥天超合体's 圣帝巨刃 (June 2014, aotiansuper.ts), for 128 星币; its words the live row's.
         [498, "圣帝巨刃", 1, 2, "速度+46,攻击+52"]
      ];

      public static function install():void
      {
         var data:Object, Card:Class;
         try
         {
            data = Object(getDefinitionByName("mmo.materialdata.PetCardData")).data;
            Card = getDefinitionByName("mmo.interfaces.material.petcard.PetCard") as Class;
         }
         catch (e:Error)
         {
            return;
         }
         for each (var r:Array in ROWS)
         {
            if (data[String(r[0])] != null) continue;
            data[String(r[0])] = new Card(r[0], r[1], false, 0, false, 0, 0, r[2], r[3], 0, 0, 0, 0, 0, 0, r[4]);
         }
      }
   }
}
