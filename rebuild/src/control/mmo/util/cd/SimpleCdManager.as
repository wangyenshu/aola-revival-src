package mmo.util.cd
{
   /** REVIVAL. The later util library's SimpleCdManager: a countdown in milliseconds of the client's clock. */
   public class SimpleCdManager
   {
      private var _defaultCdTimes:int;
      private var _nextCdTime:Number;

      private static function now():Number
      {
         return new Date().time;
      }

      public function init(left:int, defaultCd:int):void
      {
         _nextCdTime = left <= 0 ? now() : now() + left;
         _defaultCdTimes = defaultCd;
      }

      public function reset(cd:int = -1):void
      {
         _nextCdTime = now() + (cd == -1 ? _defaultCdTimes : cd);
      }

      public function clear():void
      {
         _nextCdTime = now();
      }

      public function getRemainTime():int
      {
         return Math.max(int(_nextCdTime - now()), 0);
      }

      public function getRemainMinute():int
      {
         return int(Math.ceil(getRemainTime() / 1000 / 60));
      }

      public function getRemainMinuteStr():String
      {
         var s:int = Math.ceil(getRemainTime() / 1000);
         var m:int = s / 60;
         s %= 60;
         return m + (s >= 10 ? ":" : ":0") + s;
      }

      public function get isActive():Boolean
      {
         return getRemainTime() <= 0;
      }

      public function dispose():void
      {
      }
   }
}
