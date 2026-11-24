package mmo.play.activity.helper
{
   import mmo.interfaces.callback.FunCallInfo;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.SceneManagerEvent;
   import mmo.revival.RLog;

   /**
    * REBUILT (lost with the 2013 play.swf): a scene loaded, and a call once it is up (quest 724's
    * way to 崩坏的上古神殿, then its 传送 to 指挥中心).
    */
   public class SceneLoad_Helper
   {
      public static function loadSceneFunc(sceneName:String, arrowKey:String, f:Function = null):void
      {
         loadScene(sceneName, arrowKey, f == null ? null : new FunCallInfo(f));
      }

      public static function leaveSceneFunc(sceneName:String, arrowKey:String, f:Function):void
      {
         loadScene(sceneName, arrowKey, f == null ? null : new FunCallInfo(f));
      }

      public static function leaveScene(sceneName:String, arrowKey:String, call:FunCallInfo):void
      {
         loadScene(sceneName, arrowKey, call);
      }

      public static function loadScene(sceneName:String, arrowKey:String, call:FunCallInfo = null):void
      {
         var sm:SceneManager = SceneManager.getInstance();
         if (call != null)
         {
            var inited:Function = function(e:SceneManagerEvent):void
            {
               sm.removeEventListener(SceneManagerEvent.SCENE_INITED, inited);
               try { call.execute(); } catch (err:Error) { RLog.error("scene load call " + sceneName, err); }
            };
            sm.addEventListener(SceneManagerEvent.SCENE_INITED, inited);
         }
         sm.loadScene(sceneName);
      }
   }
}
