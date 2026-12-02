package mmo.mazecube.step
{
   import flash.display.MovieClip;
   import flash.events.MouseEvent;
   import mmo.common.DisplayUtil;
   import mmo.mazecube.config.MazeCubeConfig;
   import mmo.mazecube.event.MazeLocalEvent;
   import mmo.mazecube.event.MazeLocalEventDispatcher;
   import mmo.play.scene.SceneBase;
   
   public class PlayCubeStep implements IMazeStep
   {
      
      private var mcLight:MovieClip;
      
      private var mcBack:MovieClip;
      
      private var bigCube:MovieClip;
      
      public function PlayCubeStep(param1:SceneBase)
      {
         super();
         this.bigCube = param1.foreGround.getChildByName("bigcube") as MovieClip;
         this.bigCube.gotoAndStop(1);
         this.mcLight = param1.foreGround.getChildByName("aureola") as MovieClip;
         this.mcBack = param1.backGround.getChildByName("board") as MovieClip;
      }
      
      private function onPlayEnd() : void
      {
         DisplayUtil.stop(this.bigCube);
         this.bigCube.gotoAndStop(this.bigCube.totalFrames);
         var _loc1_:int = Math.random() * 6 + 1 >> 0;
         this.mcLight.gotoAndStop(_loc1_);
         MovieClip(this.mcLight.gg).stop();
         this.mcBack.gotoAndStop(_loc1_);
         var _loc2_:Object = {"step":MazeCubeConfig.RANDOM_CUBE};
         MazeLocalEventDispatcher.getInstance().dispatchEvent(new MazeLocalEvent(MazeLocalEvent.ON_PASS_STEP,_loc2_));
      }
      
      public function show() : void
      {
         this.bigCube.buttonMode = true;
         this.bigCube.addEventListener(MouseEvent.CLICK,this.onClickCube);
      }
      
      private function onClickCube(param1:MouseEvent) : void
      {
         param1.stopImmediatePropagation();
         param1.stopPropagation();
         this.bigCube.removeEventListener(MouseEvent.CLICK,this.onClickCube);
         this.bigCube.mouseEnabled = false;
         this.bigCube.buttonMode = false;
         this.bigCube.gotoAndPlay(2);
         this.bigCube.addFrameScript(this.bigCube.totalFrames - 1,this.onPlayEnd);
      }
      
      public function dispose() : void
      {
         this.bigCube = null;
         this.mcLight = null;
         this.mcBack = null;
      }
   }
}

