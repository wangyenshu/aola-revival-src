package mmo.buyback.stuff.datasource
{
   import mmo.interfaces.material.MaterialTypes;
   
   public class DataSourceTypes
   {
      
      public static const Stuff:int = 0;
      
      public static const Clothes:int = 1;
      
      public static const Furnitures:int = 2;
      
      
      public function DataSourceTypes()
      {
         super();
      }
      
      public static function getTypes() : Array
      {
         return [Stuff,Clothes,Furnitures];
      }
      
      public static function getMatrialType(param1:int) : int
      {
         switch(param1)
         {
            case Stuff:
               return MaterialTypes.ITEM;
            case Clothes:
               return MaterialTypes.CLOTHES;
            case Furnitures:
               return MaterialTypes.FURNITURE;
            default:
               return -1;
         }
      }
   }
}

