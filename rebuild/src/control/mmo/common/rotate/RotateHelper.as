package mmo.common.rotate
{
   import flash.geom.Point;

   /**
    * REVIVAL. The later common library's RotateHelper (lost): the rotation (degrees, as
    * DisplayObject.rotation) that turns something at `from` towards `to`. 廉贞's game
    * (activity140822/sevenstar4/ss4_game) turns 廉贞's shield with it. RECONSTRUCTED.
    */
   public class RotateHelper
   {
      public static function getRotation(from:Point, to:Point):Number
      {
         return Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI;
      }
   }
}
