package mmo.common.gqhonour
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;

   /**
    * REVIVAL. The later client's 荣誉 (honours) of a room: a room's picture of the players who
    * held one (registSceneHonour(container, name, honour id)), from a later server list. The
    * later rooms of 天启神界 and 黑翼社 call it as they open: without it they stopped there,
    * their ways out unset. Nobody holds them here: the picture is put away.
    */
   public class GQH_Mgr
   {
      public static function registSceneHonour(container:DisplayObjectContainer, name:String, id:int = 0):void
      {
         var d:DisplayObject = container != null ? container.getChildByName(name) : null;
         if (d != null) d.visible = false;
      }
   }
}
