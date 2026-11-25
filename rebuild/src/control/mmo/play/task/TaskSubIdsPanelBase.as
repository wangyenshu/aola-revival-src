package mmo.play.task
{
   import flash.display.DisplayObject;
   import flash.display.InteractiveObject;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.MouseEvent;
   import mmo.common.AlignType;
   import mmo.common.DisplayUtil;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.common.utils.tips.TipsManager;
   import mmo.interfaces.IShowDataPanel;
   import mmo.interfaces.IShowPanel;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.data.TaskStarter;
   import mmo.play.scene.FaceDirectionTypes;
   import mmo.play.scene.SceneExtInfo;
   import mmo.play.scene.SceneManager;

   /**
    * REVIVAL. The later client's panel of a quest series (天启神界's quests end on theirs:
    * taskres/taskreview/apocalypsetaskpanel, reviewtaskpanel4314 …, of 2017): each quest of the
    * series done, open (go to its room) or waiting for the one before. On the 2013 task service:
    * the later 任务回顾 (seeing a done quest again) is not there, so its buttons are hidden, and
    * every quest of the series is shown, not only those of the weeks out so far.
    */
   public class TaskSubIdsPanelBase extends Sprite implements IShowPanel, IShowDataPanel
   {
      private var taskService:ITaskService;
      private var starters:Array;
      private var canGo:Array = [];
      private var allFinished:Boolean = true;

      public function TaskSubIdsPanelBase(starters:Array, logIds:Array, openEvent:int)
      {
         super();
         this.taskService = ServiceContainer.getService(ITaskService) as ITaskService;
         this.starters = starters;
         this.addEventListener(MouseEvent.CLICK, onClick);
         init();
      }

      public function showPanel():void
      {
         ModalDialogManager.getInstance().addModalDialogWithChangLayer(this, AlignType.NONE);
      }

      public function showPanelByData(data:Object):void
      {
         showPanel();
      }

      public function dispose():void
      {
         this.removeEventListener(MouseEvent.CLICK, onClick);
      }

      public function checkIsAllTaskFinished():Boolean
      {
         return allFinished;
      }

      private function child(name:String, inside:MovieClip = null):DisplayObject
      {
         var d:DisplayObject = getChildByName(name);
         if (d == null && inside != null) d = inside.getChildByName(name);
         return d;
      }

      private function init():void
      {
         for each (var id:int in starters)
         {
            var box:MovieClip = getChildByName("mctask" + id) as MovieClip;
            if (box != null) box.visible = true;
            var week:DisplayObject = child("mcweek" + id, box);
            if (week != null) week.visible = false;
            var review:DisplayObject = child("reviewtaskbtn_" + id, box);
            if (review != null) review.visible = false;
            var mc:MovieClip = child("mc" + id, box) as MovieClip;
            if (mc == null)
            {
               canGo.push(false);
               continue;
            }
            if (taskService != null && taskService.isUserTaskFinish(id))
            {
               mc.gotoAndStop(2);
               canGo.push(false);
               continue;
            }
            mc.gotoAndStop(1);
            allFinished = false;
            if (taskService != null && !taskService.isPreTaskFinish(id))
            {
               DisplayUtil.applyGray(mc);
               var st:TaskStarter = taskService.getTaskStarter(id);
               var pre:TaskStarter = st && st.preTask && st.preTask.length ? taskService.getTaskStarter(st.preTask[0]) : null;
               if (pre != null) TipsManager.getInstance().addTips(mc, "完成任务【" + pre.taskName + "】开启!");
               canGo.push(false);
            }
            else canGo.push(true);
         }
         var tips:Array = ["经验", "晶豆", "流星碎片"];
         for (var i:int = 0; i < tips.length; i++)
         {
            var b:InteractiveObject = getChildByName("mcBonus" + i) as InteractiveObject;
            if (b != null) TipsManager.getInstance().addTips(b, tips[i]);
         }
      }

      private function onClick(e:MouseEvent):void
      {
         var name:String = String(e.target.name).toLowerCase();
         if (name == "btnclose")
         {
            closePanel();
            return;
         }
         if (name.substr(0, 7) != "btntask") return;
         var id:int = parseInt(name.substr(7));
         for (var i:int = 0; i < starters.length; i++)
         {
            if (starters[i] == id && canGo[i])
            {
               go(id);
               return;
            }
         }
      }

      private function go(id:int):void
      {
         closePanel();
         if (taskService.isTaskNotStart(id))
         {
            var ext:SceneExtInfo = new SceneExtInfo();
            ext.taskIdFromTP = id;
            SceneManager.getInstance().loadScene(taskService.getTaskSceneByTaskId(id), "default", true, false, FaceDirectionTypes.FACELEFTDOWN, ext);
         }
         else SceneManager.getInstance().loadScene(taskService.getTaskSceneByTaskId(taskService.getTaskDoingStep(id)), "default", true);
      }

      private function closePanel():void
      {
         dispose();
         ModalDialogManager.getInstance().removeModalDialog(this);
      }
   }
}
