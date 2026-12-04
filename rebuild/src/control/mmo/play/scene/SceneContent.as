package mmo.play.scene
{
   /**
    * REVIVAL. What SceneManagerEvent.ON_LOADING_SCENE carries, as the later engine's class (the 道馆's service of July
    * 2013 reads it as one: its sceneInfo, and cancel to refuse the move). Dynamic, so the 2013 listeners' fields
    * (sceneName, SceneInfo, isEt, game) are there too.
    */
   public dynamic class SceneContent
   {
      public var sceneInfo:*;
      public var cancel:Boolean;

      public function SceneContent(fields:Object = null)
      {
         for (var k:String in fields) this[k] = fields[k];
      }
   }
}
