package com.greensock
{
   /**
    * REVIVAL (aola-revival). The 2013 library (util) has GreenSock's TweenLite and TweenMax but no
    * TimelineLite, which 疾风之试炼's game (activityres/activity130822/highwindtrial/game, August
    * 2013) walks its player with: new TimelineLite({onComplete}), append(TweenLite.to(…)) once a
    * step, play(). This one does only that: each tween appended is stopped and remembered (its
    * target, duration and vars), and play() makes them again one after another, the timeline's
    * onComplete after the last.
    */
   public class TimelineLite
   {
      private var vars:Object;
      private var steps:Array = [];
      private var at:int = -1;

      public function TimelineLite(vars:Object = null)
      {
         this.vars = vars != null ? vars : {};
      }

      public function append(tween:*, offset:Number = 0):*
      {
         if (tween == null) return tween;
         steps.push([tween.target, tween.duration, tween.vars]);
         tween.kill();
         return tween;
      }

      public function play():void
      {
         if (at < 0) next();
      }

      private function next():void
      {
         at++;
         if (at >= steps.length)
         {
            if (vars.onComplete is Function) (vars.onComplete as Function).apply(null, vars.onCompleteParams);
            return;
         }
         var step:Array = steps[at];
         var v:Object = {};
         for (var k:String in step[2]) v[k] = step[2][k];
         var done:Function = step[2].onComplete as Function;
         var args:Array = step[2].onCompleteParams as Array;
         v.onComplete = stepDone;
         v.onCompleteParams = [done, args];
         TweenLite.to(step[0], step[1], v);
      }

      private function stepDone(done:Function, args:Array):void
      {
         if (done != null) done.apply(null, args);
         next();
      }
   }
}
