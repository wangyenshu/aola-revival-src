package mmo.mazecube.step
{
   import flash.display.Sprite;
   import flash.events.MouseEvent;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.mazecube.IMazeCubeService;
   import mmo.play.scene.SceneBase;
   
   public class FinishStep implements IMazeStep
   {
      
      private var mcTrans:Sprite;
      
      private var next:String;
      
      private var level:int;
      
      public function FinishStep(param1:SceneBase, param2:String, param3:int)
      {
         super();
         this.next = param2;
         this.level = param3;
         this.mcTrans = param1.foreGround.getChildByName("aureola") as Sprite;
      }
      
      public function show() : void
      {
         this.mcTrans.mouseChildren = false;
         this.mcTrans.buttonMode = true;
         this.mcTrans.addEventListener(MouseEvent.CLICK,this.onClickTrans);
      }
      
      public function dispose() : void
      {
      }
      
      private function onClickTrans(param1:MouseEvent) : void
      {
         var _loc3_:int = 0;
         param1.stopImmediatePropagation();
         this.mcTrans.removeEventListener(MouseEvent.CLICK,this.onClickTrans);
         this.mcTrans.buttonMode = false;
         var _loc2_:IMazeCubeService = ServiceContainer.getService(IMazeCubeService) as IMazeCubeService;
         if(this.next == "up")
         {
            _loc3_ = this.level + 1;
         }
         else if(this.next == "down")
         {
            _loc3_ = this.level - 1;
         }
         _loc2_.nextMaze("mazecube",_loc3_,{});
      }
   }
}

