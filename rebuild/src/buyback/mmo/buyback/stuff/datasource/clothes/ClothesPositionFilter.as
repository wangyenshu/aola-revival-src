package mmo.buyback.stuff.datasource.clothes
{
   import mmo.interfaces.material.clothes.Clothes;
   import mmo.interfaces.material.clothes.ClothesParts;
   import mmo.interfaces.material.clothes.UserClothes;
   
   public class ClothesPositionFilter
   {
      
      private var _positions:Array;
      
      public function ClothesPositionFilter(param1:Array)
      {
         super();
         this._positions = param1;
      }
      
      public function filter(param1:Array) : Array
      {
         var _loc3_:int = 0;
         var _loc4_:Array = null;
         var _loc5_:UserClothes = null;
         var _loc6_:Array = null;
         var _loc7_:ClothesParts = null;
         var _loc2_:Array = [];
         for each(_loc3_ in this._positions)
         {
            _loc2_[_loc3_] = _loc3_;
         }
         _loc4_ = [];
         for each(_loc5_ in param1)
         {
            _loc6_ = (_loc5_.material as Clothes).parts;
            for each(_loc7_ in _loc6_)
            {
               if(_loc2_[_loc7_.clothesPos] == _loc7_.clothesPos)
               {
                  _loc4_.push(_loc5_);
                  break;
               }
            }
         }
         return _loc4_;
      }
   }
}

