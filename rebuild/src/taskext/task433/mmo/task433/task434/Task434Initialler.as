package mmo.task433.task434
{
   import flash.display.MovieClip;
   import flash.events.MouseEvent;
   import mmo.common.DisplayUtil;
   import mmo.interfaces.IShowPanel;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.play.scene.SceneBase;
   import mmo.play.scene.SceneManager;
   import mmo.taskbase.BaseTaskInitialler;

   /**
    * REBUILT taskext/task433 (aola-revival), from the era file: 贝鲁特's "11_434_ok" lights the 电子展示柜 (the
    * script's own light, at its place). The 亚比研究中心 of 2014 has no 展示柜, so the light is what is clicked:
    * it opens the 亚比图鉴 and ends 436 (RECONSTRUCTED: what the 展示柜 showed). The light is back while 436 is
    * being done.
    */
   public class Task434Initialler extends BaseTaskInitialler
   {
      private var disMC:MovieClip;

      private var scene:SceneBase;

      public function Task434Initialler()
      {
         super();
         this.scene = SceneManager.getInstance().loadedSceneInfo.scene;
      }

      override public function init():void
      {
         if (SceneManager.getInstance().loadedSceneInfo.sceneName != "yabistudy")
         {
            return;
         }
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION, this.onAction);
         if (this.taskService.isUserTaskDoing(436))
         {
            this.showLight();
         }
      }

      private function onAction(e:TaskEvent):void
      {
         if ("11_434_ok" == e.params.action)
         {
            this.showLight();
         }
      }

      private function showLight():void
      {
         if (this.disMC != null)
         {
            return;
         }
         this.disMC = new lighting();
         this.disMC.mouseChildren = false;
         this.disMC.buttonMode = true;
         this.disMC.x = 222.9;
         this.disMC.y = 147.95;
         this.disMC.name = "task434light";
         this.disMC.addEventListener(MouseEvent.CLICK, this.onClickLight);
         this.scene.foreGround.addChild(this.disMC);
         this.disMC.gotoAndPlay(1);
      }

      private function onClickLight(e:MouseEvent):void
      {
         e.stopImmediatePropagation();
         ServiceContainer.instance.tryGetService("PetDictionary", function(s:IShowPanel, o:Object):void
         {
            s.showPanel();
         });
         if (this.taskService.isUserTaskDoing(436))
         {
            TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP, {"taskId": 436}));
            this.disMC.removeEventListener(MouseEvent.CLICK, this.onClickLight);
            DisplayUtil.stopAndRemove(this.disMC);
            this.disMC = null;
         }
      }

      override public function dispose():void
      {
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION, this.onAction);
         if (this.disMC != null)
         {
            DisplayUtil.stopAndRemove(this.disMC);
            this.disMC = null;
         }
      }
   }
}
