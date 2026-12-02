package mmo.mazecube
{
   import flash.display.DisplayObject;
   import flash.display.InteractiveObject;
   import mmo.common.ModalDialog;
   import mmo.common.ModalDialogEvent;
   import mmo.common.dialog.NewDialog;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.control.IControlService;
   import mmo.interfaces.mazecube.IMazeCubeService;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.SceneManagerEvent;
   
   public class MazeMapHelper
   {
      
      private static var _instance:MazeMapHelper;
      
      private var btnExit:InteractiveObject;
      
      private var locked:Boolean = false;
      
      private var control:IControlService = null;
      
      public function MazeMapHelper()
      {
         super();
         this.control = ServiceContainer.getService(IControlService) as IControlService;
         SceneManager.getInstance().addEventListener(SceneManagerEvent.SCENE_INITED,this.onSceneInited);
      }
      
      public static function get instance() : MazeMapHelper
      {
         if(_instance == null)
         {
            _instance = new MazeMapHelper();
         }
         return _instance;
      }
      
      public function lockToolBar() : void
      {
         if(this.locked)
         {
            return;
         }
         this.locked = true;
         this.control.changeToSpaceTimeMode(function():void
         {
            var message:String = "你确定要离开魔方迷宫吗？";
            var icon:DisplayObject = NewDialog.getSucceedIcon();
            NewDialog.getCofirmDialog(message,function(param1:ModalDialog):*
            {
               param1.addEventListener(ModalDialogEvent.OK,onConfirmExit,false,0,true);
               param1.show();
            },this,icon);
         },"离开魔方迷宫");
      }
      
      public function unlockToolBar() : void
      {
         if(!this.locked)
         {
            return;
         }
         this.locked = false;
         this.control.change2commonMode();
      }
      
      private function onSceneInited(param1:SceneManagerEvent) : void
      {
         if(SceneManager.getInstance().loadedSceneInfo.sceneName.indexOf("mazecube") < 0)
         {
            this.unlockToolBar();
         }
      }
      
      private function onConfirmExit(param1:ModalDialogEvent) : void
      {
         var _loc2_:IMazeCubeService = ServiceContainer.getService(IMazeCubeService) as IMazeCubeService;
         _loc2_.leaveMaze({"force":true});
      }
   }
}

