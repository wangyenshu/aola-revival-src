package mmo.herotower.woodtower.movie
{
   import flash.display.MovieClip;
   import flash.events.TimerEvent;
   import flash.text.TextField;
   import flash.text.TextFormat;
   import flash.utils.Timer;
   import mmo.revival.tower.TowerArt;

   /**
    * REVIVAL. 幻木迷宫's floor film (its art file is lost): words in the middle for a moment, then the script set on its
    * last frame runs (WoodSceneControl.showMovie sets it with addFrameScript), as a film's would.
    */
   public class TipsMovieBase extends MovieClip
   {
      private static const FRAMES:int = 30;
      private var script:Function;
      protected var words:TextField;

      public function TipsMovieBase()
      {
         super();
         graphics.beginFill(0x000000, 0.5);
         graphics.drawRoundRect(330, 220, 300, 100, 20, 20);
         graphics.endFill();
         words = TowerArt.text("", 330, 250, 300, 40, 26, 0xC8FF8A);
         words.defaultTextFormat = new TextFormat(TowerArt.FONT, 26, 0xC8FF8A, true, null, null, null, null, "center");
         addChild(words);
      }

      override public function get totalFrames():int
      {
         return FRAMES;
      }

      override public function addFrameScript(...args):void
      {
         if (args.length >= 2 && int(args[0]) == FRAMES - 1) script = args[1] as Function;
         var t:Timer = new Timer(1500, 1);
         t.addEventListener(TimerEvent.TIMER_COMPLETE, function(e:TimerEvent):void
         {
            if (script != null) script.call(this);
         });
         t.start();
      }
   }
}
