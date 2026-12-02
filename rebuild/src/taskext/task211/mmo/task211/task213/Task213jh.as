package mmo.task211.task213
{
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.MouseEvent;
   import mmo.common.DisplayUtil;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   
   public class Task213jh extends MovieClip
   {
      
      private var ll:MovieClip = null;
      
      private var btnLeft:Sprite = null;
      
      private var mcCenter:MovieClip = null;
      
      private var stemp:uint = 0;
      
      public var leftLight:MovieClip;
      
      public var rightLight:MovieClip;
      
      private var btnRight:Sprite = null;
      
      public var centerMC:MovieClip;
      
      private var rl:MovieClip = null;
      
      public function Task213jh()
      {
         super();
         this.init();
      }
      
      private function getWing(param1:MouseEvent) : void
      {
         this.mcCenter.removeEventListener(MouseEvent.CLICK,this.getWing);
         this.mcCenter.gotoAndStop(25);
         var _loc2_:MovieClip = this.mcCenter.getChildByName("wingget") as MovieClip;
         _loc2_.addFrameScript(_loc2_.totalFrames - 1,this.dispose);
         TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP,{"taskId":213}));
         var _loc3_:ITaskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         _loc3_.showNpcPanel(31,214,"clothesshop");
      }
      
      private function leftClick(param1:MouseEvent) : void
      {
         ++this.stemp;
         this.btnLeft.removeEventListener(MouseEvent.CLICK,this.leftClick);
         this.ll.gotoAndPlay(2);
         if(this.checkFinish())
         {
            this.finish();
         }
      }
      
      private function rightClick(param1:MouseEvent) : void
      {
         ++this.stemp;
         this.btnRight.removeEventListener(MouseEvent.CLICK,this.rightClick);
         this.rl.gotoAndPlay(2);
         if(this.checkFinish())
         {
            this.finish();
         }
      }
      
      public function init() : void
      {
         this.mcCenter = MovieClip(this.centerMC);
         this.ll = MovieClip(this.leftLight);
         this.rl = MovieClip(this.rightLight);
         this.btnLeft = this.ll.getChildByName("btn") as Sprite;
         this.btnRight = this.rl.getChildByName("btn") as Sprite;
         this.btnLeft.buttonMode = true;
         this.btnRight.buttonMode = true;
         this.mcCenter.stop();
         this.ll.stop();
         this.rl.stop();
         this.mcCenter.visible = false;
         this.mcCenter.buttonMode = false;
         this.btnLeft.addEventListener(MouseEvent.CLICK,this.leftClick);
         this.btnRight.addEventListener(MouseEvent.CLICK,this.rightClick);
      }
      
      private function finish() : void
      {
         this.mcCenter.visible = true;
         this.mcCenter.gotoAndPlay(1);
         this.mcCenter.addEventListener(MouseEvent.CLICK,this.getWing);
         this.mcCenter.buttonMode = true;
      }
      
      private function dispose() : void
      {
         DisplayUtil.stopAndRemove(this);
      }
      
      private function checkFinish() : Boolean
      {
         return Boolean(2 == this.stemp);
      }
   }
}

