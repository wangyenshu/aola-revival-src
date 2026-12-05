package mmo.control
{
   import flash.utils.getDefinitionByName;

   /**
    * LATER: 战术卡 of later activities the January 2013 materialdata (PetCardData) lacks, added at
    * start so their name and picture show (petcard/view<id>): 幻象格杀者's 格杀之刃 (September 2013,
    * server casekill.ts), 盼达博士's 专属紫装, 兰斯's and 艾恩's (2014, holyarea.ts), 雀皇紫辰's 星辉雀皇 金装
    * (sihuang.ts: of the later four places and 雀皇紫辰's alone, numbers the 2013 cards cannot keep), 圣帝奥天's
    * 圣帝巨刃 (aotiansuper.ts), 凌霸's 专属装备 (weapontower.ts). Their numbers are lost or do not fit: they add nothing and are not worn
    * (petcards.ts LATER_CARDS).
    */
   public class LaterCards
   {
      /** [id, name, type (0 A, 1 B, 2 C), grade (0 斗士, 1 武者, 2 勇者), description, numbers if known]. */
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
         [498, "圣帝巨刃", 1, 2, "速度+46,攻击+52"],
         // 无双神兵塔's 神兵守护 (August 2013, weapontower.ts): 凌霸's 专属装备, the later table's words.
         [53, "破魔之枪", 1, 2, "体力+50,攻击+30"],
         [54, "诅咒之盾", 2, 2, "防御+50,特防+50"],
         [55, "断罪之符", 0, 2, "体力+90"],
         [56, "凌霸靴", 0, 2, "速度+70"],
         // 光翼联盟's 兑奖 (alliance.ts): the later table's, their numbers kept (体力, 速度, 攻击, 防御, 特攻, 特防; worn:
         // petcards.ts PET_CARDS); 传说之龙骨护盾 a 传说 card of 2014, here a 勇者.
         [36, "珍奇之虎啸宝刀", 1, 2, "速度+30,攻击+25", [0, 30, 25, 0, 0, 0]],
         [40, "传说之龙骨护盾", 2, 2, "防御+60,特防+60", [0, 0, 0, 60, 0, 60]],
         // 神龙重现's 龙之秘藏 (August 2013, sevendragon.ts): the later table's, its numbers kept (worn: petcards.ts).
         [51, "龙之秘藏", 1, 2, "体力+50,特攻+40", [50, 0, 0, 0, 40, 0]],
         // 风暴龙's 专属装备 (April 2014, stormdragon.ts): the later table's, their numbers kept (worn: petcards.ts); the
         // 紫装 (166–169, grade 3 there) 勇者 here.
         [173, "风暴之靴", 0, 2, "速度+70", [0, 70, 0, 0, 0, 0]],
         [172, "风暴护符", 0, 2, "体力+90", [90, 0, 0, 0, 0, 0]],
         [171, "风暴之盾", 2, 2, "防御+50,特防+50", [0, 0, 0, 50, 0, 50]],
         [170, "风暴之刃", 1, 2, "速度+40,特攻+30", [0, 40, 0, 0, 30, 0]],
         [169, "风暴之流星护靴", 0, 2, "速度+85", [0, 85, 0, 0, 0, 0]],
         [168, "风暴之永恒护符", 0, 2, "体力+116", [116, 0, 0, 0, 0, 0]],
         [167, "风暴之御龙护盾", 2, 2, "防御+65,特防+65", [0, 0, 0, 65, 0, 65]],
         [166, "风暴之破宇狂刃", 1, 2, "速度+45,特攻+50", [0, 45, 0, 0, 50, 0]],
         // 王者之塔's 兑换 (October 2013, kingtower.ts): the later table's, their numbers kept (worn: petcards.ts); 传说之不朽护符
         // (a 传说 card there, a 勇者 here) without its picture (petcard/view71 is of 2018).
         [38, "珍奇之碧玉宝刀", 1, 2, "体力+40,攻击+25", [40, 0, 25, 0, 0, 0]],
         [39, "珍奇之巨灵宝刀", 1, 2, "体力+40,特攻+25", [40, 0, 0, 0, 25, 0]],
         [71, "传说之不朽护符", 0, 2, "体力+108", [108, 0, 0, 0, 0, 0]]
      ];

      /**
       * 特性卡 (PetCard2Data) of later activities the January 2013 table lacks: the 道馆's 火之印, 木之印 and 水之印
       * (奖励兑换 of their copies of February 2014, which names them for its tips; herotower.ts): [id, name,
       * quality, 系, its Lv. 1 description (the later PetCard2Descriptions' "20_1" …)], as the 2013 rows are.
       */
      private static const ROWS2:Array = [
         [20, "火之印", 4, 9, "火系专用，火系技能威力+2%"],
         [21, "木之印", 4, 11, "木系专用，木系技能威力+2%"],
         [22, "水之印", 4, 10, "水系专用，水系技能威力+2%"]
      ];

      public static function install():void
      {
         try
         {
            var data2:Object = Object(getDefinitionByName("mmo.materialdata.PetCard2Data")).data;
            var Card2:Class = getDefinitionByName("mmo.interfaces.material.petcard2.PetCard2") as Class;
            for each (var r2:Array in ROWS2)
            {
               if (data2[String(r2[0])] == null) data2[String(r2[0])] = new Card2(r2[0], r2[1], false, 0, false, 0, 0, r2[2], r2[2], r2[3], r2[4]);
            }
         }
         catch (e2:Error)
         {
         }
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
            var n:Array = r.length > 5 ? r[5] as Array : [0, 0, 0, 0, 0, 0];
            data[String(r[0])] = new Card(r[0], r[1], false, 0, false, 0, 0, r[2], r[3], n[0], n[1], n[2], n[3], n[4], n[5], r[4]);
         }
      }
   }
}
