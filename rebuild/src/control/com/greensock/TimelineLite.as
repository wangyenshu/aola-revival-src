package com.greensock
{
   /**
    * REVIVAL (aola-revival). The 2013 library (util) has GreenSock's TweenLite and TweenMax but no
    * TimelineLite, which later games walk their pieces with: 疾风之试炼's (activityres/activity130822/
    * highwindtrial/game, August 2013) new TimelineLite({onComplete}), append(TweenLite.to(…)) once a step,
    * play(); 伊乐's 冰龙冰攻试炼 (game/dragondiaryold, December 2013) appendMultiple([t1, t2]) too (the tweens
    * of one step together), pause() and kill(). This one does only that: each tween given is stopped and
    * remembered (its target, duration and vars), and play() makes them again step by step, the tweens of a
    * step at once, the next step when they are all done, the timeline's onComplete after the last; pause()
    * holds the step going (play() goes on), kill() ends it all.
    */
   public class TimelineLite
   {
      private var vars:Object;
      private var steps:Array = [];
      private var at:int = -1;
      private var running:Array = [];
      private var left:int = 0;
      private var paused:Boolean;
      private var killed:Boolean;

      public function TimelineLite(vars:Object = null)
      {
         this.vars = vars != null ? vars : {};
      }

      private static function keep(tween:*):Array
      {
         var step:Array = [tween.target, tween.duration, tween.vars];
         tween.kill();
         return step;
      }

      public function append(tween:*, offset:Number = 0):*
      {
         if (tween == null) return tween;
         steps.push([keep(tween)]);
         return tween;
      }

      public function appendMultiple(tweens:Array, offset:Number = 0, align:String = "normal", stagger:Number = 0):Array
      {
         var group:Array = [];
         for each (var tween:* in tweens) if (tween != null) group.push(keep(tween));
         if (group.length > 0) steps.push(group);
         return tweens;
      }

      public function play():void
      {
         if (killed) return;
         if (paused)
         {
            paused = false;
            for each (var t:* in running) hold(t, false);
            return;
         }
         if (at < 0) next();
      }

      public function pause():void
      {
         if (killed || at < 0) return;
         paused = true;
         for each (var t:* in running) hold(t, true);
      }

      private static function hold(t:*, on:Boolean):void
      {
         try { if (t != null) t.paused = on; } catch (e:Error) {}
      }

      public function kill():void
      {
         killed = true;
         for each (var t:* in running) if (t != null) t.kill();
         running = [];
      }

      private function next():void
      {
         if (killed) return;
         at++;
         running = [];
         if (at >= steps.length)
         {
            if (vars.onComplete is Function) (vars.onComplete as Function).apply(null, vars.onCompleteParams);
            return;
         }
         var group:Array = steps[at];
         left = group.length;
         for each (var step:Array in group)
         {
            var v:Object = {};
            for (var k:String in step[2]) v[k] = step[2][k];
            var done:Function = step[2].onComplete as Function;
            var args:Array = step[2].onCompleteParams as Array;
            v.onComplete = stepDone;
            v.onCompleteParams = [done, args];
            running.push(TweenLite.to(step[0], step[1], v));
         }
      }

      private function stepDone(done:Function, args:Array):void
      {
         if (done != null) done.apply(null, args);
         left--;
         if (left <= 0) next();
      }
   }
}
