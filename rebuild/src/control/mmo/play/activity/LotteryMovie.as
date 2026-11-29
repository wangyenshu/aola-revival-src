package mmo.play.activity
{
   import flash.display.MovieClip;
   import flash.events.TimerEvent;
   import flash.utils.Timer;

   /**
    * LATER (2014; RECONSTRUCTED): the later engine's 抽取 light, which 断海流玄武's panel rolls over its six
    * 试炼 (activity140926/superturtle: mcLottery's m0 … m5, each lit on frame 1, dark on frame 2). roll goes
    * round twice, slowing, and stops on the one drawn, then calls back. The later class is lost: how it
    * went round is the revival's.
    */
   public class LotteryMovie
   {
      private var mc:MovieClip;
      private var count:int;
      private var at:int = -1;
      private var timer:Timer;

      public function LotteryMovie(mc:MovieClip, count:int)
      {
         this.mc = mc;
         this.count = count;
         light(-1);
      }

      public function roll(index:int, done:Function = null):void
      {
         stop();
         var from:int = at < 0 ? 0 : at;
         var steps:int = count * 2 + ((index - from) % count + count) % count;
         var step:int = 0;
         var next:Function = function():void
         {
            at = (from + step + 1) % count;
            light(at);
            step++;
            if (step >= steps)
            {
               stop();
               if (done != null) done();
               return;
            }
            // Faster at first, slower near the end.
            timer = new Timer(60 + Math.max(0, step - steps + 6) * 60, 1);
            timer.addEventListener(TimerEvent.TIMER_COMPLETE, function(e:TimerEvent):void
            {
               next();
            });
            timer.start();
         };
         next();
      }

      public function dispose():void
      {
         stop();
         mc = null;
      }

      private function stop():void
      {
         if (timer != null) timer.stop();
         timer = null;
      }

      private function light(n:int):void
      {
         if (mc == null) return;
         for (var i:int = 0; i < count; i++)
         {
            var m:MovieClip = mc.getChildByName("m" + i) as MovieClip;
            if (m != null) m.gotoAndStop(i == n ? 1 : 2);
         }
      }
   }
}
