package mmo.activity130523.catefight
{
   import flash.display.MovieClip;
   import flash.events.Event;

   /**
    * REVIVAL. A stand-in for the opening film of a later activity's game (欢乐萌果果, game/reuniongame of
    * May 2013: activityres/activity130523/catefight/catefightgameopenmovie, lost). The game puts a
    * script on its last frame and starts once it runs: the stand-in has no frames, so it runs it on
    * the first frame it is shown.
    */
   public class GameOpenMovie extends MovieClip
   {
      private var lastFrame:Function;

      public function GameOpenMovie()
      {
         super();
         addEventListener(Event.ENTER_FRAME, end);
      }

      override public function addFrameScript(...args):void
      {
         if (args.length >= 2) lastFrame = args[args.length - 1] as Function;
      }

      private function end(e:Event):void
      {
         if (stage == null) return;
         removeEventListener(Event.ENTER_FRAME, end);
         if (lastFrame != null) lastFrame();
      }
   }
}
