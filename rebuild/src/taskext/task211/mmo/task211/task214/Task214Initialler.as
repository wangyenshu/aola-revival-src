package mmo.task211.task214
{
   import flash.display.MovieClip;
   import flash.media.Sound;
   import mmo.common.DisplayUtil;
   import mmo.common.sound.SoundPlayer;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.music.IMusic;
   import mmo.interfaces.newbie.NewbieEvent;
   import mmo.interfaces.newbie.NewbieEventDispatcher;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.loader.layer.LayerManager;
   import mmo.play.scene.SceneManager;
   import mmo.task211.*;
   import mmo.taskbase.BaseTaskInitialler;
   
   public class Task214Initialler extends BaseTaskInitialler
   {
      
      private var arrowHead:MovieClip = null;
      
      public function Task214Initialler()
      {
         super();
      }
      
      override public function init() : void
      {
         if(SceneManager.getInstance().loadedSceneInfo.sceneName != "clothesshop")
         {
            return;
         }
         this.arrowHead = new Arrowhead();
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION,this.onAction);
      }
      
      private function onClickUserCard(param1:NewbieEvent) : void
      {
         NewbieEventDispatcher.getInstance().removeEventListener(NewbieEvent.ON_CLICK_USERCARD,this.onClickUserCard);
         TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP,{"taskId":214}));
         DisplayUtil.stopAndRemove(this.arrowHead);
      }
      
      private function onAction(param1:TaskEvent) : void
      {
         var _loc2_:IMusic = null;
         var _loc3_:Sound = null;
         var _loc4_:SoundPlayer = null;
         if("214_finish" == param1.params.action)
         {
            // REBUILT: the arrow pointed at the 2010 bar's 信息卡 (x 632); the bar's 信息卡 is at 596 (ControlBar).
            this.arrowHead.x = -36;
            LayerManager.getBaseScene().addChild(this.arrowHead);
            _loc2_ = ServiceContainer.getService("MusicService") as IMusic;
            _loc3_ = _loc2_.getMusicByName("x1012") as Sound;
            _loc4_ = new SoundPlayer(_loc3_);
            _loc4_.play();
            NewbieEventDispatcher.getInstance().addEventListener(NewbieEvent.ON_CLICK_USERCARD,this.onClickUserCard);
         }
      }
      
      override public function dispose() : void
      {
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onAction);
         DisplayUtil.stopAndRemove(this.arrowHead);
      }
   }
}

