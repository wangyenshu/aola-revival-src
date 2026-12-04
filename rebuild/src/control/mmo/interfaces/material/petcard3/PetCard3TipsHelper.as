package mmo.interfaces.material.petcard3
{
   import flash.utils.getDefinitionByName;

   /**
    * REVIVAL. The later tips of an 亚比装备 (PetCard3), which the 道馆's 奖励兑换 panels show for the 战术卡 they give
    * here (the 2013 card of that number: PetCardData).
    */
   public class PetCard3TipsHelper
   {
      private static function card(id:int):*
      {
         try { return Object(getDefinitionByName("mmo.materialdata.PetCardData")).data[String(id)]; } catch (e:Error) {}
         return null;
      }

      public static function getNameByCardId(id:int):String
      {
         var c:* = card(id);
         return c != null && "name" in c ? String(c.name) : "";
      }

      public static function getHtmlTipsByCardId(id:int):String
      {
         return getNameByCardId(id);
      }
   }
}
