package mmo.occupation.newOccupation.panel
{
   import flash.display.MovieClip;
   import mmo.common.DisplayUtil;
   import mmo.common.ProgressFullSprite;
   import mmo.loader.scheduler.ResScheduler;
   
   public class LoadHelper
   {
      
      private var taskIds:Array;
      
      private var loadNum:int;
      
      private const resDir:String = "occupation/taskpanel0res";
      
      private const classPre:String = "mmo.occupation.newOccupation.panel.TaskPanel0Res";
      
      private var mcTask:McTask;
      
      private var callBackFunction:Function;
      
      public var loaded:Boolean;
      
      public function LoadHelper(param1:McTask, param2:Function)
      {
         super();
         this.mcTask = param1;
         this.callBackFunction = param2;
         this.loaded = false;
      }
      
      public function startLoad(param1:Array) : void
      {
         var _loc2_:int = 0;
         var _loc3_:Array = null;
         var _loc4_:int = 0;
         if(!this.loaded && (param1 == null || param1.length == 0))
         {
            // REBUILT: no card (the 动物协会's are lost): the 2018 code read the length of nothing.
            this.loaded = true;
            this.mcTask.visible = true;
            this.callBackFunction.call();
            return;
         }
         if(!this.loaded)
         {
            this.taskIds = param1;
            this.loadNum = param1.length;
            ProgressFullSprite.show();
            _loc4_ = 0;
            while(_loc4_ < param1.length)
            {
               _loc3_ = String(param1[_loc4_]).split("=");
               _loc2_ = int(_loc3_[1]);
               this.load(_loc2_,_loc4_);
               _loc4_++;
            }
         }
         else
         {
            this.callBackFunction.call();
         }
      }
      
      public function load(param1:int, param2:int) : void
      {
         var taskId:int = param1;
         var index:int = param2;
         ResScheduler.getResource(this.resDir + taskId,function(param1:MovieClip):void
         {
            var _loc2_:MovieClip = param1.getChildAt(0) as MovieClip;
            _loc2_.x = -32 + index * 150;
            _loc2_.y = 93;
            DisplayUtil.stop(_loc2_);
            mcTask.addChild(_loc2_);
            mcTask.addLisToItem(taskId);
            --loadNum;
            if(loadNum == 0)
            {
               ProgressFullSprite.close();
               callBackFunction.call();
               loaded = true;
               mcTask.visible = true;
            }
         },this.classPre + taskId);
      }
   }
}

