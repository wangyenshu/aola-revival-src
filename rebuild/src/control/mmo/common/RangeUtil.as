package mmo.common
{
   /**
    * LATER (aola-revival). The later client's RangeUtil is lost; 擎空's 双生机甲 (January 2014,
    * activity140109/twinmecha, TargetSelector) names inRange(value, "0-20000"), "50001-*" for its
    * 推荐 难度. RECONSTRUCTED: a range "low-high", both ends in, "*" for no end.
    */
   public class RangeUtil
   {
      public static function inRange(value:Number, range:String):Boolean
      {
         var ends:Array = String(range).split("-");
         var low:Number = ends[0] == "*" || ends[0] == "" ? -Infinity : Number(ends[0]);
         var high:Number = ends.length < 2 || ends[1] == "*" || ends[1] == "" ? Infinity : Number(ends[1]);
         return value >= low && value <= high;
      }
   }
}
