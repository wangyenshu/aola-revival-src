package mmo.occupation.newOccupation.panel.zoo
{
   import flash.display.Bitmap;
   import flash.display.DisplayObject;
   import mmo.common.DisplayUtil;
   
   public class BitMapHelper
   {
      
      public function BitMapHelper()
      {
         super();
      }
      
      public static function getMcCopy(param1:DisplayObject) : Bitmap
      {
         var _loc2_:Bitmap = DisplayUtil.cacheAsBitmap(param1);
         var _loc3_:Bitmap = new Bitmap(_loc2_.bitmapData.clone());
         _loc3_.width = 60;
         _loc3_.height = 60;
         return _loc3_;
      }
   }
}

