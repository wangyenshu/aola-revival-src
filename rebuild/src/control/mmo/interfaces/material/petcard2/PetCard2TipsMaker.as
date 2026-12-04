package mmo.interfaces.material.petcard2
{
   /**
    * REVIVAL. The later tips of a 特性卡 (PetCard2), which the 道馆's 奖励兑换 panels show: the card's name, as the 2013
    * PetCard2 has it, and nothing more.
    */
   public class PetCard2TipsMaker
   {
      public static function getCommonPetCard2Title(card:*):String
      {
         try { return String(card.petCard2.name); } catch (e:Error) {}
         try { return String(card.name); } catch (e2:Error) {}
         return "";
      }

      public static function getCommonPetCard2HTMLContent(card:*):String
      {
         return "";
      }
   }
}
