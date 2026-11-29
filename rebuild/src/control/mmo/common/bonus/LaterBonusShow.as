package mmo.common.bonus
{
   /**
    * REVIVAL (aola-revival). The later ShowBonusHelper.showBonus, which, given no 奖励, goes on to its
    * callback (the 2013 one stops there): 数码迷城大冒险's 实验室 (activity140509/roomescape) leaves the
    * room in that callback even when it brought nothing. Its calls to ShowBonusHelper come here
    * (rebuild/build/all.sh renames the class in it).
    */
   public class LaterBonusShow
   {
      public static function showBonus(bn:Array, callback:Function = null, ...rest):void
      {
         if (bn == null || bn.length == 0)
         {
            if (callback != null) callback.apply();
            return;
         }
         ShowBonusHelper.showBonus(bn, callback);
      }

      /** The later createBonus: one 奖励 as showBonus takes it (龙皇挑战's egg, activity140822). */
      public static function createBonus(type:int, id:int, num:int = 1):Object
      {
         return {type: type, id: id, num: num};
      }
   }
}
