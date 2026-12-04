package mmo.interfaces.pet.pm.operation
{
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.pet.pm.data.custom.PMData;
   import mmo.interfaces.pet.pm.services.IPMService;

   /**
    * REVIVAL. IPMOperationData for a 亚比 of the revival's tables (the rebuilt pmservice's
    * getOperationPM). getRecommendAbility: its two highest 基础数值 (RECONSTRUCTED: the later table of
    * recommended 学习力 is lost with the later pmservice; the server trains the same two, apocstars.ts).
    */
   public class LaterPMOperationData implements IPMOperationData
   {
      private static const NAMES:Array = ["体力", "攻击", "防御", "特攻", "特防", "速度"];
      private var _base:Array;
      private var _race:int;

      /** base: [体力, 攻击, 防御, 特攻, 特防, 速度]. */
      public function LaterPMOperationData(base:Array, race:int = 0)
      {
         super();
         _base = base != null ? base : [];
         _race = race;
      }

      /** The race's PMDataMap row (the pmservice's customData; 光翼联盟's 训练师订单 read its pmName). */
      public function get pmData():PMData
      {
         try
         {
            var s:IPMService = ServiceContainer.getService(IPMService) as IPMService;
            return s.customData.pmDataMap.getPM(_race);
         }
         catch (e:Error) {}
         return null;
      }

      public function getRecommendAbility():Vector.<Ability>
      {
         var order:Array = [0, 1, 2, 3, 4, 5];
         var b:Array = _base;
         order.sort(function(x:int, y:int):int
         {
            var d:Number = Number(b[y]) - Number(b[x]);
            return d > 0 ? 1 : (d < 0 ? -1 : x - y);
         });
         var out:Vector.<Ability> = new Vector.<Ability>();
         for (var i:int = 0; i < 2; i++) out.push(new Ability(order[i], NAMES[order[i]]));
         return out;
      }
   }
}
