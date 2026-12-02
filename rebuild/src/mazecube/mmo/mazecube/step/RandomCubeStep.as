package mmo.mazecube.step
{
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.events.MouseEvent;
   import mmo.common.AlignType;
   import mmo.common.DisplayUtil;
   import mmo.common.ProgressFullSprite;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.mazecube.client.MazeCubeClient;
   import mmo.mazecube.config.MazeCubeConfig;
   import mmo.mazecube.event.MazeLocalEvent;
   import mmo.mazecube.event.MazeLocalEventDispatcher;
   
   public class RandomCubeStep extends MovieClip implements IMazeStep
   {
      
      public var cc:MovieClip;
      
      public var bb:MovieClip;
      
      private var currLevel:int;
      
      public function RandomCubeStep(param1:int)
      {
         super();
         this.currLevel = param1;
         ProgressFullSprite.show();
         SocketClient.instance.addEventListener(MazeCubeClient.cmdGetCurrentFloorInfo,this.onGetFloorInfo);
         MazeCubeClient.instance.getFloorInfo();
      }
      
      private function onGetFloorInfo(param1:SocketClientEvent) : void
      {
         var infos:String;
         var icons:Array = null;
         var rect:Sprite = null;
         var evt:SocketClientEvent = param1;
         ProgressFullSprite.close();
         SocketClient.instance.removeEventListener(MazeCubeClient.cmdGetCurrentFloorInfo,this.onGetFloorInfo);
         if(evt.params.floor != this.currLevel)
         {
            throw new Error("出错了，前后端不同步！curr:" + this.currLevel + ", server:" + evt.params.floor);
         }
         infos = evt.params.info;
         icons = this.buildIcons(infos);
         // REVIVAL: the 2012 code filled the 方块 / numbers in a script of the first frame (addFrameScript(0, …)
         // then gotoAndStop(1)); Ruffle does not run a first frame's script added to a film just made, so the
         // 方块 came out blank. The same filling, done after gotoAndStop(1) once the holders are there.
         // Its 方块 holders may come only with the film's first frame: until then, on each frame.
         var self:MovieClip = this;
         var tries:int = 0;
         var fill:Function = function(e:Event = null):void
         {
            var _loc1_:DisplayObjectContainer = null;
            var _loc2_:MovieClip = null;
            var _loc3_:int = 0;
            rect = self.getChildByName("cc") as Sprite;
            if((rect == null || rect.getChildByName("mc0") == null) && ++tries < 48)
            {
               if(e == null)
               {
                  self.addEventListener(Event.ENTER_FRAME,fill);
               }
               return;
            }
            self.removeEventListener(Event.ENTER_FRAME,fill);
            if(rect == null)
            {
               return;
            }
            while(_loc3_ < 9)
            {
               _loc1_ = rect.getChildByName("mc" + _loc3_) as DisplayObjectContainer;
               removeChildren(_loc1_);
               _loc2_ = new SingleBlock() as MovieClip;
               _loc2_.gotoAndStop(icons[_loc3_]);
               _loc1_.addChild(_loc2_);
               _loc3_++;
            }
         };
         this.gotoAndStop(1);
         fill();
         this.mouseChildren = false;
         this.buttonMode = true;
         this.addEventListener(MouseEvent.CLICK,this.onClickCube);
         this.show();
      }
      
      private function onPlayEnd() : void
      {
         DisplayUtil.stop(this);
         ModalDialogManager.getInstance().removeModalDialog(this);
         var _loc1_:Object = {"step":MazeCubeConfig.SELECT_TASK};
         MazeLocalEventDispatcher.getInstance().dispatchEvent(new MazeLocalEvent(MazeLocalEvent.ON_PASS_STEP,_loc1_));
      }
      
      private function removeChildren(param1:DisplayObjectContainer) : void
      {
         if(param1 == null)
         {
            return;
         }
         var _loc2_:int = 0;
         var _loc3_:int = param1.numChildren;
         while(_loc2_ < _loc3_)
         {
            param1.removeChildAt(_loc2_);
            _loc2_++;
         }
      }
      
      private function buildIcons(param1:String) : Array
      {
         var _loc6_:int = 0;
         var _loc2_:Array = [];
         var _loc3_:Array = param1.split(",");
         var _loc4_:int = 0;
         var _loc5_:int = int(_loc3_.length);
         while(_loc4_ < _loc5_)
         {
            _loc6_ = 0;
            while(_loc6_ < _loc3_[_loc4_])
            {
               _loc2_.push(_loc4_ + 1);
               _loc6_++;
            }
            _loc4_++;
         }
         return _loc2_;
      }
      
      public function show() : void
      {
         ModalDialogManager.getInstance().addModalDialog(this,AlignType.NONE);
      }
      
      private function onClickCube(param1:MouseEvent) : void
      {
         this.removeEventListener(MouseEvent.CLICK,this.onClickCube);
         this.buttonMode = false;
         this.gotoAndPlay(2);
         this.addFrameScript(this.totalFrames - 1,this.onPlayEnd);
      }
      
      public function dispose() : void
      {
      }
   }
}

