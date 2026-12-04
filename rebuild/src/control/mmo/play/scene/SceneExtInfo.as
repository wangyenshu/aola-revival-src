package mmo.play.scene
{
   import mmo.interfaces.scene.ISceneExtInfo;

   /**
    * REBUILT. Extra data passed along with a scene change (house loaders and
    * the scene arrows take one). Named values plus the arrow list, as the
    * 2013 interfaces use it. It is the later ISceneExtInfo too (战斗力号's 天赋舱 sets its arrows through that).
    */
   public dynamic class SceneExtInfo implements ISceneExtInfo
   {
      private var _arrowInfos:Array;

      public function get arrowInfos():Array
      {
         return _arrowInfos;
      }

      public function set arrowInfos(value:Array):void
      {
         _arrowInfos = value;
      }

      public var taskIdFromTP:int = -1;
      private var values:Object = {};

      public function SceneExtInfo()
      {
         super();
      }

      public function setVal(key:String, value:*):void
      {
         values[key] = value;
      }

      public function getVal(key:String):*
      {
         return values[key];
      }

      public function hadUsed(key:String):Boolean
      {
         return values.hasOwnProperty(key);
      }

      public function disposeVal(key:String):void
      {
         delete values[key];
      }

      public function dispose():void
      {
         values = {};
      }
   }
}
