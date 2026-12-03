package mmo.occupation.newOccupation.panel.zoo
{
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.zoo.Animal;
   import mmo.interfaces.material.zoo.IZooAnimalDataService;
   
   public class DonateMoneyHelper
   {
      
      private static const moneyAndItemArr:Array = [[0,0],[500,2],[1500,3],[1500,2],[1800,2],[2000,3],[1200,3],[1500,4],[1500,6],[1800,4],[1800,3],[1200,2],[1000,2],[1500,4],[1000,3],[1400,3],[1600,4],[1800,4],[1200,5],[2000,7],[1400,4],[1200,3],[1000,2],[1400,2],[1600,5],[1600,2],[1600,3],[1300,3],[1200,4],[1300,4],[1500,5],[2000,2],[2000,2],[500,2],[500,2],[2000,4],[2000,4],[500,2],[1500,4],[800,2],[1000,4],[2000,4],[1800,3],[1800,3],[800,2],[800,2],[2000,3]];
      
      private static const ids:Array = [1,11,22,3,2,12,14,15,17,18,21,28,44,6,16,20,23,25,26,27,29,33,34,37,39,4,8,7,45,9,13,24,30,40,10,19,35,36,38,41,42,43,5,31,32,46,47];
      
      private static const jingdous:Array = [30,30,30,150,30,30,30,30,30,30,30,30,30,60,60,60,60,60,60,60,60,60,60,60,60,150,150,60,60,100,100,100,100,100,150,150,150,150,150,150,150,150,300,200,200,200,200];
      
      public function DonateMoneyHelper()
      {
         super();
      }
      
      public static function getJinDouByRaceId(param1:int) : int
      {
         var _loc2_:IZooAnimalDataService = ServiceContainer.getService(IZooAnimalDataService) as IZooAnimalDataService;
         var _loc3_:Animal = _loc2_.getMaterialById(param1) as Animal;
         return _loc3_.sale;
      }
   }
}

