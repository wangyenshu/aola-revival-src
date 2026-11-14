package mmo.buyback.stuff.datasource
{
   import mmo.buyback.stuff.datasource.clothes.ClothesDataSource;
   import mmo.buyback.stuff.datasource.furniture.FurnitureDataSource;
   import mmo.buyback.stuff.datasource.stuff.StuffDataSource;
   
   public class DataSourceFactory
   {
      
      public function DataSourceFactory()
      {
         super();
      }
      
      public static function getDataSource(param1:int) : IDataSource
      {
         var _loc2_:IDataSource = null;
         switch(param1)
         {
            case DataSourceTypes.Stuff:
               _loc2_ = new StuffDataSource();
               break;
            case DataSourceTypes.Clothes:
               _loc2_ = new ClothesDataSource();
               break;
            case DataSourceTypes.Furnitures:
               _loc2_ = new FurnitureDataSource();
               break;
         }
         return _loc2_;
      }
   }
}

