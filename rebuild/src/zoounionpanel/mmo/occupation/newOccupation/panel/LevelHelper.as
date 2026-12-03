package mmo.occupation.newOccupation.panel
{
   public class LevelHelper
   {
      
      private var levelScoreMap:Array = [-1,0,3,6,9,13,16,19,22,27,32,36,88];
      
      public function LevelHelper()
      {
         super();
      }
      
      public function getLevelByScore(param1:int) : int
      {
         if(param1 == 0)
         {
            return 1;
         }
         var _loc2_:int = 1;
         while(_loc2_ < this.levelScoreMap.length)
         {
            if(param1 - this.levelScoreMap[_loc2_] < 0)
            {
               return _loc2_ - 1;
            }
            _loc2_++;
         }
         return _loc2_ - 1;
      }
      
      public function getNextScore(param1:int) : int
      {
         var _loc2_:* = undefined;
         for each(_loc2_ in this.levelScoreMap)
         {
            if(_loc2_ - param1 > 0)
            {
               return _loc2_ - param1;
            }
         }
         return 0;
      }
   }
}

