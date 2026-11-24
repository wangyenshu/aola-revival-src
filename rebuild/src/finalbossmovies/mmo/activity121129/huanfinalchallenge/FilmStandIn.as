package mmo.activity121129.huanfinalchallenge
{
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.events.MouseEvent;
   import flash.text.TextField;
   import flash.text.TextFieldAutoSize;
   import flash.text.TextFormat;
   import flash.utils.setTimeout;

   /**
    * REVIVAL. A stand-in for a lost film of 终极神殿 (activityres/activity121129/finalboss/summonmovie,
    * huanfinalmovie, December 2012): the panels show it and go on once its btnclose is clicked or its
    * last frame plays. Its words over the dimmed game for a moment, then it ends: its btnclose is
    * clicked when a panel listens to it, else the script a panel put on its last frame runs (kept
    * here, not on the timeline: the stand-in has no frames, and it must end once).
    */
   public class FilmStandIn extends MovieClip
   {
      private var lastFrame:Function;

      override public function addFrameScript(...args):void
      {
         if (args.length >= 2) lastFrame = args[args.length - 1] as Function;
      }

      public function FilmStandIn(words:String)
      {
         super();
         graphics.beginFill(0x050A1E, 0.75);
         graphics.drawRect(0, 0, 960, 560);
         graphics.endFill();
         var t:TextField = new TextField();
         t.defaultTextFormat = new TextFormat("黑体", 30, 0xFFE27A, true);
         t.autoSize = TextFieldAutoSize.LEFT;
         t.selectable = false;
         t.mouseEnabled = false;
         t.text = words;
         t.x = (960 - t.width) / 2;
         t.y = 250;
         addChild(t);
         var close:Sprite = new Sprite();
         close.name = "btnclose";
         close.buttonMode = true;
         close.graphics.beginFill(0xFFFFFF, 0.9);
         close.graphics.drawCircle(0, 0, 14);
         close.graphics.endFill();
         close.graphics.lineStyle(3, 0x1E3C78);
         close.graphics.moveTo(-6, -6);
         close.graphics.lineTo(6, 6);
         close.graphics.moveTo(6, -6);
         close.graphics.lineTo(-6, 6);
         close.x = 930;
         close.y = 30;
         addChild(close);
         addEventListener(Event.ADDED_TO_STAGE, function(e:Event):void
         {
            setTimeout(function():void
            {
               if (stage == null) return;
               if (close.hasEventListener(MouseEvent.CLICK)) close.dispatchEvent(new MouseEvent(MouseEvent.CLICK));
               else if (lastFrame != null) lastFrame();
            }, 1800);
         });
      }
   }
}
