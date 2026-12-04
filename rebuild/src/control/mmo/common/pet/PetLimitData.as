package mmo.common.pet
{
   /**
    * REVIVAL. The later PetLimitData (lost): the highest level a 亚比 may reach, by its race (战斗力号's 经验舱 stops its
    * 经验 there). Every 亚比 of the 2013 world stops at 100.
    */
   public class PetLimitData
   {
      public static const MAX_LEVEL:int = 100;

      public static function getMaxLevel(raceId:int):int
      {
         return MAX_LEVEL;
      }
   }
}
