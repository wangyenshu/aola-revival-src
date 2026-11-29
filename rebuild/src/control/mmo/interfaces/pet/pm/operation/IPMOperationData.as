package mmo.interfaces.pet.pm.operation
{
   /**
    * LATER. The later interfaces' IPMOperationData (IPMService.getOperationPM: a 亚比's evolutions,
    * skills and best 学习力), as far as the panels of this world ask it: 天启七星's 能量强化 panels its
    * getRecommendAbility (the rebuilt pmservice answers getOperationPM with LaterPMOperationData).
    */
   public interface IPMOperationData
   {
      function getRecommendAbility():Vector.<Ability>;
   }
}
