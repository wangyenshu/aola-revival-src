package mmo.interfaces.pet.pm.operation
{
   import mmo.interfaces.pet.pm.data.custom.PMData;

   /**
    * LATER. The later interfaces' IPMOperationData (IPMService.getOperationPM: a 亚比's evolutions,
    * skills and best 学习力), as far as the panels of this world ask it: 天启七星's 能量强化 panels its
    * getRecommendAbility, 光翼联盟's 训练师订单 its pmData (the rebuilt pmservice answers getOperationPM with LaterPMOperationData).
    */
   public interface IPMOperationData
   {
      function getRecommendAbility():Vector.<Ability>;

      /** The 亚比's row of the PMDataMap (光翼联盟's 训练师订单: pmData.pmName). */
      function get pmData():PMData;
   }
}
