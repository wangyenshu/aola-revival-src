package mmo.interfaces.scene
{
   /**
    * REVIVAL. The later interface of a scene change's extra data (play.swf's SceneExtInfo implements it): its arrows, as
    * 战斗力号's 天赋舱 (activity131219/geniusedify, the copy of 2017) sets them through it.
    */
   public interface ISceneExtInfo
   {
      function get arrowInfos():Array;

      function set arrowInfos(value:Array):void;
   }
}
