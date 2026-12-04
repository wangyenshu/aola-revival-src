package mmo.play.scene
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.InteractiveObject;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.utils.getQualifiedClassName;
   import flash.utils.getTimer;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.common.utils.tips.TipsManager;
   import mmo.revival.RUI;

   /**
    * 天界十二宫's 天界之门 (scene/zodiac/transdoor, the panel of November 2013): each temple's film
    * (scene/zodiac/transdoor/moviezodiac0–12) shows its 天神. Only the last film, 圣古神殿's, has its
    * 前往 button (btnGo_zodiac13): the panel calls the eleven before it closed ("响雷神殿已经关闭啦！" …),
    * as each closed when the next month's opened. The revival keeps every month's temple open, so
    * those words are taken off the icons, and the films of the eleven get a 前往 button in the place
    * of 圣古神殿's, once the film's 亚比简介 is in (REBUILT; its words as 圣古神殿's, "前往" and the
    * temple's name from its film). 太阳神殿's film (0) is of the room the door stands in: no button.
    */
   public class ZodiacDoor
   {
      /** The films' order (TransDoorPanel.indexMap): the room and the temple's name of each. */
      private static const TEMPLES:Array = [["zodiac0", "太阳神殿"], ["zodiac1", "响雷神殿"], ["zodiac3", "火云神殿"],
         ["zodiac4", "激流神殿"], ["zodiac5", "怒风神殿"], ["zodiac6", "数码神殿"], ["zodiac7", "格斗神殿"],
         ["zodiac8", "毁灭神殿"], ["zodiac9", "光明神殿"], ["zodiac10", "奥秘神殿"], ["zodiac11", "极空神殿"],
         ["zodiac12", "冰封神殿"], ["zodiac13", "圣古神殿"]];
      /** When a film's 亚比简介 has come in (ms after it is shown). */
      private static const AFTER:int = 2000;

      public static function decorate(panel:DisplayObjectContainer):void
      {
         var icons:DisplayObjectContainer = panel.getChildByName("iconContainer") as DisplayObjectContainer;
         for (var i:int = 1; i <= 11 && icons != null; i++)
         {
            var icon:InteractiveObject = icons.getChildByName("icon" + i) as InteractiveObject;
            if (icon != null) try { TipsManager.getInstance().removeTips(icon); } catch (e:Error) {}
         }
         var films:DisplayObjectContainer = panel.getChildByName("movieContainer") as DisplayObjectContainer;
         if (films == null) return;
         var shown:DisplayObject = null;
         var since:int = 0;
         var btn:Sprite = null;
         var tick:Function = function(e:Event):void
         {
            var film:DisplayObject = films.numChildren > 0 ? films.getChildAt(films.numChildren - 1) : null;
            if (film != shown)
            {
               shown = film;
               since = getTimer();
               if (btn != null && btn.parent != null) btn.parent.removeChild(btn);
               btn = null;
            }
            if (film == null || btn != null || getTimer() - since < AFTER) return;
            var m:Array = /MovieZodiac(\d+)$/.exec(getQualifiedClassName(film));
            var n:int = m == null ? -1 : int(m[1]);
            if (n < 1 || n > 11) return;
            var scene:String = TEMPLES[n][0];
            btn = RUI.button("前往" + TEMPLES[n][1], function():void
            {
               ModalDialogManager.getInstance().removeModalDialog(panel);
               SceneManager.getInstance().loadScene(scene);
            }, 150, 30, 0xFFC45A, 0xF07812, "revivalGo_" + scene);
            btn.x = 690;
            btn.y = 379;
            panel.addChild(btn);
         };
         panel.addEventListener(Event.ENTER_FRAME, tick);
         panel.addEventListener(Event.REMOVED_FROM_STAGE, function(e:Event):void
         {
            if (e.target != panel) return;
            panel.removeEventListener(Event.ENTER_FRAME, tick);
            panel.removeEventListener(Event.REMOVED_FROM_STAGE, arguments.callee);
         });
      }
   }
}
