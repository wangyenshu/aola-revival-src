package mmo.mazecube.step
{
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.events.MouseEvent;
   import flash.events.TimerEvent;
   import flash.utils.Timer;
   import mmo.common.AlignType;
   import mmo.common.ProgressFullSprite;
   import mmo.common.dialog.NewDialog;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.mazecube.client.MazeCubeClient;
   import mmo.mazecube.config.MazeCubeConfig;
   import mmo.mazecube.event.MazeLocalEvent;
   import mmo.mazecube.event.MazeLocalEventDispatcher;
   
   public class SelectTaskStep extends Sprite implements IMazeStep
   {
      
      public var btnstart:SimpleButton;
      
      private var hasSelect:Boolean = false;
      
      private var flagArr:Array = [];
      
      public var mc0:MovieClip;
      
      public var mc1:MovieClip;
      
      public var mc2:MovieClip;
      
      public var mc3:MovieClip;
      
      public var mc4:MovieClip;
      
      public var mc5:MovieClip;
      
      public var mc6:MovieClip;
      
      public var mc7:MovieClip;
      
      public var mc8:MovieClip;
      
      private var btnStart:SimpleButton;
      
      private var selectTask:MovieClip;
      
      private var canSelect:int = 1;
      
      private var btnTools:SimpleButton;
      
      private var selectIndex:int;
      
      public var btntools:SimpleButton;
      
      public function SelectTaskStep()
      {
         var _loc1_:MovieClip = null;
         super();
         var _loc2_:int = 0;
         while(_loc2_ < 9)
         {
            _loc1_ = this.getChildByName("mc" + _loc2_) as MovieClip;
            _loc1_.gotoAndStop(1);
            _loc1_.mouseChildren = false;
            _loc1_.buttonMode = true;
            this.flagArr[_loc2_] = {"flag":false};
            _loc1_.addEventListener(MouseEvent.CLICK,this.onSelectTask);
            _loc2_++;
         }
         this.btnStart = this.getChildByName("btnstart") as SimpleButton;
         this.btnTools = this.getChildByName("btntools") as SimpleButton;
         this.btnStart.visible = false;
         this.btnTools.visible = false;
      }
      
      public function show() : void
      {
         ModalDialogManager.getInstance().addModalDialog(this,AlignType.NONE);
      }
      
      private function onStartMission(param1:MouseEvent) : void
      {
         var _loc2_:Object = null;
         param1.stopImmediatePropagation();
         if(this.selectTask == null || this.flagArr[this.selectIndex].color == MazeCubeConfig.WHITE_COLOR)
         {
            NewDialog.showFailMessage("请选择任务");
         }
         else
         {
            ModalDialogManager.getInstance().removeModalDialog(this);
            _loc2_ = {
               "step":MazeCubeConfig.TASK_STEP,
               "info":this.flagArr[this.selectIndex]
            };
            MazeLocalEventDispatcher.getInstance().dispatchEvent(new MazeLocalEvent(MazeLocalEvent.ON_PASS_STEP,_loc2_));
         }
      }
      
      private function onSelectTask(param1:MouseEvent) : void
      {
         if(this.hasSelect)
         {
            return;
         }
         this.hasSelect = true;
         var _loc2_:String = param1.target.name;
         var _loc3_:int = parseInt(_loc2_.charAt(_loc2_.length - 1));
         this.selectTask = param1.target as MovieClip;
         this.selectIndex = _loc3_;
         ProgressFullSprite.show();
         SocketClient.instance.addEventListener(MazeCubeClient.cmdSelectSection,this.onShowTask);
         MazeCubeClient.instance.getSelectInfo(this.selectIndex);
      }
      
      private function onUseTools(param1:MouseEvent) : void
      {
         param1.stopImmediatePropagation();
         NewDialog.showMessage("功能研发中，敬请期待");
      }
      
      private function onTimeEnd(param1:TimerEvent) : void
      {
         var _loc2_:Timer = param1.target as Timer;
         _loc2_.stop();
         _loc2_.removeEventListener(TimerEvent.TIMER,this.onTimeEnd);
         ModalDialogManager.getInstance().removeModalDialog(this);
         var _loc3_:Object = {
            "step":MazeCubeConfig.TASK_STEP,
            "info":this.flagArr[this.selectIndex]
         };
         MazeLocalEventDispatcher.getInstance().dispatchEvent(new MazeLocalEvent(MazeLocalEvent.ON_PASS_STEP,_loc3_));
      }
      
      private function onShowTask(param1:SocketClientEvent) : void
      {
         var _loc3_:* = undefined;
         var _loc4_:Timer = null;
         ProgressFullSprite.close();
         SocketClient.instance.removeEventListener(MazeCubeClient.cmdSelectSection,this.onShowTask);
         var _loc2_:int = int(param1.params.color);
         this.selectTask.gotoAndStop(_loc2_ + 2);
         MovieClip(this.selectTask.bb).gotoAndStop(2);
         this.flagArr[this.selectIndex].flag = true;
         this.flagArr[this.selectIndex].index = this.selectIndex;
         this.flagArr[this.selectIndex].color = _loc2_;
         this.flagArr[this.selectIndex].petId = param1.params.raceId;
         this.flagArr[this.selectIndex].canCatch = param1.params.canCatch;
         if(_loc2_ == MazeCubeConfig.WHITE_COLOR)
         {
            MovieClip(this.selectTask.bb).gotoAndStop(1);
            this.hasSelect = false;
         }
         else
         {
            _loc3_ = this;
            _loc4_ = new Timer(2000,1);
            _loc4_.addEventListener(TimerEvent.TIMER,this.onTimeEnd);
            _loc4_.start();
         }
      }
      
      public function dispose() : void
      {
      }
   }
}

