package mmo.common.strongesthonour
{
   import mmo.common.gqhonour.GQH_Mgr;
   import flash.display.DisplayObjectContainer;

   /** REVIVAL. The later 最强荣誉 of a room (火山小镇's): as GQH_Mgr, put away. */
   public class SSH_Mgr
   {
      public static function registSceneHonour(container:DisplayObjectContainer, name:String, id:int = 0):void
      {
         GQH_Mgr.registSceneHonour(container, name, id);
      }
   }
}
