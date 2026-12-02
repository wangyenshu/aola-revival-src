package mmo.mazecube.step
{
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.events.Event;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.mazecube.config.MazeCubeConfig;
   import mmo.mazecube.event.MazeLocalEvent;
   import mmo.mazecube.event.MazeLocalEventDispatcher;
   import mmo.play.scene.SceneBase;
   
   public class InitLevelStep extends MovieClip implements IMazeStep
   {
      
      public var num0:MovieClip;
      
      public var num1:MovieClip;
      
      public var num2:MovieClip;
      
      public var num3:MovieClip;
      
      public function InitLevelStep(param1:SceneBase, param2:int)
      {
         var mcLight:MovieClip;
         var tempThis:DisplayObjectContainer = null;
         var scene:SceneBase = param1;
         var level:int = param2;
         super();
         mcLight = scene.foreGround.getChildByName("aureola") as MovieClip;
         mcLight.gotoAndStop(1);
         MovieClip(mcLight.gg).stop();
         tempThis = this;
         // REVIVAL: the 2012 code filled the 方块 / numbers in a script of the first frame (addFrameScript(0, …)
         // then gotoAndStop(1)); Ruffle does not run a first frame's script added to a film just made, so the
         // 方块 came out blank. The same filling, done after gotoAndStop(1) once the holders are there.
         // Its number holders may come only with the film's first frame: until then, on each frame.
         var tries:int = 0;
         var fill:Function = function(e:Event = null):void
         {
            var _loc1_:DisplayObjectContainer = null;
            var _loc2_:MovieClip = null;
            var _loc3_:int = 0;
            var _loc4_:int = 0;
            if(tempThis.getChildByName("num0") == null && ++tries < 48)
            {
               if(e == null)
               {
                  tempThis.addEventListener(Event.ENTER_FRAME,fill);
               }
               return;
            }
            tempThis.removeEventListener(Event.ENTER_FRAME,fill);
            while(_loc4_ < 4)
            {
               _loc1_ = tempThis.getChildByName("num" + _loc4_) as DisplayObjectContainer;
               if(_loc1_ == null)
               {
                  break;
               }
               removeChildren(_loc1_);
               _loc2_ = new PureNum() as MovieClip;
               _loc3_ = getLocNum(level,_loc4_);
               _loc2_.gotoAndStop(_loc3_ + 1);
               _loc1_.addChild(_loc2_);
               _loc4_++;
            }
         };
         this.gotoAndStop(1);
         fill();
         this.mouseChildren = false;
         this.mouseEnabled = false;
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
      
      private function onPlayEnd() : void
      {
         this.stop();
         ModalDialogManager.getInstance().removeModalDialog(this);
         var _loc1_:Object = {"step":MazeCubeConfig.PLAY_CUBE};
         MazeLocalEventDispatcher.getInstance().dispatchEvent(new MazeLocalEvent(MazeLocalEvent.ON_PASS_STEP,_loc1_));
      }
      
      private function getLocNum(param1:int, param2:int) : int
      {
         var _loc3_:String = param1.toString();
         var _loc4_:int = 0;
         var _loc5_:int = 4 - _loc3_.length;
         while(_loc4_ < _loc5_)
         {
            _loc3_ = "0" + _loc3_;
            _loc4_++;
         }
         return parseInt(_loc3_.charAt(param2));
      }
      
      public function show() : void
      {
         ModalDialogManager.getInstance().addModalDialog(this);
         this.gotoAndPlay(2);
         this.addFrameScript(this.totalFrames - 1,this.onPlayEnd);
      }
      
      public function dispose() : void
      {
      }
   }
}

