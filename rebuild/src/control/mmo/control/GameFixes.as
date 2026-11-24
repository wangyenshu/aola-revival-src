package mmo.control
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.events.Event;
   import flash.utils.getQualifiedClassName;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.SceneManagerEvent;
   import mmo.revival.RLog;

   /**
    * REVIVAL. Mini games of later files that stop where Ruffle plays them otherwise.
    *
    * 伊尼跳伞 (gameYiNiJump, game/yinijump of 2017): its opening film (StartMovie, symbol 177)
    * starts the game from a script it adds to frame 511 of its film (addFrameScript(510)), which
    * Ruffle does not run: the film played on and on over the clouds and the game never began. Here
    * the film reaching that frame starts it as that script did: the StartMovie's STARTGAME event
    * ("startGame", which the build renames getBuddyByName in this game: rebuild/build/all.sh,
    * tools/abc_rename.py).
    */
   public class GameFixes
   {
      private static var watched:DisplayObject;
      private static var film:MovieClip;
      /** The opening film already started (one start a film: 再玩一次 shows it anew). */
      private static var done:DisplayObject;

      public static function install():void
      {
         var sm:SceneManager = SceneManager.getInstance();
         sm.addEventListener(SceneManagerEvent.GAME_INITED, function(e:SceneManagerEvent):void
         {
            if (e.params && e.params.sceneName == "gameYiNiJump" && e.params.gameInfo) watch(e.params.gameInfo.view as DisplayObject);
         });
         sm.addEventListener(SceneManagerEvent.UNLOAD_GAME, function(e:SceneManagerEvent):void { stop(); });
      }

      private static function watch(view:DisplayObject):void
      {
         stop();
         if (view == null) return;
         watched = view;
         watched.addEventListener(Event.ENTER_FRAME, tick);
      }

      private static function stop():void
      {
         if (watched != null) watched.removeEventListener(Event.ENTER_FRAME, tick);
         watched = null;
         film = null;
         done = null;
      }

      private static function tick(e:Event):void
      {
         var start:DisplayObjectContainer = find(watched as DisplayObjectContainer, "mmo.game.yinijump::StartMovie", 2);
         if (start == null || start == done || start.numChildren == 0) return;
         film = start.getChildAt(0) as MovieClip;
         if (film == null) return;
         if (film.currentFrame < 511) return;
         var type:String = start.hasEventListener("getBuddyByName") ? "getBuddyByName" : "startGame";
         RLog.log("yinijump: the opening film is over, the game starts");
         film.stop();
         done = start;
         try { start.dispatchEvent(new Event(type)); }
         catch (err:Error) { RLog.error("yinijump: start", err); }
      }

      /** The child of class cls of c, or of its children (depth levels down). */
      private static function find(c:DisplayObjectContainer, cls:String, depth:int):DisplayObjectContainer
      {
         if (c == null) return null;
         for (var i:int = 0; i < c.numChildren; i++)
         {
            var d:DisplayObject = c.getChildAt(i);
            if (getQualifiedClassName(d) == cls) return d as DisplayObjectContainer;
            if (depth > 1 && d is DisplayObjectContainer)
            {
               var inner:DisplayObjectContainer = find(DisplayObjectContainer(d), cls, depth - 1);
               if (inner != null) return inner;
            }
         }
         return null;
      }
   }
}
