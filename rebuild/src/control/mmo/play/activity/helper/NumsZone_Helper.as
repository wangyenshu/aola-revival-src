package mmo.play.activity.helper
{
   /**
    * REVIVAL. The later play.swf's NumsZone_Helper (lost): the zone a number falls in, the index of
    * the first bound it does not pass (the last when it passes them all). 天启七星's panels read
    * their tables with it (SS_Config: LEVEL_ZONE [10 … 100] by level, STUDY_STAR_NUM_ZONE
    * [102 … 510] by 学习力 for 5 stars at 510); RECONSTRUCTED from those tables.
    */
   public class NumsZone_Helper
   {
      public static function getZone(value:Number, zones:Array):int
      {
         if (zones == null || zones.length == 0) return 0;
         for (var i:int = 0; i < zones.length; i++)
         {
            if (value <= Number(zones[i])) return i;
         }
         return zones.length - 1;
      }
   }
}
