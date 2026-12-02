package mmo.task1648
{
   import flash.display.DisplayObject;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.MouseEvent;
   import flash.events.TimerEvent;
   import flash.utils.Timer;
   import mmo.common.AlignType;
   import mmo.common.utils.panel.PanelEffect;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.helper.draganddrop.DragAndDropHelper;
   import mmo.taskbase.BaseTaskInitialler;
   
   public class Task1648Initialler extends BaseTaskInitialler
   {
      
      private var brokenCat:MovieClip;
      
      private var fixCatPanel:MovieClip;
      
      private var timer:Timer;
      
      private var mapPanel:MovieClip;
      
      private var yabiFighting:MovieClip;
      
      private var pullBtn:MovieClip;
      
      private var footPrint:MovieClip;
      
      private var fixNum:int = 0;
      
      private var sceneName:String;
      
      public function Task1648Initialler()
      {
         super();
      }
      
      private function closeMap(param1:MouseEvent) : void
      {
         ModalDialogManager.getInstance().removeModalDialog(this.mapPanel);
         taskNpcService.removeNpcFromScene(404);
         this.taskNpcService.showNpcPanel(16514,1651,"aolatree");
      }
      
      private function hitEvent(param1:Sprite, param2:Sprite) : void
      {
         var target:Sprite = param1;
         var hitObject:Sprite = param2;
         target.visible = false;
         hitObject.visible = true;
         ++this.fixNum;
         if(this.fixNum == 8)
         {
            this.timer = new Timer(2000);
            this.timer.addEventListener(TimerEvent.TIMER,this.onTimer);
            this.fixCatPanel.gotoAndStop(3);
            this.fixCatPanel.good.gotoAndPlay(13);
            // REBUILT: the decompiler wrote "new function" here, which runs at once; the frame script is the function.
            this.fixCatPanel.good.addFrameScript(13,function():void
            {
               fixCatPanel.good.stop();
            });
            this.timer.start();
         }
      }
      
      override public function dispose() : void
      {
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
      }
      
      private function myCallback(param1:MovieClip, param2:Function) : void
      {
         ModalDialogManager.getInstance().removeModalDialog(param1);
         if(param2 != null)
         {
            param2.apply();
         }
      }
      
      private function movie3_1651_end() : void
      {
         this.taskNpcService.showNpcPanel(16512,1651,"aolatree");
      }
      
      private function onTaskAction(param1:TaskEvent) : void
      {
         var _loc2_:MovieClip = null;
         var _loc3_:MovieClip = null;
         var _loc4_:MovieClip = null;
         var _loc5_:MovieClip = null;
         switch(param1.params.action)
         {
            case "toolshop_goto":
               SceneManager.getInstance().loadScene("toolshop");
               break;
            case "fixCatPanel_show":
               this.fixCatPanel = new FixCatPanel();
               ModalDialogManager.getInstance().addModalDialog(this.fixCatPanel);
               this.fixCatPanel.gotoAndStop(1);
               this.fixCatPanel.leftHand1.visible = false;
               this.fixCatPanel.belly1.visible = false;
               this.fixCatPanel.tail1.visible = false;
               this.fixCatPanel.head1.visible = false;
               this.fixCatPanel.leftEar1.visible = false;
               this.fixCatPanel.rightEar1.visible = false;
               this.fixCatPanel.rightArm1.visible = false;
               this.fixCatPanel.rightPaw1.visible = false;
               this.catFix();
               break;
            case "1650_movie1":
               _loc2_ = this.myLoadMovie(Movie1_1650,0,0);
               this.myPlayAndCallback(_loc2_,this.movie1_1650_end);
               break;
            case "aolatree_goto":
               SceneManager.getInstance().loadedSceneInfo.scene.backGround.removeChild(this.footPrint);
               SceneManager.getInstance().loadScene("aolatree");
               break;
            case "yabi_pull":
               this.yabiFighting.removeEventListener(MouseEvent.CLICK,this.show1651FirstDialog);
               taskNpcService.removeNpcFromScene(404);
               _loc3_ = this.myLoadMovie(Movie1_1651,0,0);
               this.myPlayAndCallback(_loc3_,this.movie1_1651_end);
               break;
            case "1651_movie3":
               _loc4_ = this.myLoadMovie(Movie3_1651,0,0);
               this.myPlayAndCallback(_loc4_,this.movie3_1651_end);
               break;
            case "1651_movie4":
               _loc5_ = this.myLoadMovie(Movie4_1651,0,0);
               this.myPlayAndCallback(_loc5_,this.movie4_1651_end);
               break;
            case "map_show":
               this.mapPanel = new MapPanel();
               ModalDialogManager.getInstance().addModalDialog(this.mapPanel);
               this.mapPanel.knowbtn.addEventListener(MouseEvent.CLICK,this.closeMap);
         }
      }
      
      private function movie1_1651_end() : void
      {
         this.pullBtn = new PullBtn();
         this.pullBtn.addEventListener(MouseEvent.CLICK,this.onPullBtnClick);
         SceneManager.getInstance().loadedSceneInfo.scene.foreGround.removeChild(this.yabiFighting);
         SceneManager.getInstance().loadedSceneInfo.scene.backGround.addChild(this.pullBtn);
      }
      
      private function myPlayAndCallback(param1:MovieClip, param2:Function = null, param3:int = 1, param4:int = 0) : *
      {
         var movie:MovieClip = param1;
         var callback:Function = param2;
         var startFrame:int = param3;
         var endFrame:int = param4;
         movie.addEventListener(MouseEvent.CLICK,function(param1:MouseEvent):*
         {
            if(param1.target.name == "btnClose")
            {
               myCallback(movie,callback);
            }
         });
         ModalDialogManager.getInstance().addModalDialog(movie,AlignType.TOP_LEFT,PanelEffect.NONE,true,movie.x,movie.y);
         movie.gotoAndPlay(startFrame);
         if(endFrame == 0)
         {
            endFrame = movie.totalFrames - 1;
         }
         movie.addFrameScript(endFrame,function():*
         {
            myCallback(movie,callback);
         });
      }
      
      private function myLoadMovie(param1:Class, param2:int = 0, param3:int = 0) : MovieClip
      {
         var _loc4_:MovieClip = new param1() as MovieClip;
         _loc4_.x = param2;
         _loc4_.y = param3;
         _loc4_.stop();
         return _loc4_;
      }
      
      private function movie1_1650_end() : void
      {
         this.taskNpcService.showNpcPanel(16502,1650,"toolshop");
      }
      
      private function catFix() : void
      {
         DragAndDropHelper.instance.registerTarget(this.fixCatPanel.leftHand,this.fixCatPanel.leftHand1,this.hitEvent,20);
         DragAndDropHelper.instance.registerTarget(this.fixCatPanel.belly,this.fixCatPanel.belly1,this.hitEvent,20);
         DragAndDropHelper.instance.registerTarget(this.fixCatPanel.tail,this.fixCatPanel.tail1,this.hitEvent,20);
         DragAndDropHelper.instance.registerTarget(this.fixCatPanel.head,this.fixCatPanel.head1,this.hitEvent,20);
         DragAndDropHelper.instance.registerTarget(this.fixCatPanel.leftEar,this.fixCatPanel.leftEar1,this.hitEvent,20);
         DragAndDropHelper.instance.registerTarget(this.fixCatPanel.rightEar,this.fixCatPanel.rightEar1,this.hitEvent,20);
         DragAndDropHelper.instance.registerTarget(this.fixCatPanel.rightArm,this.fixCatPanel.rightArm1,this.hitEvent,20);
         DragAndDropHelper.instance.registerTarget(this.fixCatPanel.rightPaw,this.fixCatPanel.rightPaw1,this.hitEvent,20);
         SceneManager.getInstance().loadedSceneInfo.scene.backGround.removeChild(this.brokenCat);
      }
      
      override public function init() : void
      {
         this.sceneName = SceneManager.getInstance().loadedSceneInfo.sceneName;
         if(this.sceneName != "ecologicalpark" && this.sceneName != "aolatree" && this.sceneName != "toolshop")
         {
            return;
         }
         if(taskService.isUserTaskDoing(1648))
         {
            if(this.taskService.getTaskDoingStep(1648) == 1650 && this.sceneName == "toolshop")
            {
               this.taskNpcService.addNpcToScene(404,3,1650,500,250);
               this.brokenCat = new BrokenCat();
               SceneManager.getInstance().loadedSceneInfo.scene.backGround.addChild(this.brokenCat);
               this.footPrint = new FootPrint();
               SceneManager.getInstance().loadedSceneInfo.scene.backGround.addChild(this.footPrint);
               showMoneyCat(false);
            }
            if(this.taskService.getTaskDoingStep(1648) == 1651 && this.sceneName == "aolatree")
            {
               this.taskNpcService.addNpcToScene(404,3,1651,400,400);
               this.yabiFighting = new YabiFighting();
               SceneManager.getInstance().loadedSceneInfo.scene.foreGround.addChild(this.yabiFighting);
               this.yabiFighting.addEventListener(MouseEvent.CLICK,this.show1651FirstDialog);
            }
         }
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
      }
      
      /**
       * REBUILT: the 2012 道具店's 招财猫 (its "moneyCat"), hidden while the broken one lies there; the 2013 room has
       * none (getChildByName answered null and the script stopped before it listened for its actions).
       */
      private function showMoneyCat(param1:Boolean) : void
      {
         var _loc2_:DisplayObject = SceneManager.getInstance().loadedSceneInfo.scene.backGround.getChildByName("moneyCat");
         if(_loc2_ != null)
         {
            _loc2_.visible = param1;
         }
      }
      
      private function onTimer(param1:TimerEvent) : *
      {
         this.timer.stop();
         this.timer.removeEventListener(TimerEvent.TIMER,this.onTimer);
         showMoneyCat(true);
         this.taskNpcService.showNpcPanel(16501,1650,"toolshop");
         ModalDialogManager.getInstance().removeModalDialog(this.fixCatPanel);
      }
      
      private function onPullBtnClick(param1:MouseEvent) : void
      {
         this.pullBtn.removeEventListener(MouseEvent.CLICK,this.onPullBtnClick);
         SceneManager.getInstance().loadedSceneInfo.scene.backGround.removeChild(this.pullBtn);
         this.taskNpcService.addNpcToScene(404,2,1651,270.75,377.95);
         this.taskNpcService.showNpcPanel(16511,1651,"aolatree");
      }
      
      private function movie4_1651_end() : void
      {
         this.taskNpcService.showNpcPanel(16513,1651,"aolatree");
      }
      
      private function show1651FirstDialog(param1:MouseEvent) : void
      {
         this.taskNpcService.showNpcPanel(213,1651,"aolatree");
      }
   }
}

