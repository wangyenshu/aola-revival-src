package mmo.interfaces.pet.pm.operation
{
   /**
    * LATER. The later interfaces' Ability (a 学习力 a 亚比 is best trained in: its index and name), of
    * IPMOperationData.getRecommendAbility, which 天启七星's 能量强化 panels ask (activity140704 …).
    */
   public class Ability
   {
      private var _ability:int;
      private var _abilityName:String;

      public function Ability(ability:int, abilityName:String)
      {
         super();
         _ability = ability;
         _abilityName = abilityName;
      }

      public function get ability():int
      {
         return _ability;
      }

      public function get abilityName():String
      {
         return _abilityName;
      }
   }
}
