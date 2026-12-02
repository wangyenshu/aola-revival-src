package mmo.task211.task213
{
   import flash.display.Sprite;
   import mmo.common.DisplayUtil;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.play.scene.SceneManager;
   import mmo.task211.*;
   import mmo.taskbase.BaseTaskInitialler;
   
   public class Task213Initialler extends BaseTaskInitialler
   {
      
      private var find:Task213jh = null;
      
      private var baseScene:Sprite = null;
      
      public function Task213Initialler()
      {
         super();
      }
      
      override public function init() : void
      {
         if(SceneManager.getInstance().loadedSceneInfo.sceneName != "clothesshop")
         {
            return;
         }
         var _loc1_:ITaskService = ServiceContainer.getService(ITaskService) as ITaskService;
         if(_loc1_.isUserTaskDoing(213))
         {
            this.addOp();
         }
         else
         {
            TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION,this.onAction);
         }
      }
      
      private function addOp() : void
      {
         trace("addOp");
         this.find = new Task213jh();
         // REBUILT: the lights hung in the 2010 潮流前线, wider than the 2013 room (the right one at x 1186): the
         // two lights and the wing between them are moved in, centred in its 960 pixels.
         this.find.x = -493;
         SceneManager.getInstance().loadedSceneInfo.scene.backGround.addChild(this.find);
      }
      
      private function onAction(param1:TaskEvent) : void
      {
         if("212_find" != param1.params.action)
         {
            return;
         }
         this.addOp();
      }
      
      override public function dispose() : void
      {
         if(null != this.find)
         {
            DisplayUtil.stopAndRemove(this.find);
            this.find;
         }
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onAction);
      }
   }
}

