package mmo.buyback.stuff.datasource
{
   import mmo.interfaces.material.UserMaterial;
   
   public class DataSourceFilter
   {
      
      public function DataSourceFilter()
      {
         super();
      }
      
      public function filter(param1:Array) : Array
      {
         return param1.filter(this.notVipOREmpty);
      }
      
      private function notVipOREmpty(param1:UserMaterial, param2:int, param3:Array) : Boolean
      {
         if(param1.available == 0 || param1.material.rmb != 0 || param1.material.sale == 0)
         {
            return false;
         }
         return true;
      }
   }
}

