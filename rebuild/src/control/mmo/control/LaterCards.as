package mmo.control
{
   import flash.utils.getDefinitionByName;

   /**
    * LATER: 战术卡 of later activities the January 2013 materialdata (PetCardData) lacks, added at
    * start so their name and picture show (petcard/view<id>): 幻象格杀者's 格杀之刃 (September 2013,
    * server casekill.ts), 盼达博士's 专属紫装 (May 2014, holyarea.ts). Their numbers are lost: they add
    * nothing and are not worn (petcards.ts LATER_CARDS).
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
         [452, "盼达战靴", 0, 2, "盼达博士的专属紫装。"]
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
